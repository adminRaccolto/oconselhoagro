import { NextRequest, NextResponse, after } from "next/server"
import { Resend } from "resend"
import { welcomeEmailHtml, welcomeEmailSubject } from "@/lib/emails/welcome"

const resend = new Resend(process.env.RESEND_API_KEY)
const EMAIL_FROM = process.env.RESEND_FROM ?? "O Conselho Agro <no-reply@raccolto.com.br>"

const ASAAS_BASE =
  process.env.ASAAS_SANDBOX === "false"
    ? "https://api.asaas.com/v3"
    : "https://sandbox.asaas.com/api/v3"

const ASAAS_KEY = process.env.ASAAS_API_KEY_CONSELHO_AGRO || process.env.ASAAS_API_KEY || ""

const asaasHeaders = {
  "Content-Type": "application/json",
  access_token: ASAAS_KEY,
}

// ── Helpers ───────────────────────────────────────────────────────────────────

async function upsertAsaasCustomer(
  nome: string,
  email: string,
  cpf: string,
  fone: string
): Promise<string> {
  const search = await fetch(
    `${ASAAS_BASE}/customers?cpfCnpj=${cpf}&limit=1`,
    { headers: asaasHeaders }
  )
  const searchData = await search.json()
  if (searchData.data?.length > 0) return searchData.data[0].id as string

  const create = await fetch(`${ASAAS_BASE}/customers`, {
    method: "POST",
    headers: asaasHeaders,
    body: JSON.stringify({
      name: nome,
      email,
      cpfCnpj: cpf,
      mobilePhone: fone.replace(/\D/g, ""),
    }),
  })
  const customer = await create.json()
  if (!customer.id) {
    console.error("[checkout] Asaas customer error:", customer)
    throw new Error("Erro ao criar cliente no Asaas")
  }
  return customer.id as string
}

interface CardData {
  holderName: string
  number: string
  expiryMonth: string
  expiryYear: string
  ccv: string
}

interface HolderInfo {
  nome: string
  email: string
  cpf: string
  fone: string
  cep: string
  numero: string
}

// Plano mensal → assinatura recorrente
async function createMonthlySubscription(
  customerId: string,
  email: string,
  valor: number,
  card: CardData,
  holder: HolderInfo
): Promise<string> {
  const descricao =
    process.env.INSCRICAO_DESCRICAO ?? "O Conselho Agro — Assinatura Mensal"

  const res = await fetch(`${ASAAS_BASE}/subscriptions`, {
    method: "POST",
    headers: asaasHeaders,
    body: JSON.stringify({
      customer: customerId,
      billingType: "CREDIT_CARD",
      nextDueDate: new Date().toISOString().split("T")[0],
      value: valor,
      cycle: "MONTHLY",
      description: descricao,
      externalReference: email,
      creditCard: {
        holderName: card.holderName,
        number: card.number,
        expiryMonth: card.expiryMonth,
        expiryYear: card.expiryYear,
        ccv: card.ccv,
      },
      creditCardHolderInfo: {
        name: holder.nome,
        email: holder.email,
        cpfCnpj: holder.cpf,
        postalCode: holder.cep,
        addressNumber: holder.numero,
        phone: holder.fone.replace(/\D/g, ""),
      },
    }),
  })
  const data = await res.json()
  if (!res.ok || (data.errors && data.errors.length > 0)) {
    throw new Error(data.errors?.[0]?.description ?? data.errors?.[0]?.code ?? "Pagamento recusado")
  }
  return data.id as string
}

// Plano anual → pagamento único parcelado em 12x
async function createAnnualInstallment(
  customerId: string,
  email: string,
  valor: number,
  card: CardData,
  holder: HolderInfo
): Promise<void> {
  const descricao =
    process.env.INSCRICAO_DESCRICAO_ANUAL ?? "O Conselho Agro — Plano Anual (12x)"
  const installmentCount = 12

  const res = await fetch(`${ASAAS_BASE}/payments`, {
    method: "POST",
    headers: asaasHeaders,
    body: JSON.stringify({
      customer: customerId,
      billingType: "CREDIT_CARD",
      value: valor,
      installmentValue: Math.round((valor / installmentCount) * 100) / 100,
      dueDate: new Date().toISOString().split("T")[0],
      description: descricao,
      externalReference: email,
      installmentCount,
      creditCard: {
        holderName: card.holderName,
        number: card.number,
        expiryMonth: card.expiryMonth,
        expiryYear: card.expiryYear,
        ccv: card.ccv,
      },
      creditCardHolderInfo: {
        name: holder.nome,
        email: holder.email,
        cpfCnpj: holder.cpf,
        postalCode: holder.cep,
        addressNumber: holder.numero,
        phone: holder.fone.replace(/\D/g, ""),
      },
    }),
  })
  const data = await res.json()
  if (!res.ok || (data.errors && data.errors.length > 0)) {
    throw new Error(data.errors?.[0]?.description ?? data.errors?.[0]?.code ?? "Pagamento recusado")
  }
}

// ── CRM ───────────────────────────────────────────────────────────────────────

function crmHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" }
  const s = process.env.MENTORASYS_WEBHOOK_SECRET
  if (s) h["x-conselho-agro-secret"] = s
  return h
}
function crmBase() {
  return process.env.MENTORASYS_BASE_URL ?? "https://app.raccolto.com.br"
}

async function updateMentoraSys(
  email: string,
  cpf: string,
  endereco: Record<string, string>
) {
  const res = await fetch(`${crmBase()}/api/crm/lead/update`, {
    method: "PATCH",
    headers: crmHeaders(),
    body: JSON.stringify({ email, cpf, endereco, status: "Em Negociação" }),
  })
  if (!res.ok) {
    console.error("[checkout] MentoraSys update error:", res.status, await res.text())
  }
}

interface ContratoPayload {
  email: string
  nome: string
  cpf: string
  telefone: string
  cep: string
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
  cidade: string
  estado: string
  asaas_customer_id: string
  asaas_subscription_id?: string
  plano: "mensal" | "anual"
  valorFinal: number
  valorOriginal: number
  cupom?: string
  descontoPct?: number
}

async function registrarContrato(p: ContratoPayload) {
  const res = await fetch(`${crmBase()}/api/contratos`, {
    method: "POST",
    headers: crmHeaders(),
    body: JSON.stringify({
      email:                p.email,
      nome:                 p.nome,
      cpf:                  p.cpf,
      telefone:             p.telefone,
      cep:                  p.cep,
      logradouro:           p.logradouro,
      numero:               p.numero,
      complemento:          p.complemento,
      bairro:               p.bairro,
      cidade:               p.cidade,
      estado:               p.estado,
      asaas_customer_id:    p.asaas_customer_id,
      asaas_subscription_id: p.asaas_subscription_id,
      produto:              "conselho_agro",
      plano:                p.plano,
      valor:                p.valorFinal,
      valor_original:       p.valorOriginal,
      ...(p.cupom ? { cupom: p.cupom, desconto_pct: p.descontoPct ?? 0 } : {}),
      data_inicio:          new Date().toISOString().split("T")[0],
    }),
  })
  if (!res.ok) {
    console.error("[checkout] registrarContrato error:", res.status, await res.text())
  } else {
    console.info("[checkout] contrato registrado:", await res.json())
  }
}

// ── Preço via MentoraSys ──────────────────────────────────────────────────────

async function fetchPrecoMentoraSys(): Promise<{ valorMensalBase: number; valorAnualBase: number }> {
  const fallbackMensal = parseFloat(process.env.INSCRICAO_VALOR ?? "1500")
  const fallbackAnual  = parseFloat(process.env.INSCRICAO_VALOR_ANUAL ?? "5124")
  try {
    const base = process.env.MENTORASYS_BASE_URL ?? "https://app.raccolto.com.br"
    const res  = await fetch(`${base}/api/produtos/conselho_agro`, { cache: "no-store" })
    if (!res.ok) return { valorMensalBase: fallbackMensal, valorAnualBase: fallbackAnual }
    const produto = await res.json()
    return {
      valorAnualBase:  typeof produto.valor_anual  === "number" && produto.valor_anual  > 0 ? produto.valor_anual  : fallbackAnual,
      valorMensalBase: typeof produto.valor_mensal === "number" && produto.valor_mensal > 0 ? produto.valor_mensal : fallbackMensal,
    }
  } catch {
    return { valorMensalBase: fallbackMensal, valorAnualBase: fallbackAnual }
  }
}

// ── Error mapping ─────────────────────────────────────────────────────────────

function mapAsaasError(msg: string): string {
  const m = msg.toLowerCase()
  if (m.includes("number") || m.includes("número"))
    return "Número de cartão inválido. Verifique e tente novamente."
  if (m.includes("holder") || m.includes("titular"))
    return "Nome no cartão inválido."
  if (m.includes("expir") || m.includes("validade"))
    return "Validade do cartão inválida."
  if (m.includes("ccv") || m.includes("cvv") || m.includes("segurança"))
    return "CVV inválido."
  if (m.includes("insufficient") || m.includes("saldo"))
    return "Saldo insuficiente. Tente outro cartão."
  if (m.includes("recusad") || m.includes("declined") || m.includes("refused"))
    return "Cartão recusado pela operadora. Tente outro cartão."
  return msg
}

// ── Handler ───────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      nome, email, telefone, cpf,
      cep, rua, numero, complemento, bairro, cidade, estado,
      plano,
      cupom, descontoPct,
      cardHolderName, cardNumber, cardExpiryMonth, cardExpiryYear, cardCvv,
    } = body

    if (!nome || !email || !cpf || !cardNumber || !cardHolderName) {
      return NextResponse.json({ error: "Dados incompletos." }, { status: 400 })
    }
    if (!ASAAS_KEY) {
      return NextResponse.json({ error: "Pagamento não configurado." }, { status: 503 })
    }

    const planoSelecionado: "mensal" | "anual" = plano === "anual" ? "anual" : "mensal"
    const cpfClean = (cpf as string).replace(/\D/g, "")
    const cepClean = (cep as string).replace(/\D/g, "")
    const cardClean = (cardNumber as string).replace(/\D/g, "")

    // Valor base: MentoraSys é a fonte de verdade; env vars são fallback de emergência
    const { valorMensalBase, valorAnualBase } = await fetchPrecoMentoraSys()
    const valorBase = planoSelecionado === "anual" ? valorAnualBase : valorMensalBase

    // Aplicar desconto de cupom
    const pct = typeof descontoPct === "number" ? descontoPct : 0
    const valorFinal = pct > 0
      ? Math.round(valorBase * (1 - pct / 100) * 100) / 100
      : valorBase

    const endereco = { cep: cepClean, rua, numero, complemento, bairro, cidade, estado }
    const card: CardData = {
      holderName: cardHolderName,
      number: cardClean,
      expiryMonth: cardExpiryMonth,
      expiryYear: cardExpiryYear,
      ccv: cardCvv,
    }
    const holder: HolderInfo = {
      nome, email, cpf: cpfClean,
      fone: (telefone as string) ?? "",
      cep: cepClean, numero,
    }

    // 1. Atualiza CRM com dados pessoais
    await updateMentoraSys(email, cpfClean, endereco)

    // 2. Cria/localiza cliente no Asaas
    const customerId = await upsertAsaasCustomer(nome, email, cpfClean, holder.fone)

    // 3. Processa pagamento conforme plano
    let asaasSubscriptionId: string | undefined
    if (planoSelecionado === "anual") {
      await createAnnualInstallment(customerId, email, valorFinal, card, holder)
    } else {
      asaasSubscriptionId = await createMonthlySubscription(customerId, email, valorFinal, card, holder)
    }

    // 4. Registra contrato no MentoraSys — cria/atualiza cliente + assinatura
    await registrarContrato({
      email,
      nome,
      cpf:                  cpfClean,
      telefone:             holder.fone,
      cep:                  cepClean,
      logradouro:           rua as string ?? "",
      numero:               numero as string ?? "",
      complemento:          complemento as string | undefined,
      bairro:               bairro as string ?? "",
      cidade:               cidade as string ?? "",
      estado:               estado as string ?? "",
      asaas_customer_id:    customerId,
      asaas_subscription_id: asaasSubscriptionId,
      plano:                planoSelecionado,
      valorFinal,
      valorOriginal:        valorBase,
      cupom,
      descontoPct:          pct || undefined,
    })

    // 5. Envia e-mail de boas-vindas em background (não bloqueia a resposta)
    after(async () => {
      try {
        const parcelaMensal = planoSelecionado === "anual" ? valorFinal / 12 : valorFinal
        const result = await resend.emails.send({
          from: EMAIL_FROM,
          to: email,
          subject: welcomeEmailSubject(nome),
          html: welcomeEmailHtml(nome, planoSelecionado, parcelaMensal, valorFinal),
        })
        if (result.error) console.error("[checkout] Resend error:", result.error)
        else console.log("[checkout] E-mail de boas-vindas enviado:", result.data?.id)
      } catch (err) {
        console.error("[checkout] Resend conexão:", err)
      }
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("[checkout] Erro:", err)
    const message = err instanceof Error ? err.message : "Erro interno"
    return NextResponse.json({ error: mapAsaasError(message) }, { status: 422 })
  }
}
