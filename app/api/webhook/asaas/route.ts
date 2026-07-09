import { NextRequest, NextResponse } from "next/server"

/*
  Asaas Webhook — Configuração no painel Asaas:
    URL: https://oconselhoagro.com.br/api/webhook/asaas
    Eventos: PAYMENT_RECEIVED, PAYMENT_CONFIRMED, PAYMENT_OVERDUE,
             PAYMENT_DELETED, PAYMENT_REFUNDED

  Asaas envia o campo `accessToken` no body para autenticação.
  Configurar ASAAS_WEBHOOK_TOKEN no .env com o mesmo valor do painel.

  O campo `externalReference` da cobrança é o e-mail do lead,
  usado para localizar o registro no MentoraSys.
*/

function crmHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" }
  const s = process.env.MENTORASYS_WEBHOOK_SECRET
  if (s) h["x-conselho-agro-secret"] = s
  return h
}

function crmBase(): string {
  return process.env.MENTORASYS_BASE_URL ?? "https://app.raccolto.com.br"
}

// ── Registra a venda + converte lead em cliente no MentoraSys ─────────────────
// Endpoint esperado: POST /api/contratos
// Body:
//   {
//     email: string,                 // identifica o lead
//     produto: "conselho_agro",
//     plano: "mensal" | "anual",
//     valor: number,
//     asaas_customer_id: string,
//     asaas_payment_id: string,
//     data_inicio: string            // "YYYY-MM-DD"
//   }
// Resposta esperada: { ok: true, contrato_id, cliente_id }
async function registrarVenda(
  email: string,
  payment: Record<string, unknown>
): Promise<void> {
  const valor            = (payment.value as number) ?? 0
  const asaasCustomerId  = payment.customer as string | undefined
  const asaasPaymentId   = payment.id       as string | undefined
  const plano            = valor >= 10000 ? "anual" : "mensal"
  const dataInicio       = new Date().toISOString().split("T")[0]

  const res = await fetch(`${crmBase()}/api/contratos`, {
    method: "POST",
    headers: crmHeaders(),
    body: JSON.stringify({
      email,
      produto:            "conselho_agro",
      plano,
      valor,
      asaas_customer_id:  asaasCustomerId,
      asaas_payment_id:   asaasPaymentId,
      data_inicio:        dataInicio,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    console.error("[webhook/asaas] registrarVenda error:", res.status, err)
  } else {
    const data = await res.json()
    console.info("[webhook/asaas] contrato registrado:", data)
  }
}

// ── Atualiza status do lead/contrato no MentoraSys ────────────────────────────
// Endpoint esperado: PATCH /api/crm/lead/update
// Body: { email, status }
async function updateCrmStatus(email: string, status: string): Promise<void> {
  const res = await fetch(`${crmBase()}/api/crm/lead/update`, {
    method: "PATCH",
    headers: crmHeaders(),
    body: JSON.stringify({ email, status }),
  })
  if (!res.ok) {
    const err = await res.text()
    console.error("[webhook/asaas] updateCrmStatus error:", res.status, err)
  }
}

// ── Handler principal ─────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  // Autenticação — token configurado no painel Asaas
  const webhookToken = process.env.ASAAS_WEBHOOK_TOKEN
  if (webhookToken && body.accessToken !== webhookToken) {
    console.warn("[webhook/asaas] Token inválido")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const event   = body.event   as string                       | undefined
  const payment = body.payment as Record<string, unknown>      | undefined

  if (!event || !payment) {
    return NextResponse.json({ ok: true, skipped: "no event/payment" })
  }

  // externalReference = e-mail do lead (definido em /api/inscricao ao criar cobrança)
  const email = payment.externalReference as string | undefined
  if (!email) {
    return NextResponse.json({ ok: true, skipped: "no externalReference" })
  }

  console.info(`[webhook/asaas] event=${event} email=${email} paymentId=${payment.id}`)

  // Pagamento confirmado → registrar venda + converter lead em cliente
  if (event === "PAYMENT_RECEIVED" || event === "PAYMENT_CONFIRMED") {
    await registrarVenda(email, payment)
    return NextResponse.json({ ok: true, action: "contrato_registrado" })
  }

  // Inadimplência → atualizar status (não cancela o contrato ainda)
  if (event === "PAYMENT_OVERDUE") {
    await updateCrmStatus(email, "Inadimplente")
    return NextResponse.json({ ok: true, action: "Inadimplente" })
  }

  // Cancelamento / estorno → reverter status
  if (event === "PAYMENT_DELETED" || event === "PAYMENT_REFUNDED") {
    await updateCrmStatus(email, "Cancelado")
    return NextResponse.json({ ok: true, action: "Cancelado" })
  }

  return NextResponse.json({ ok: true, skipped: event })
}
