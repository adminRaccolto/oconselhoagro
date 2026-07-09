export function welcomeEmailHtml(
  nome: string,
  plano: "mensal" | "anual",
  parcelaMensal: number,
  valorTotal: number
): string {
  const primeiroNome = nome.split(" ")[0]
  const brl = (v: number) =>
    v.toLocaleString("pt-BR", { minimumFractionDigits: v % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })

  const descricaoCobranca =
    plano === "anual"
      ? `12x de R$ ${brl(parcelaMensal)}/mês (total R$ ${brl(valorTotal)}/ano)`
      : `R$ ${brl(valorTotal)}/mês`

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bem-vindo ao O Conselho Agro</title>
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
      <p style="margin:0 0 20px;color:#c9a227;font-size:9px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;font-family:Arial,sans-serif">
        O Conselho Agro &nbsp;·&nbsp; Plano ${plano === "anual" ? "Anual" : "Mensal"} ativado
      </p>
      <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:900;line-height:1.3;font-family:Arial,sans-serif">
        Bem-vindo, ${primeiroNome}.<br>Sua assinatura está confirmada.
      </h1>
    </td>
  </tr>

  <!-- Resumo da assinatura -->
  <tr>
    <td style="padding:28px 48px 0;background:#f8f9fb">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation"
        style="background:#0d2744;border-radius:4px;overflow:hidden">
        <tr><td style="height:3px;background:linear-gradient(90deg,#c9a227,#e8c84a,#c9a227)"></td></tr>
        <tr>
          <td style="padding:20px 24px">
            <p style="margin:0 0 4px;color:rgba(255,255,255,.45);font-size:10px;letter-spacing:.18em;text-transform:uppercase;font-family:Arial,sans-serif">
              Resumo da assinatura
            </p>
            <p style="margin:0;color:#ffffff;font-size:16px;font-weight:700;font-family:Arial,sans-serif">
              ${descricaoCobranca}
            </p>
          </td>
        </tr>
      </table>
    </td>
  </tr>

  <!-- Body -->
  <tr>
    <td style="padding:28px 48px 8px;background:#f8f9fb">
      <p style="margin:0 0 18px;color:#1a2e44;font-size:15px;line-height:1.8;font-family:Arial,sans-serif">
        Você acaba de entrar para o grupo de produtores que tomam decisões com informação de qualidade. Nossa equipe vai entrar em contato pelo WhatsApp nas próximas horas para apresentar tudo o que você tem acesso.
      </p>
    </td>
  </tr>

  <!-- Próximos passos -->
  <tr>
    <td style="padding:0 48px 28px;background:#f8f9fb">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
        <tr>
          <td style="padding:20px 24px;background:#ffffff;border-radius:4px;border:1px solid #e4e8ee">
            <p style="margin:0 0 14px;color:#0d2744;font-size:10px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;font-family:Arial,sans-serif">
              O que acontece agora
            </p>
            <!-- Item 1 -->
            <table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 10px">
              <tr>
                <td style="width:22px;vertical-align:top;padding-top:2px">
                  <div style="width:18px;height:18px;background:#c9a227;border-radius:50%;text-align:center;line-height:18px">
                    <span style="color:#0d2744;font-size:10px;font-weight:900;font-family:Arial,sans-serif">1</span>
                  </div>
                </td>
                <td style="padding-left:10px">
                  <p style="margin:0;color:#1a2e44;font-size:14px;line-height:1.6;font-family:Arial,sans-serif">
                    <strong>Nosso time entra em contato</strong> via WhatsApp para orientar seu onboarding e apresentar os consultores disponíveis.
                  </p>
                </td>
              </tr>
            </table>
            <!-- Item 2 -->
            <table cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 10px">
              <tr>
                <td style="width:22px;vertical-align:top;padding-top:2px">
                  <div style="width:18px;height:18px;background:#c9a227;border-radius:50%;text-align:center;line-height:18px">
                    <span style="color:#0d2744;font-size:10px;font-weight:900;font-family:Arial,sans-serif">2</span>
                  </div>
                </td>
                <td style="padding-left:10px">
                  <p style="margin:0;color:#1a2e44;font-size:14px;line-height:1.6;font-family:Arial,sans-serif">
                    <strong>Você agendará sua primeira sessão</strong> com o consultor mais alinhado ao seu perfil e às suas metas de resultado.
                  </p>
                </td>
              </tr>
            </table>
            <!-- Item 3 -->
            <table cellpadding="0" cellspacing="0" role="presentation">
              <tr>
                <td style="width:22px;vertical-align:top;padding-top:2px">
                  <div style="width:18px;height:18px;background:#c9a227;border-radius:50%;text-align:center;line-height:18px">
                    <span style="color:#0d2744;font-size:10px;font-weight:900;font-family:Arial,sans-serif">3</span>
                  </div>
                </td>
                <td style="padding-left:10px">
                  <p style="margin:0;color:#1a2e44;font-size:14px;line-height:1.6;font-family:Arial,sans-serif">
                    <strong>Tome decisões com dados reais</strong> — inteligência de mercado, análise de custo e acompanhamento de resultados ao longo do ano.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </td>
  </tr>

  <!-- Nota de suporte -->
  <tr>
    <td style="padding:0 48px 32px;background:#f8f9fb;border-top:0">
      <p style="margin:0;color:#8899aa;font-size:12px;line-height:1.7;font-family:Arial,sans-serif">
        Dúvidas? Responda este e-mail ou fale diretamente com nossa equipe pelo WhatsApp.
        Este é um e-mail transacional enviado por <a href="https://oconselhoagro.com.br" style="color:#c9a227;text-decoration:none">oconselhoagro.com.br</a>.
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

export function welcomeEmailSubject(nome: string): string {
  return `${nome.split(" ")[0]}, seja bem-vindo ao O Conselho Agro`
}
