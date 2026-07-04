import { NextRequest, NextResponse } from "next/server"

/*
  Asaas Webhook — Configuração no painel Asaas:
    URL: https://oconselhoagro.com.br/api/webhook/asaas
    Eventos: PAYMENT_RECEIVED, PAYMENT_OVERDUE, PAYMENT_DELETED

  Asaas envia o campo `accessToken` no body para autenticação.
  Configurar ASAAS_WEBHOOK_TOKEN no .env com o mesmo valor do painel.
*/

async function updateCrmStatus(email: string, status: string) {
  const base = process.env.MENTORASYS_BASE_URL ?? "https://app.raccolto.com.br"
  const secret = process.env.MENTORASYS_WEBHOOK_SECRET

  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (secret) headers["x-conselho-agro-secret"] = secret

  const res = await fetch(`${base}/api/crm/lead/update`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ email, status }),
  })

  if (!res.ok) {
    const err = await res.text()
    console.error("[webhook/asaas] CRM update error:", res.status, err)
  }
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  // Verify Asaas token
  const webhookToken = process.env.ASAAS_WEBHOOK_TOKEN
  if (webhookToken && body.accessToken !== webhookToken) {
    console.warn("[webhook/asaas] Token inválido recebido")
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const event = body.event as string | undefined
  const payment = body.payment as Record<string, unknown> | undefined

  if (!event || !payment) {
    return NextResponse.json({ ok: true, skipped: "no event/payment" })
  }

  // externalReference was set as the lead's email when creating the payment
  const email = payment.externalReference as string | undefined
  if (!email) {
    return NextResponse.json({ ok: true, skipped: "no externalReference" })
  }

  console.info(`[webhook/asaas] event=${event} email=${email} paymentId=${payment.id}`)

  if (event === "PAYMENT_RECEIVED") {
    // Payment confirmed → mark as "Ganho" in CRM
    await updateCrmStatus(email, "Ganho")
    return NextResponse.json({ ok: true, action: "Ganho" })
  }

  if (event === "PAYMENT_OVERDUE") {
    // Overdue without payment → keep as "Em Negociação"
    await updateCrmStatus(email, "Em Negociação")
    return NextResponse.json({ ok: true, action: "Em Negociação" })
  }

  if (event === "PAYMENT_DELETED" || event === "PAYMENT_REFUNDED") {
    await updateCrmStatus(email, "Em Negociação")
    return NextResponse.json({ ok: true, action: "Em Negociação" })
  }

  // Other events: acknowledge without action
  return NextResponse.json({ ok: true, skipped: event })
}
