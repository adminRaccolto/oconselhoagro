import { NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"
import { decodeRelatorio } from "@/lib/diagnostico-codec"
import { computeScores } from "@/lib/diagnostico-score"

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.RESEND_FROM ?? "O Conselho Agro <no-reply@raccolto.com.br>"

function emailHtml(nome: string, link: string): string {
  const primeiroNome = nome.split(" ")[0]
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Seu Diagnóstico de Posicionamento Gerencial está pronto</title>
</head>
<body style="margin:0;padding:0;background-color:#0d2744;font-family:Georgia,'Times New Roman',serif">
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#0d2744;padding:32px 16px">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" role="presentation"
  style="max-width:600px;width:100%;background:#ffffff;border-radius:4px;overflow:hidden">

  <!-- Faixa dourada topo -->
  <tr><td style="height:5px;background:linear-gradient(90deg,#c9a227 0%,#e8c84a 60%,#c9a227 100%)"></td></tr>

  <!-- Header -->
  <tr>
    <td style="background:#0d2744;padding:36px 48px 28px">
      <p style="margin:0 0 24px;color:#c9a227;font-size:9px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;font-family:Arial,sans-serif">
        O Conselho Agro &nbsp;·&nbsp; Diagnóstico de Posicionamento Gerencial
      </p>
      <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:900;line-height:1.3;font-family:Arial,sans-serif">
        ${primeiroNome}, seu diagnóstico<br>está pronto para leitura
      </h1>
    </td>
  </tr>

  <!-- Body -->
  <tr>
    <td style="padding:36px 48px 12px;background:#f8f9fb">
      <p style="margin:0 0 18px;color:#1a2e44;font-size:15px;line-height:1.8;font-family:Arial,sans-serif">
        Avaliamos sua propriedade em <strong>quatro dimensões estratégicas</strong> — operação, custos, saúde financeira e maturidade gerencial — e geramos recomendações específicas para o seu perfil de negócio.
      </p>
      <p style="margin:0 0 30px;color:#1a2e44;font-size:15px;line-height:1.8;font-family:Arial,sans-serif">
        O relatório completo está disponível online. Clique no botão abaixo para acessá-lo:
      </p>

      <!-- CTA Button -->
      <table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 30px">
        <tr>
          <td align="center" bgcolor="#c9a227"
            style="border-radius:4px;padding:20px 48px">
            <a href="${link}"
               style="color:#0d2744;font-size:13px;font-weight:900;text-decoration:none;text-transform:uppercase;letter-spacing:.12em;white-space:nowrap;display:block;font-family:Arial,sans-serif">
              Abrir meu diagnóstico &rarr;
            </a>
          </td>
        </tr>
      </table>
    </td>
  </tr>

  <!-- Nota -->
  <tr>
    <td style="padding:12px 48px 36px;background:#f8f9fb;border-top:1px solid #e4e8ee">
      <p style="margin:0;color:#8899aa;font-size:12px;line-height:1.7;font-family:Arial,sans-serif">
        Se o botão não abrir, copie este endereço e cole no seu navegador:<br>
        <a href="${link}" style="color:#c9a227;word-break:break-all;font-size:11px">${link}</a>
      </p>
    </td>
  </tr>

  <!-- Footer -->
  <tr>
    <td style="background:#0d2744;padding:20px 48px;text-align:center">
      <p style="margin:0 0 3px;color:rgba(255,255,255,.3);font-size:11px;font-family:Arial,sans-serif">
        O Conselho Agro &nbsp;·&nbsp; Um produto Raccolto
      </p>
      <p style="margin:0;color:rgba(255,255,255,.18);font-size:10px;font-family:Arial,sans-serif">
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
    email: emailBody, atividade, sistemaGado, cpfCnpj,
    linkDiagnostico,
  } = body

  const nome = nomeOrig ?? nomeCompleto ?? ""
  const email: string = emailBody ?? ""
  const link: string = linkDiagnostico ?? `${appBase}/diagnostico`

  // Decodifica o snapshot do link para calcular scores reais
  let scoreTotal: number | undefined
  let nivel: string | undefined
  let scoreB1: number | undefined, scoreB2: number | undefined
  let scoreB3: number | undefined, scoreB4: number | undefined, scoreB5: number | undefined
  let formFields: Record<string, unknown> = {}

  if (linkDiagnostico) {
    const token = (linkDiagnostico as string).split("/").pop()
    if (token) {
      const form = decodeRelatorio(token)
      if (form) {
        const scores = computeScores(form)
        scoreTotal = scores.total
        nivel = scores.nivel
        scoreB1 = scores.b1; scoreB2 = scores.b2
        scoreB3 = scores.b3; scoreB4 = scores.b4; scoreB5 = scores.b5
        // Campos do questionário (sem email — MentoraSys dispara e-mail automático na criação)
        const { email: _e, ...rest } = form as unknown as Record<string, unknown>
        void _e
        formFields = rest
      }
    }
  }

  // Omit email from MentoraSys payload — their system sends an automatic email on lead creation
  // and we can't disable that behavior on their side.
  const payload: Record<string, unknown> = {
    nome,
    telefone: telefoneOrig ?? celular,
    atividade,
    ...(sistemaGado ? { sistemaGado } : {}),
    ...(cpfCnpj     ? { cpfCnpj }     : {}),
    ...(scoreTotal !== undefined ? { scoreTotal, nivel, scoreB1, scoreB2, scoreB3, scoreB4, scoreB5 } : {}),
    ...formFields,
    linkDiagnostico: link,
  }

  // Registra ou atualiza lead no MentoraSys — não bloqueante
  ;(async () => {
    try {
      // Tenta atualizar lead existente pelo email (evita duplicatas)
      if (email) {
        const patchRes = await fetch(`${baseUrl}/api/crm/lead/update`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ email, ...payload }),
        })
        if (patchRes.ok) {
          console.log("[diagnostico/submit] Lead atualizado no MentoraSys")
          return
        }
        // 404 = lead não existe ainda; outros erros: loga mas tenta criar
        if (patchRes.status !== 404) {
          const err = await patchRes.text().catch(() => "")
          console.warn("[diagnostico/submit] MentoraSys PATCH warning:", patchRes.status, err)
        }
      }

      // Lead não existe: cria novo (sem email para não disparar e-mail automático do MentoraSys)
      const postRes = await fetch(`${baseUrl}/api/diagnostico-lead`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      })
      if (!postRes.ok) {
        const err = await postRes.text().catch(() => "")
        console.error("[diagnostico/submit] MentoraSys create error:", postRes.status, err)
      } else {
        console.log("[diagnostico/submit] Lead criado no MentoraSys")
      }
    } catch (err) {
      console.error("[diagnostico/submit] MentoraSys conexão:", err)
    }
  })()

  // Envia e-mail com o link do relatório
  if (email && linkDiagnostico) {
    try {
      const emailResult = await resend.emails.send({
        from: FROM,
        to: email,
        subject: `${nome.split(" ")[0]}, seu diagnóstico está pronto — O Conselho Agro`,
        html: emailHtml(nome, link),
      })
      if (emailResult.error) {
        console.error("[diagnostico/submit] Resend error:", emailResult.error)
      } else {
        console.log("[diagnostico/submit] Email enviado:", emailResult.data?.id)
      }
    } catch (err) {
      console.error("[diagnostico/submit] Resend conexão:", err)
    }
  }

  return NextResponse.json({ ok: true }, { status: 201 })
}
