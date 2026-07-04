import { NextRequest, NextResponse } from "next/server"

const ASAAS_BASE =
  process.env.ASAAS_SANDBOX === "false"
    ? "https://api.asaas.com/v3"
    : "https://sandbox.asaas.com/api/v3"

const ASAAS_KEY = process.env.ASAAS_API_KEY ?? ""

const asaasHeaders = {
  "Content-Type": "application/json",
  access_token: ASAAS_KEY,
}

async function upsertAsaasCustomer(
  nome: string,
  email: string,
  cpf: string,
  fone: string
): Promise<string> {
  // Search existing customer by CPF
  const search = await fetch(
    `${ASAAS_BASE}/customers?cpfCnpj=${cpf}&limit=1`,
    { headers: asaasHeaders }
  )
  const searchData = await search.json()
  if (searchData.data?.length > 0) return searchData.data[0].id as string

  // Create new customer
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
    console.error("[inscricao] Asaas customer error:", customer)
    throw new Error("Erro ao criar cliente no Asaas")
  }
  return customer.id as string
}

async function createAsaasPayment(customerId: string, email: string): Promise<string> {
  const valor = parseFloat(process.env.INSCRICAO_VALOR ?? "1500")
  const descricao = process.env.INSCRICAO_DESCRICAO ?? "O Conselho Agro — Assinatura Mensal"

  // Due date: today + 3 days
  const due = new Date()
  due.setDate(due.getDate() + 3)
  const dueDate = due.toISOString().split("T")[0]

  const res = await fetch(`${ASAAS_BASE}/payments`, {
    method: "POST",
    headers: asaasHeaders,
    body: JSON.stringify({
      customer: customerId,
      billingType: "UNDEFINED",   // Asaas shows all options (PIX, boleto, cartão)
      value: valor,
      dueDate,
      description: descricao,
      externalReference: email,  // Used by webhook to find the CRM lead
    }),
  })
  const payment = await res.json()
  if (!payment.invoiceUrl) {
    console.error("[inscricao] Asaas payment error:", payment)
    throw new Error("Erro ao gerar cobrança no Asaas")
  }
  return payment.invoiceUrl as string
}

async function updateMentoraSys(
  email: string,
  cpf: string,
  endereco: Record<string, string>,
  status?: string
) {
  const base = process.env.MENTORASYS_BASE_URL ?? "https://app.raccolto.com.br"
  const secret = process.env.MENTORASYS_WEBHOOK_SECRET

  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (secret) headers["x-conselho-agro-secret"] = secret

  const payload: Record<string, unknown> = { email, cpf, endereco }
  if (status) payload.status = status

  const res = await fetch(`${base}/api/crm/lead/update`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    const err = await res.text()
    console.error("[inscricao] MentoraSys update error:", res.status, err)
    // Non-blocking — continue even if CRM update fails
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      relatorioId: _unused,
      nome, email, telefone,
      cpf, cep, rua, numero, complemento, bairro, cidade, estado,
    } = body

    if (!nome || !email || !cpf) {
      return NextResponse.json({ error: "Campos obrigatórios: nome, email, cpf" }, { status: 400 })
    }

    const endereco = { cep, rua, numero, complemento, bairro, cidade, estado }

    // 1. Update CRM with CPF/address + set status to "Em Negociação"
    await updateMentoraSys(email, cpf, endereco, "Em Negociação")

    // 2. If Asaas not configured, return success without checkout URL
    if (!ASAAS_KEY) {
      console.warn("[inscricao] ASAAS_API_KEY not set — skipping payment creation")
      return NextResponse.json({ ok: true, checkoutUrl: null })
    }

    // 3. Create/find Asaas customer
    const customerId = await upsertAsaasCustomer(nome, email, cpf, telefone ?? "")

    // 4. Create payment and return checkout URL
    const checkoutUrl = await createAsaasPayment(customerId, email)

    return NextResponse.json({ ok: true, checkoutUrl })
  } catch (err) {
    console.error("[inscricao] Erro:", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro interno" },
      { status: 500 }
    )
  }
}
