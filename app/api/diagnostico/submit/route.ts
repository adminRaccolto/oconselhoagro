import { NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"
import { encryptSnapshot } from "@/lib/diagnostico-crypto"
import { computeScores } from "@/lib/diagnostico-score"
import type { FormSnapshot } from "@/lib/diagnostico-score"
import { createShortLink } from "@/lib/short-link"

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = process.env.RESEND_FROM ?? "O Conselho Agro <no-reply@raccolto.com.br>"

function formatWhatsAppNumber(raw: string): string | null {
  const digits = raw.replace(/\D/g, "")
  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) return digits
  if (digits.length === 10 || digits.length === 11) return `55${digits}`
  return null
}

async function sendWhatsApp(telefone: string, nome: string, link: string): Promise<void> {
  const apiUrl  = process.env.EVOLUTION_API_URL
  const apiKey  = process.env.EVOLUTION_API_KEY
  const instance = process.env.EVOLUTION_INSTANCE
  if (!apiUrl || !apiKey || !instance) return

  const number = formatWhatsAppNumber(telefone)
  if (!number) {
    console.warn("[diagnostico/submit] WhatsApp: número inválido:", telefone)
    return
  }

  const primeiroNome = nome.split(" ")[0]
  const text = `Olá, ${primeiroNome}! 👋\n\nSeu *Diagnóstico de Posicionamento Gerencial* está pronto.\n\nAcesse o link abaixo para ver sua análise completa:\n${link}\n\n_O Conselho Agro_`

  const res = await fetch(`${apiUrl}/message/sendText/${instance}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: apiKey },
    body: JSON.stringify({ number, text }),
  }).catch(() => null)

  if (!res?.ok) {
    const err = await res?.text().catch(() => "")
    console.error("[diagnostico/submit] WhatsApp error:", res?.status, err)
  } else {
    console.log("[diagnostico/submit] WhatsApp enviado para:", number)
  }
}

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

  const nome:  string = body.nome ?? body.nomeCompleto ?? ""
  const email: string = body.email ?? ""
  const telefone: string = body.telefone ?? body.celular ?? ""

  // Constrói o FormSnapshot completo no servidor — o cliente não gera mais a URL
  const snapshot: FormSnapshot = {
    nome,
    email,
    atividade:              body.atividade ?? "",
    sistemaGado:            body.sistemaGado ?? null,
    temEstruturaPropria:    body.temEstruturaPropria ?? null,
    percentualArrendado:    body.percentualArrendado ?? null,
    operacoesTerceirizadas: body.operacoesTerceirizadas ?? [],
    producaoMedia:          body.producaoMedia ?? "",
    taxaLotacao:            body.taxaLotacao ?? "",
    taxaDesfrute:           body.taxaDesfrute ?? "",
    pastageDegradada:       body.pastageDegradada ?? "",
    mesesSemiConf:          body.mesesSemiConf ?? "",
    gpdMedio:               body.gpdMedio ?? "",
    diasConfinamento:       body.diasConfinamento ?? "",
    custoInsumos:           body.custoInsumos ?? "",
    conversaoAlimentar:     body.conversaoAlimentar ?? "",
    custoDietaArroba:       body.custoDietaArroba ?? "",
    hectaresPorTrabalhador: body.hectaresPorTrabalhador ?? null,
    travaComercializacao:   body.travaComercializacao ?? null,
    boaLeituraMercado:      body.boaLeituraMercado ?? null,
    frustracaoSafraIdx:     body.frustracaoSafra ?? body.frustracaoSafraIdx ?? null,
    sacasPerdidas:          body.sacasPerdidas?.toString() ?? "",
    percentualCusteio:      body.percentualCusteio ?? "",
    captacoes:              body.captacoes ?? "",
    usaSoftwareGestao:      body.usaSoftwareGestao ?? "",
    sabeCustoPorUnidade:    body.sabeCustoPorUnidade ?? null,
    clarezaCustos:          body.clarezaCustos ?? null,
    baseDecisoes:           body.baseDecisoes ?? "",
    reuniaoFechamento:      body.reuniaoFechamento ?? null,
    profissionais:          body.profissionais ?? [],
    satisfacaoProfissionais: body.satisfacaoProfissionais ?? {},
    profissionaisAlinhados: body.profissionaisAlinhados ?? null,
    sentimentoAlinhamento:  body.sentimentoAlinhamento ?? "",
  }

  // Gera URL criptografada no servidor — PII nunca fica exposta na URL
  let link: string
  let shareUrl: string
  try {
    const token = encryptSnapshot(snapshot)
    link = `${appBase}/relatorio/${token}`
    const shortId = await createShortLink(token).catch(() => null)
    shareUrl = shortId ? `${appBase}/r/${shortId}` : link
  } catch (err) {
    console.error("[diagnostico/submit] Falha ao criptografar snapshot:", err)
    return NextResponse.json({ error: "Erro interno ao gerar relatório." }, { status: 500 })
  }

  // Calcula scores para enviar ao MentoraSys
  const scores = computeScores(snapshot)
  const { email: _e, ...snapshotSemEmail } = snapshot as unknown as Record<string, unknown>
  void _e

  const payload: Record<string, unknown> = {
    nome,
    telefone,
    atividade:  snapshot.atividade,
    ...(snapshot.sistemaGado ? { sistemaGado: snapshot.sistemaGado } : {}),
    ...(body.cpfCnpj         ? { cpfCnpj: body.cpfCnpj }           : {}),
    scoreTotal: scores.total,
    nivel:      scores.nivel,
    scoreB1: scores.b1, scoreB2: scores.b2,
    scoreB3: scores.b3, scoreB4: scores.b4, scoreB5: scores.b5,
    ...snapshotSemEmail,
    linkDiagnostico: link,
  }

  // Executa MentoraSys e e-mail em paralelo — ambos aguardados para garantir execução em serverless
  await Promise.allSettled([
    // Move o lead existente para a etapa "Diagnostico" via PATCH (sem duplicar).
    // Se 404 (lead não existe ainda), cria via POST como fallback.
    (async () => {
      const diagnosticoPayload = {
        ...payload,
        email,
        etapa: "Diagnostico",
        tags: ["Diagnostico"],
      }

      const patchRes = await fetch(`${baseUrl}/api/crm/lead/update`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(diagnosticoPayload),
      }).catch(() => null)

      if (patchRes?.ok) {
        console.log("[diagnostico/submit] Lead movido para etapa Diagnostico no MentoraSys")
        return
      }

      if (patchRes && patchRes.status !== 404) {
        const err = await patchRes.text().catch(() => "")
        console.warn("[diagnostico/submit] MentoraSys PATCH warning:", patchRes.status, err)
      }

      // Fallback: lead não existe → cria incluindo ambas as tags
      const postRes = await fetch(`${baseUrl}/api/diagnostico-lead`, {
        method: "POST",
        headers,
        body: JSON.stringify({ ...diagnosticoPayload, tags: ["O Conselho Agro", "Diagnostico"] }),
      }).catch(() => null)

      if (!postRes?.ok) {
        const err = await postRes?.text().catch(() => "")
        console.error("[diagnostico/submit] MentoraSys create error:", postRes?.status, err)
      } else {
        console.log("[diagnostico/submit] Lead criado na etapa Diagnostico no MentoraSys")
      }
    })(),

    // Envia e-mail com link do relatório
    email && shareUrl
      ? resend.emails.send({
          from: FROM,
          to: email,
          subject: `${nome.split(" ")[0]}, seu diagnóstico está pronto — O Conselho Agro`,
          html: emailHtml(nome, shareUrl),
        }).then(result => {
          if (result.error) console.error("[diagnostico/submit] Resend error:", result.error)
          else console.log("[diagnostico/submit] Email enviado:", result.data?.id)
        }).catch(err => console.error("[diagnostico/submit] Resend conexão:", err))
      : Promise.resolve(),

    // Envia link do diagnóstico via WhatsApp (Evolution API)
    telefone && shareUrl
      ? sendWhatsApp(telefone, nome, shareUrl).catch(err => console.error("[diagnostico/submit] WhatsApp conexão:", err))
      : Promise.resolve(),
  ])

  return NextResponse.json({ ok: true, relatorioUrl: link }, { status: 201 })
}
