export interface FormSnapshot {
  nome: string
  email: string
  atividade: string
  sistemaGado: string | null
  temEstruturaPropria: boolean | null
  percentualArrendado: number | null
  operacoesTerceirizadas: string[]
  producaoMedia: string
  taxaLotacao: string
  taxaDesfrute: string
  pastageDegradada: string
  mesesSemiConf: string
  gpdMedio: string
  diasConfinamento: string
  custoInsumos: string
  conversaoAlimentar: string
  custoDietaArroba: string
  hectaresPorTrabalhador: number | null
  travaComercializacao: boolean | null
  boaLeituraMercado: boolean | null
  frustracaoSafraIdx: number | null
  sacasPerdidas: string
  percentualCusteio: string
  captacoes: string
  usaSoftwareGestao: string
  sabeCustoPorUnidade: boolean | null
  clarezaCustos: boolean | null
  baseDecisoes: string
  reuniaoFechamento: boolean | null
}

export interface Scores {
  b1: number; b2: number; b3: number; b4: number
  total: number
  nivel: "BOM" | "MÉDIO" | "ATENÇÃO"
}

export function computeScores(f: FormSnapshot): Scores {
  // ── B1: Operação & Produção (0–25) ──────────────────────────────────────────
  let b1 = 0
  if (f.temEstruturaPropria) b1 += 5
  b1 += f.percentualArrendado === 0 ? 7 : f.percentualArrendado === 15 ? 5 : f.percentualArrendado === 45 ? 2 : 0
  const nOps = f.operacoesTerceirizadas?.length ?? 0
  b1 += f.operacoesTerceirizadas?.includes("nenhuma") ? 8
    : nOps === 1 ? 6 : nOps === 2 ? 4 : nOps >= 3 ? 2 : 0

  // produção média bonus (se informada = participação ativa)
  if (f.producaoMedia) b1 += 5

  b1 = Math.min(25, b1)

  // ── B2: Custos & Comercialização (0–25) ─────────────────────────────────────
  let b2 = 0

  // custo insumos: lower = melhor
  const ci: Record<string, number> = {
    lte26: 9, "27": 7, "28": 6, "29": 5, "30": 4, "31": 3, "32": 2, gte32: 0,
    lte50: 9, "55": 7, "60": 6, "65": 5, "70": 4, "75": 3, "80": 2, gte80: 0,
    lte15: 9, "16_20": 7, "21_25": 5, "26_30": 3, gte31: 0,
    lte1: 9, "1_15": 7, "15_2": 5, gte2: 2,
  }
  b2 += ci[f.custoInsumos] ?? 0

  // confinado: conversão alimentar (substitui custo insumos)
  const ca: Record<string, number> = { lte6: 9, "6_7": 7, "7_8": 5, "8_9": 3, gte9: 0 }
  if (f.conversaoAlimentar) b2 += ca[f.conversaoAlimentar] ?? 0

  // mão de obra
  const hpt: Record<number, number> = { 100: 1, 200: 3, 400: 5, 600: 8 }
  b2 += hpt[f.hectaresPorTrabalhador ?? 0] ?? 0

  if (f.travaComercializacao) b2 += 4
  if (f.boaLeituraMercado) b2 += 4
  b2 = Math.min(25, b2)

  // ── B3: Financeiro (0–25) ───────────────────────────────────────────────────
  let b3 = 0
  b3 += [9, 6, 3, 0][f.frustracaoSafraIdx ?? 0] ?? 0

  const custeioScore: Record<string, number> = {
    nao_utilizo: 8, "25": 7, "26_50": 5, "51_75": 3, "76_100": 0,
  }
  b3 += custeioScore[f.percentualCusteio] ?? 0

  const capScore: Record<string, number> = { nao_precisei: 8, diminuiu: 5, aumentou: 0 }
  b3 += capScore[f.captacoes] ?? 0
  b3 = Math.min(25, b3)

  // ── B4: Gestão (0–25) ───────────────────────────────────────────────────────
  let b4 = 0
  const swScore: Record<string, number> = {
    utilizo_confio: 9, utilizo_sem_seguranca: 5, so_escritorio: 2, nao_utilizo: 0,
  }
  b4 += swScore[f.usaSoftwareGestao] ?? 0
  if (f.sabeCustoPorUnidade) b4 += 5
  if (f.clarezaCustos) b4 += 4
  const baseScore: Record<string, number> = { dados: 5, ambos: 3, experiencia: 1 }
  b4 += baseScore[f.baseDecisoes] ?? 0
  if (f.reuniaoFechamento) b4 += 2
  b4 = Math.min(25, b4)

  const total = b1 + b2 + b3 + b4
  const nivel: Scores["nivel"] = total >= 75 ? "BOM" : total >= 50 ? "MÉDIO" : "ATENÇÃO"

  return { b1, b2, b3, b4, total, nivel }
}

// ── Texto de análise por bloco ───────────────────────────────────────────────

function tier(score: number, max = 25): "forte" | "medio" | "fraco" {
  const pct = score / max
  return pct >= 0.75 ? "forte" : pct >= 0.5 ? "medio" : "fraco"
}

export function analisarB1(f: FormSnapshot, b1: number): { texto: string; recomendacoes: string[] } {
  const t = tier(b1)
  const textos = {
    forte: "Sua base operacional é sólida. A autonomia sobre estrutura e operações reduz custos variáveis e dá controle real sobre a produção — isso é raro e estratégico.",
    medio: "Sua operação tem pontos sólidos, mas a dependência de serviços terceirizados ou área arrendada cria vulnerabilidades de custo que um conselho especializado pode ajudar a endereçar.",
    fraco: "A base operacional apresenta dependência elevada. Estruturar autonomia produtiva é o primeiro passo para recuperar margens e escalar o negócio de forma sustentável.",
  }

  const recsBase = []
  if (!f.temEstruturaPropria) recsBase.push("Avaliar viabilidade de armazenamento próprio para reduzir custo de secagem e frete")
  if ((f.percentualArrendado ?? 0) > 45) recsBase.push("Revisão estratégica dos contratos de arrendamento — renegociar com foco em anos de crise")
  if (f.operacoesTerceirizadas?.length >= 3 && !f.operacoesTerceirizadas.includes("nenhuma"))
    recsBase.push("Mapear quais operações terceirizadas têm potencial de internalização com retorno em até 3 safras")
  if (!f.producaoMedia) recsBase.push("Implantar registro histórico de produtividade por talhão para benchmarking contínuo")

  const recsDefault = [
    "Criar painel de indicadores operacionais revisado mensalmente pelo conselho",
    "Definir metas de produtividade por cultura com base no benchmark regional",
    "Avaliar custo total da terceirização versus internalização por atividade",
  ]

  return {
    texto: textos[t],
    recomendacoes: recsBase.length >= 2 ? recsBase.slice(0, 3) : [...recsBase, ...recsDefault].slice(0, 3),
  }
}

export function analisarB2(f: FormSnapshot, b2: number): { texto: string; recomendacoes: string[] } {
  const t = tier(b2)
  const textos = {
    forte: "Seus custos de insumos e eficiência de mão de obra estão bem posicionados para a atividade. A estratégia de proteção de preço fortalece ainda mais sua margem.",
    medio: "Há oportunidade de otimização nos custos de produção e na estratégia comercial. Pequenos ajustes nessas duas frentes podem impactar significativamente o resultado.",
    fraco: "Os custos de produção e a estratégia comercial precisam de atenção imediata. Sem controle fino dessas alavancas, a margem fica exposta às oscilações do mercado.",
  }

  const recs = []
  if (!f.travaComercializacao) recs.push("Implantar estratégia de trava de comercialização (hedge, CPR ou venda antecipada) para ao menos 30% da produção")
  if (!f.boaLeituraMercado) recs.push("Incluir análise de mercado e timing de comercialização nas reuniões do conselho")
  if ((f.hectaresPorTrabalhador ?? 0) <= 200) recs.push("Rever a estrutura de mão de obra — produtividade por colaborador está abaixo do benchmark")

  const recsDefault = [
    "Implantar custo por unidade produzida com revisão trimestral",
    "Criar política de comercialização com janelas definidas de venda ao longo do ano",
    "Benchmarcar custos de insumos com 3 fornecedores anualmente",
  ]

  return {
    texto: textos[t],
    recomendacoes: recs.length >= 2 ? recs.slice(0, 3) : [...recs, ...recsDefault].slice(0, 3),
  }
}

export function analisarB3(f: FormSnapshot, b3: number): { texto: string; recomendacoes: string[] } {
  const t = tier(b3)
  const textos = {
    forte: "Sua saúde financeira é robusta — baixa dependência de crédito bancário e histórico sem grandes frustrações de safra. Isso garante resiliência e poder de negociação.",
    medio: "A estrutura financeira tem resiliência moderada. Há espaço para reduzir a dependência de crédito e construir reservas que amplifiquem sua capacidade de investimento.",
    fraco: "A estrutura financeira apresenta vulnerabilidades relevantes. Endereçar a dependência de crédito e construir reservas é essencial para proteger o patrimônio em cenários adversos.",
  }

  const recs = []
  if ((f.frustracaoSafraIdx ?? 0) >= 2) recs.push("Estruturar seguro agrícola e reserva de caixa equivalente a pelo menos uma safra de custeio")
  if (f.captacoes === "aumentou") recs.push("Criar plano de desalavancagem financeira com metas anuais para o conselho acompanhar")
  if (f.percentualCusteio === "76_100" || f.percentualCusteio === "51_75")
    recs.push("Renegociar condições de custeio e avaliar fontes alternativas de financiamento (cooperativas, FIAGRO)")

  const recsDefault = [
    "Implantar fluxo de caixa 12 meses como ferramenta de gestão financeira",
    "Criar fundo de reserva de safra — meta: 15% do faturamento anual",
    "Revisar estrutura de custeio bancário e avaliar capital próprio como percentual crescente",
  ]

  return {
    texto: textos[t],
    recomendacoes: recs.length >= 2 ? recs.slice(0, 3) : [...recs, ...recsDefault].slice(0, 3),
  }
}

export function analisarB4(f: FormSnapshot, b4: number): { texto: string; recomendacoes: string[] } {
  const t = tier(b4)
  const textos = {
    forte: "Você toma decisões baseadas em dados e tem visibilidade clara dos custos. Isso é raro no setor e representa uma vantagem competitiva real — o próximo passo é escalar essa cultura.",
    medio: "A maturidade gerencial está em desenvolvimento. Avançar no uso de dados e na periodicidade das análises vai gerar ganhos crescentes de margem e previsibilidade.",
    fraco: "A gestão profissional é o maior gargalo atual. Implantar processos de controle e decisão baseada em dados é o que vai separar um negócio rural de um negócio agrícola estruturado.",
  }

  const recs = []
  if (f.usaSoftwareGestao === "nao_utilizo") recs.push("Implantar software de gestão agrícola com lançamento de todas as despesas por centro de custo")
  if (!f.sabeCustoPorUnidade) recs.push("Calcular custo de produção por unidade (saca, arroba, tonelada) como indicador base de decisão")
  if (!f.clarezaCustos) recs.push("Mapear e categorizar todas as despesas da fazenda — fixas, variáveis e investimentos")
  if (f.baseDecisoes === "experiencia") recs.push("Criar rotina de análise mensal com dados do software de gestão para embasar decisões")
  if (!f.reuniaoFechamento) recs.push("Implantar reunião de fechamento de safra com análise de resultado — comparativo meta × realizado")

  const recsDefault = [
    "Criar dashboard mensal de indicadores-chave com 3 a 5 métricas de acompanhamento",
    "Implantar orçamento anual revisado trimestralmente pelo conselho",
    "Definir KPIs por atividade e revisá-los em reunião de fechamento de safra",
  ]

  return {
    texto: textos[t],
    recomendacoes: recs.length >= 2 ? recs.slice(0, 3) : [...recs, ...recsDefault].slice(0, 3),
  }
}
