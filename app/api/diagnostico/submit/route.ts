import { NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.RESEND_FROM ?? "O Conselho Agro <no-reply@raccolto.com.br>"

function emailHtml(nome: string, link: string): string {
  const primeiroNome = nome.split(" ")[0]
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Seu Diagnóstico está pronto</title>
</head>
<body style="margin:0;padding:0;background-color:#eef1f5;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#eef1f5;padding:48px 16px">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" role="presentation"
  style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,.10)">

  <!-- Header -->
  <tr>
    <td style="background:#0d2744;padding:40px 48px 32px">
      <p style="margin:0 0 6px;color:#c9a227;font-size:10px;font-weight:700;letter-spacing:.18em;text-transform:uppercase">
        O Conselho Agro
      </p>
      <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:900;line-height:1.35">
        ${primeiroNome}, seu Diagnóstico<br>de Posicionamento Gerencial<br>está pronto
      </h1>
    </td>
  </tr>

  <!-- Divider dourado -->
  <tr><td style="height:4px;background:linear-gradient(90deg,#c9a227 0%,#e8c84a 100%)"></td></tr>

  <!-- Body -->
  <tr>
    <td style="padding:40px 48px 32px">
      <p style="margin:0 0 20px;color:#1a2e44;font-size:15px;line-height:1.75">
        Analisamos sua operação em <strong>quatro dimensões estratégicas</strong>:
        estrutura operacional, gestão de custos, saúde financeira e maturidade gerencial.
      </p>
      <p style="margin:0 0 36px;color:#1a2e44;font-size:15px;line-height:1.75">
        Antes de ver o resultado, assista ao vídeo que preparamos — ele traz o contexto
        para você entender e aproveitar ao máximo a sua análise.
      </p>

      <!-- CTA Button -->
      <table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 36px">
        <tr>
          <td align="center" bgcolor="#c9a227"
            style="border-radius:100px;padding:18px 44px">
            <a href="${link}"
               style="color:#0d2744;font-size:13px;font-weight:900;text-decoration:none;text-transform:uppercase;letter-spacing:.1em;white-space:nowrap;display:block">
              Acessar Meu Diagnóstico &rarr;
            </a>
          </td>
        </tr>
      </table>

      <!-- Link backup -->
      <p style="margin:0;color:#8899aa;font-size:12px;line-height:1.7">
        Se o botão não abrir, copie e cole este endereço no navegador:<br>
        <a href="${link}" style="color:#c9a227;word-break:break-all;font-size:11px">${link}</a>
      </p>
    </td>
  </tr>

  <!-- Separador -->
  <tr><td style="height:1px;background:#e8edf2;margin:0 48px"></td></tr>

  <!-- Footer -->
  <tr>
    <td style="background:#0d2744;padding:24px 48px;text-align:center">
      <p style="margin:0 0 4px;color:rgba(255,255,255,.3);font-size:11px">
        O Conselho Agro &middot; Um produto Raccolto
      </p>
      <p style="margin:0;color:rgba(255,255,255,.2);font-size:10px">
        oconselhoagro.com.br
      </p>
    </td>
  </tr>

</table>
</td></tr>
</table>
</body>
</html>`
}

export async function POST(req: NextRequest) {
  const body = await req.json()

  const baseUrl = process.env.MENTORASYS_BASE_URL ?? "https://app.raccolto.com.br"
  const webhookSecret = process.env.MENTORASYS_WEBHOOK_SECRET
  const appBase = process.env.NEXT_PUBLIC_APP_URL ?? "https://oconselhoagro.com.br"

  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (webhookSecret) headers["x-conselho-agro-secret"] = webhookSecret

  const {
    nomeCompleto, celular, nome: nomeOrig, telefone: telefoneOrig,
    linkDiagnostico,
    ...rest
  } = body

  const nome = nomeOrig ?? nomeCompleto ?? ""
  const email: string = body.email ?? ""
  const link: string = linkDiagnostico ?? `${appBase}/diagnostico`

  const payload = { ...rest, nome, telefone: telefoneOrig ?? celular }

  try {
    const res = await fetch(`${baseUrl}/api/diagnostico-lead`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const err = await res.text()
      console.error("[diagnostico/submit] Erro MentoraSys:", res.status, err)
      return NextResponse.json({ error: "Erro ao registrar diagnóstico" }, { status: 502 })
    }

    const data = await res.json()

    // Send email only when a specific diagnostic link exists (not for "outro" or bare registrations)
    if (email && linkDiagnostico) {
      resend.emails.send({
        from: FROM,
        to: email,
        subject: `${nome.split(" ")[0]}, seu Diagnóstico de Posicionamento Gerencial está pronto`,
        html: emailHtml(nome, link),
      }).catch(err => console.error("[diagnostico/submit] Resend error:", err))
    }

    return NextResponse.json({ ok: true, lead_id: data.lead_id }, { status: 201 })
  } catch (err) {
    console.error("[diagnostico/submit] Erro de conexão:", err)
    return NextResponse.json({ error: "Erro de conexão" }, { status: 502 })
  }
}
