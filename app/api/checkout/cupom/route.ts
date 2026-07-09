import { NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  try {
    const { cupom, email, plano } = await req.json()
    if (!cupom?.trim()) return NextResponse.json({ valido: false })

    const base = process.env.MENTORASYS_BASE_URL ?? "https://app.raccolto.com.br"
    const secret = process.env.MENTORASYS_WEBHOOK_SECRET
    const headers: Record<string, string> = { "Content-Type": "application/json" }
    if (secret) headers["x-conselho-agro-secret"] = secret

    const url = `${base}/api/campanhas/validar`
    console.log("[cupom] base:", base, "→ url:", url)

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify({ codigo: cupom.trim().toUpperCase(), canal: "CONSELHO_AGRO" }),
    })

    console.log("[cupom] status:", res.status)

    if (!res.ok) {
      const txt = await res.text().catch(() => "")
      console.log("[cupom] body:", txt)
      return NextResponse.json({ valido: false, erro: "Cupom não reconhecido." })
    }

    const data = await res.json()
    if (!data.valido) {
      return NextResponse.json({ valido: false, erro: data.mensagem ?? "Cupom inválido ou expirado." })
    }
    return NextResponse.json({
      valido: true,
      tipo: data.tipo_desconto === "FIXO" ? "fixo" : "percentual",
      valor: data.desconto_pct || data.desconto_fixo || 0,
      mensagem: data.mensagem,
    })
  } catch (err) {
    console.error("[cupom] erro de conexão:", err)
    return NextResponse.json({ valido: false, erro: "Serviço de cupons indisponível." })
  }
}
