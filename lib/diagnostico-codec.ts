import type { FormSnapshot } from "./diagnostico-score"

// Chaves compactas para minimizar o tamanho da URL
const MAP: Array<[keyof FormSnapshot, string]> = [
  ["nome",                  "n"],
  ["email",                 "e"],
  ["atividade",             "a"],
  ["sistemaGado",           "sg"],
  ["temEstruturaPropria",   "est"],
  ["percentualArrendado",   "arr"],
  ["operacoesTerceirizadas","ops"],
  ["producaoMedia",         "prod"],
  ["taxaLotacao",           "tl"],
  ["taxaDesfrute",          "td"],
  ["pastageDegradada",      "pd"],
  ["mesesSemiConf",         "ms"],
  ["gpdMedio",              "gpd"],
  ["diasConfinamento",      "dc"],
  ["custoInsumos",          "ci"],
  ["conversaoAlimentar",    "conv"],
  ["custoDietaArroba",      "cda"],
  ["hectaresPorTrabalhador","hpt"],
  ["travaComercializacao",  "trav"],
  ["boaLeituraMercado",     "merc"],
  ["frustracaoSafraIdx",    "frus"],
  ["sacasPerdidas",         "sp"],
  ["percentualCusteio",     "custeio"],
  ["captacoes",             "cap"],
  ["usaSoftwareGestao",     "sw"],
  ["sabeCustoPorUnidade",   "cust"],
  ["clarezaCustos",         "clar"],
  ["baseDecisoes",          "base"],
  ["reuniaoFechamento",     "reun"],
  ["profissionais",           "profs"],
  ["satisfacaoProfissionais", "sat"],
  ["profissionaisAlinhados",  "palin"],
  ["sentimentoAlinhamento",   "sent"],
]

export function encodeRelatorio(form: FormSnapshot): string {
  const compact: Record<string, unknown> = {}
  for (const [full, short] of MAP) {
    const v = form[full]
    if (v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0)) {
      compact[short] = v
    }
  }
  const json = JSON.stringify(compact)
  const bytes = new TextEncoder().encode(json)
  let binary = ""
  bytes.forEach(b => { binary += String.fromCharCode(b) })
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "")
}

export function decodeRelatorio(token: string): FormSnapshot | null {
  try {
    const json = Buffer.from(token, "base64url").toString("utf8")
    const compact = JSON.parse(json) as Record<string, unknown>
    const form: Partial<FormSnapshot> = {}
    for (const [full, short] of MAP) {
      if (compact[short] !== undefined) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(form as any)[full] = compact[short]
      }
    }
    return form as FormSnapshot
  } catch {
    return null
  }
}
