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
  sabeCustoPorUnidade: number | null  // escala 0-10; legacy: boolean (decodificado como 0 ou 10)
  clarezaCustos: number | null        // escala 0-10; legacy: boolean (decodificado como 0 ou 10)
  baseDecisoes: string
  reuniaoFechamento: boolean | null
  // B5 — Ecossistema de Assessoria
  profissionais: string[]
  satisfacaoProfissionais: Record<string, number>
  profissionaisAlinhados: boolean | null
  sentimentoAlinhamento: string
}

export interface Scores {
  b1: number; b2: number; b3: number; b4: number; b5: number
  total: number
  nivel: "EXCELENTE" | "BOM" | "MÉDIO" | "ATENÇÃO"
}

export const PROF_LABELS: Record<string, string> = {
  agronomo:           "Consultor Agronômico",
  juridico:           "Assessoria Jurídica",
  contabil:           "Assessoria Contábil",
  gestor_financeiro:  "Gestor Financeiro e Estratégico",
  mercado_fisico:     "Especialista de Mercado Físico",
  mercado_financeiro: "Assessoria de Mercado Financeiro",
  compras:            "Gestores de Compras",
}

// Converte escala 0-10 (ou boolean legado de URLs antigas) para número 0-10
function sc10(v: number | null | undefined): number {
  if (v === null || v === undefined) return 0
  if ((v as unknown) === true)  return 10
  if ((v as unknown) === false) return 0
  return v
}

export function computeScores(f: FormSnapshot): Scores {
  let b1 = 0
  if (f.temEstruturaPropria) b1 += 5
  b1 += f.percentualArrendado === 0 ? 7 : f.percentualArrendado === 15 ? 5 : f.percentualArrendado === 45 ? 2 : 0
  const nOps = f.operacoesTerceirizadas?.length ?? 0
  b1 += f.operacoesTerceirizadas?.includes("nenhuma") ? 8
    : nOps === 1 ? 6 : nOps === 2 ? 4 : nOps >= 3 ? 2 : 0
  if (f.producaoMedia) b1 += 5
  b1 = Math.min(25, b1)

  let b2 = 0
  const ci: Record<string, number> = {
    // Soja (sc soja/ha) — benchmark 26–28
    lte26: 9, "27": 7, "28": 6, "29": 5, "30": 4, "31": 3, "32": 2, gte32: 0,
    // Milho (sc milho/ha) — benchmark 57–62 (~2,2× soja pela relação de troca)
    m_lte55: 9, m_56_62: 7, m_63_68: 5, m_69_74: 3, m_gte75: 0,
    // Algodão (@pluma/ha)
    lte50: 9, "55": 7, "60": 6, "65": 5, "70": 4, "75": 3, "80": 2, gte80: 0,
    // Cana (TCH equiv/ha)
    lte15: 9, "16_20": 7, "21_25": 5, "26_30": 3, gte31: 0,
    // Gado (@/UA/ano)
    lte1: 9, "1_15": 7, "15_2": 5, gte2: 2,
  }
  b2 += ci[f.custoInsumos] ?? 0
  const ca: Record<string, number> = { lte6: 9, "6_7": 7, "7_8": 5, "8_9": 3, gte9: 0 }
  if (f.conversaoAlimentar) b2 += ca[f.conversaoAlimentar] ?? 0
  const hpt: Record<number, number> = { 100: 1, 200: 3, 400: 5, 600: 8 }
  b2 += hpt[f.hectaresPorTrabalhador ?? 0] ?? 0
  if (f.travaComercializacao) b2 += 4
  if (f.boaLeituraMercado) b2 += 4
  b2 = Math.min(25, b2)

  let b3 = 0
  b3 += [9, 6, 3, 0][f.frustracaoSafraIdx ?? 0] ?? 0
  const custeioScore: Record<string, number> = {
    nao_utilizo: 8, "25": 7, "26_50": 5, "51_75": 3, "76_100": 0,
  }
  b3 += custeioScore[f.percentualCusteio] ?? 0
  const capScore: Record<string, number> = { nao_precisei: 8, diminuiu: 5, aumentou: 0 }
  b3 += capScore[f.captacoes] ?? 0
  b3 = Math.min(25, b3)

  let b4 = 0
  const swScore: Record<string, number> = {
    utilizo_confio: 9, utilizo_sem_seguranca: 5, so_escritorio: 2, nao_utilizo: 0,
  }
  b4 += swScore[f.usaSoftwareGestao] ?? 0
  b4 += Math.round(sc10(f.sabeCustoPorUnidade) * 0.5)   // 0-10 → 0-5 pts
  b4 += Math.round(sc10(f.clarezaCustos) * 0.4)         // 0-10 → 0-4 pts
  const baseScore: Record<string, number> = { dados: 5, ambos: 3, experiencia: 1 }
  b4 += baseScore[f.baseDecisoes] ?? 0
  if (f.reuniaoFechamento) b4 += 2
  b4 = Math.min(25, b4)

  // B5 — Ecossistema de Assessoria
  let b5 = 0
  const profs5 = f.profissionais ?? []
  const sat5   = f.satisfacaoProfissionais ?? {}
  const nProfs = profs5.length
  // Cobertura de profissionais (0-12)
  b5 += nProfs === 0 ? 0 : nProfs <= 2 ? 3 : nProfs <= 4 ? 6 : nProfs <= 6 ? 9 : 12
  // Satisfação média (0-8)
  if (nProfs > 0) {
    const sats = profs5.map(p => sat5[p] ?? 5)
    const avg  = sats.reduce((a, v) => a + v, 0) / sats.length
    b5 += Math.round((avg / 10) * 8)
  }
  // Alinhamento entre profissionais (0-3)
  if (f.profissionaisAlinhados) b5 += 3
  // Sentimento sobre alinhamento (0-2)
  if (f.sentimentoAlinhamento === "me_sentiria_mais_seguro")   b5 += 2
  else if (f.sentimentoAlinhamento === "olharia_com_desconfianca") b5 += 1
  b5 = Math.min(25, b5)

  const total = b1 + b2 + b3 + b4
  const nivel: Scores["nivel"] = total >= 90 ? "EXCELENTE" : total >= 70 ? "BOM" : total >= 50 ? "MÉDIO" : "ATENÇÃO"
  return { b1, b2, b3, b4, b5, total, nivel }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function tier(score: number, max = 25): "forte" | "medio" | "fraco" {
  const pct = score / max
  return pct >= 0.75 ? "forte" : pct >= 0.5 ? "medio" : "fraco"
}

function parseProd(f: FormSnapshot): number | null {
  const n = parseFloat(f.producaoMedia)
  return isNaN(n) ? null : n
}

function custoMid(key: string): number {
  const m: Record<string, number> = {
    // Soja (sc soja/ha)
    lte26: 25, "27": 27, "28": 28, "29": 29, "30": 30, "31": 31, "32": 32, gte32: 34,
    // Milho (sc milho/ha — ~2,2× soja pela relação de troca de preço)
    m_lte55: 52, m_56_62: 59, m_63_68: 65, m_69_74: 71, m_gte75: 78,
    // Algodão (@pluma/ha)
    lte50: 48, "55": 55, "60": 60, "65": 65, "70": 70, "75": 75, "80": 80, gte80: 85,
    // Cana (TCH/ha)
    lte15: 13, "16_20": 18, "21_25": 23, "26_30": 28, gte31: 33,
    // Gado pasto (@/UA/ano)
    lte1: 0.8, "1_15": 1.25, "15_2": 1.75, gte2: 2.2,
  }
  return m[key] ?? 0
}

function arrenSc(pct: number | null): number {
  if (!pct || pct === 0) return 0
  if (pct === 15) return 4
  if (pct === 45) return 9
  return 14
}

function countOps(f: FormSnapshot): number {
  return (f.operacoesTerceirizadas?.filter(o => o !== "nenhuma") ?? []).length
}

function fill3(arr: string[], defaults: string[]): string[] {
  const out = [...arr]
  for (const d of defaults) {
    if (out.length >= 3) break
    if (!out.includes(d)) out.push(d)
  }
  return out.slice(0, 3)
}

// ── SOJA — Bloco 1 ───────────────────────────────────────────────────────────

function sojaB1(f: FormSnapshot): { texto: string; recomendacoes: string[] } {
  const prod = parseProd(f) ?? 62
  const arren = f.percentualArrendado ?? 0
  const cuArren = arrenSc(arren)
  const nOps = countOps(f)
  const recs: string[] = []

  if (prod >= 70 && arren === 0) {
    const texto = `A operação combina produtividade acima do benchmark de mercado (${prod} sc/ha, frente a 62 sc/ha de referência para o Centro-Oeste) com terra 100% própria — uma combinação presente em menos de 20% das fazendas de grãos do país. Cada saca adicional produzida acima das 62 sc/ha converte-se diretamente em margem, sem o custo de arrendamento típico de 8–12 sc/ha. Esta posição estrutural é a base para crescimento orgânico sustentável.\n\nCom ${prod} sc/ha e terra própria, a fazenda tem capacidade de suportar expansão por arrendamento em anos favoráveis sem comprometer a rentabilidade do núcleo da operação.`
    recs.push("Implantar análise de resultado por talhão para identificar onde está a produtividade superior e replicar a prática nas demais áreas")
    if (!f.temEstruturaPropria) recs.push("Avaliar retorno de armazenagem própria — com produtividade acima de 70 sc/ha, ganho em frete e secagem pode representar 2–4 sc/ha adicionais de margem")
    recs.push("Avaliar investimentos em tecnologia de terceira safra (irrigação, pivô central) como próximo salto de rentabilidade — base fundiária própria reduz o custo de capital")
    recs.push("Estruturar trava de comercialização cobrindo 30–40% da produção antes do plantio para garantir margem mínima mesmo em anos de preço baixo")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (prod >= 62 && arren === 0) {
    const texto = `Produtividade alinhada ao benchmark de mercado (${prod} sc/ha) sustentada pela principal vantagem estrutural do agronegócio: área 100% própria. Enquanto operações comparáveis destinam de 8 a 12 sc/ha ao arrendamento, esta fazenda converte esse diferencial integralmente em resultado. Com ${prod} sc/ha e sem custo de arrendamento, a margem disponível para reinvestimento é expressivamente superior à média do setor.\n\nEste patamar de produtividade é benchmark — não gera conforto nos anos de margem comprimida, mas é suficiente para cobrir todos os custos com terra própria. O desafio estratégico é evoluir para 68–70 sc/ha, nível que amplia a resiliência da operação.`
    if (!f.temEstruturaPropria) recs.push("Estrutura de armazenagem própria — com 100% de terra própria, o retorno sobre o investimento em armazém é típico de 3 a 5 safras")
    recs.push("Definir meta de produtividade de 68–70 sc/ha para os próximos 3 ciclos — cada saca adicional acima de 62 sc/ha converte-se integralmente em margem com terra própria, tornando o investimento em produtividade especialmente rentável nesta estrutura")
    recs.push("Calcular o resultado financeiro por área ou talhão (receita menos custo direto) para identificar onde a margem por hectare é mais alta — direciona onde concentrar investimento de produtividade")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (prod >= 62 && arren === 15) {
    const margEf = prod - cuArren
    const texto = `Produtividade no benchmark (${prod} sc/ha) com dependência moderada de arrendamento (até 30% da área). O custo estimado de arrendamento de 3–5 sc/ha reduz a margem efetiva para cerca de ${margEf}–${margEf + 1} sc/ha antes dos demais custos operacionais — ainda viável, mas com folga menor do que uma operação em terra própria.\n\nO perfil atual é sustentável desde que o custo de arrendamento permaneça controlado. A exposição é manejável com boa estratégia de comercialização.`
    recs.push("Negociar contratos de arrendamento com pagamento em sacas pós-colheita e indexação ao preço de mercado — reduz risco de preço sobre o custo fixo")
    recs.push("Priorizar aquisição gradual de terra própria como meta estratégica — mesmo 20–30% a mais de área própria muda significativamente a estrutura de resultado")
    recs.push("Manter meta de produtividade de 65–68 sc/ha para compensar o custo de arrendamento com volume")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (prod >= 55 && arren === 45) {
    const margEf = prod - cuArren
    const texto = `A produção de ${prod} sc/ha está na faixa do benchmark, mas o custo de arrendamento (30–60% da área, estimado em 8–10 sc/ha) reduz a margem efetiva para aproximadamente ${margEf}–${margEf + 2} sc/ha antes dos custos operacionais. Em anos de preço fraco, esta equação não cobre os custos de produção.\n\nA combinação de produtividade mediana com alta dependência de arrendamento é o principal fator de risco estrutural no agronegócio de grãos: não há colchão de terra própria para absorver anos ruins, e não há produtividade de elite para compensar o custo de ocupação.`
    recs.push("Renegociar os contratos de arrendamento de maior custo — converter para pagamento variável (25–30% da produção) reduz o risco em anos de preço baixo")
    recs.push("Definir estratégia de aquisição de terra própria — mesmo uma parcela da área adquirida reduz significativamente a exposição estrutural da operação")
    recs.push("Implementar trava de comercialização cobrindo pelo menos o volume equivalente ao custo de arrendamento — protege o resultado do custo fixo mais relevante")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (arren >= 75) {
    const margEf = prod - cuArren
    const texto = `Com mais de 60% da área arrendada (custo estimado de 12–15 sc/ha) e produtividade de ${prod} sc/ha, a margem bruta antes dos demais custos operacionais é de apenas ${margEf < 0 ? 0 : margEf}–${Math.max(0, margEf + 2)} sc/ha. Produtividade no benchmark, nestas condições, não garante rentabilidade positiva em anos de margem normal.\n\nO modelo de negócio com alto arrendamento é viável apenas em cenários de preço excepcionalmente alto ou com redução radical de outros custos. Em anos normais, a margem comprimida deixa a operação vulnerável a qualquer evento adverso.`
    recs.push("Revisão estratégica urgente da estrutura de área: identificar quais arrendamentos custam acima de 10 sc/ha e avaliar encerramento ou renegociação para contratos variáveis")
    recs.push("Calcular o preço mínimo de soja necessário para cobrir todos os custos incluindo arrendamento — usar esse número como piso de trava de comercialização obrigatória")
    recs.push("Avaliar redução do total de área arrendada com foco nas áreas de maior produtividade e menor custo de arrendamento")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (prod < 55 && arren === 0) {
    const texto = `A produtividade de ${prod} sc/ha está significativamente abaixo do benchmark de mercado (62 sc/ha). A terra 100% própria é o único elemento estrutural que mantém a operação de pé — mas não compensa indefinidamente uma produtividade abaixo de 55 sc/ha. Em ${prod} sc/ha, mesmo com custos controlados, a margem tende a ser insuficiente para cobrir depreciação e remuneração do capital.\n\nO problema não é de gestão financeira — é de competência agronômica. A terra própria dá tempo para corrigir, mas não elimina a urgência.`
    recs.push("Calcular o custo de produção real desta safra com apuração completa de receita e despesas — o resultado financeiro líquido por hectare define a extensão do problema e a capacidade de investimento para recuperação")
    recs.push("Reduzir temporariamente a área plantada para concentrar o capital disponível nas áreas de melhor histórico e recuperar produtividade para 60+ sc/ha com menor risco")
    recs.push("Comparar resultados de produtividade com fazendas da mesma microrregião — identificar o gap técnico e criar plano de recuperação com metas anuais mensuráveis")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (prod < 55 && arren >= 45) {
    const texto = `Situação crítica: produtividade de ${prod} sc/ha combinada com alta dependência de arrendamento resulta em margem operacional estruturalmente negativa. O custo de arrendamento (8–15 sc/ha) supera ou se aproxima da margem disponível sobre os custos de produção. Esta operação está consumindo capital — seja de reserva, seja de custeio bancário — para se manter funcionando.\n\nA ação mais urgente é uma revisão radical do modelo de negócio: reduzir área arrendada, recuperar produtividade agronômica e ajustar o volume de operação à capacidade real de resultado.`
    recs.push("Encerrar ou renegociar os contratos de arrendamento mais onerosos imediatamente — reduzir área total até o nível viável com a produtividade atual")
    recs.push("Levantar o custo de produção detalhado das últimas 2 safras e comparar com fazendas de referência na mesma microrregião — identificar em qual linha de custo está o maior desvio e onde há margem de recuperação")
    recs.push("Levantar o resultado real das últimas 3 safras com custo completo incluindo arrendamento — sem esse número, não é possível tomar decisão estrutural correta")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // Generic fallback
  const t = tier(f.temEstruturaPropria ? 18 : 10)
  const textos = {
    forte: "Sua base operacional é sólida. A autonomia sobre estrutura e operações reduz custos variáveis e dá controle real sobre a produção.",
    medio: "Sua operação tem pontos sólidos, mas a dependência de serviços terceirizados ou área arrendada cria vulnerabilidades de custo.",
    fraco: "A base operacional apresenta dependência elevada. Estruturar autonomia produtiva é o primeiro passo para recuperar margens.",
  }
  return {
    texto: textos[t],
    recomendacoes: [
      "Criar painel de indicadores operacionais revisado mensalmente pelo conselho",
      "Definir metas de produtividade com base no benchmark regional",
      "Avaliar custo total da terceirização versus internalização por atividade",
    ],
  }
}

// ── SOJA — Bloco 2 ───────────────────────────────────────────────────────────

function sojaB2(f: FormSnapshot): { texto: string; recomendacoes: string[] } {
  const ci = custoMid(f.custoInsumos)
  const prod = parseProd(f) ?? 62
  const trava = f.travaComercializacao
  const mercado = f.boaLeituraMercado
  const hpt = f.hectaresPorTrabalhador ?? 200
  const recs: string[] = []

  const pctCusto = prod > 0 ? (ci / prod * 100).toFixed(0) : "?"

  if (ci <= 26 && trava && mercado) {
    const texto = `Controle de custos de insumos no piso histórico do setor (${ci} sc/ha — equivalente a ${pctCusto}% da receita bruta a ${prod} sc/ha), combinado com estratégia de trava de comercialização e leitura qualificada de mercado. Esta tríade — custo baixo, venda protegida e timing comercial — é o que separa as operações de resultado consistente das que dependem do acaso do preço.\n\nCom custo de insumos abaixo de 26 sc/ha, cada saca a menos comprada em insumos representa margem líquida adicional. O foco estratégico é manter esta eficiência e não abrir mão do controle de compra na pressão de aumentar produtividade a qualquer custo.`
    recs.push("Mapear janelas de compra antecipada de insumos para o próximo ciclo — com custo já no piso, o objetivo é manter e não deteriorar")
    recs.push("Formalizar a política de comercialização: percentual mínimo travado antes do plantio, janelas de venda ao longo do ano e metas de preço médio")
    if (hpt <= 200) recs.push("Rever eficiência de mão de obra — produtividade por colaborador está abaixo de 300 ha/funcionário; avaliar reorganização ou redução de equipe")
    else recs.push("Manter benchmarking anual de insumos com 3 fornecedores distintos para garantir que o custo se mantenha no piso de mercado")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (ci <= 28 && trava) {
    const texto = `O custo de insumos de ${ci} sc/ha representa ${pctCusto}% da receita bruta, alinhado ao benchmark do setor para operações bem geridas (26–28 sc/ha). A trava de comercialização adiciona a camada de proteção comercial necessária para que o bom controle de custos converta-se em resultado garantido.\n\nEm operações com este perfil de custo e proteção comercial, o risco de resultado negativo concentra-se apenas em cenários extremos (frustração severa de safra ou colapso de preço). A gestão já atua nos dois principais vetores de resultado.`
    if (ci >= 28) recs.push("Avaliar compra antecipada de insumos nos meses de menor demanda (jan–mar) para reduzir custo de 28 para 26–27 sc/ha nos próximos ciclos")
    if (!mercado) recs.push("Incluir análise de mercado e janelas de comercialização nas reuniões do conselho — boa trava combinada com timing certo amplia o preço médio de venda")
    recs.push("Benchmarcar custos de insumos com 3 fornecedores anualmente — especialmente fertilizantes, onde o ganho de compra antecipada pode ser de 8–12%")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (ci >= 30 && !trava) {
    const margemEstimada = prod - ci - 14
    const texto = `Dupla exposição de resultado: custo de insumos acima do benchmark (${ci} sc/ha vs 26–28 de referência) sem proteção de comercialização. Com custo de insumos de ${ci} sc/ha mais custos operacionais de referência (~14 sc/ha), a margem bruta disponível é de aproximadamente ${margemEstimada > 0 ? margemEstimada : 0}–${Math.max(0, margemEstimada + 3)} sc/ha — altamente dependente do preço de venda.\n\nSem trava, a margem reduzida fica completamente exposta à oscilação de preço da soja. Se o preço cair 15–20% após a colheita (o que é comum), o resultado pode ser negativo. Esta combinação é a mais frequente em operações que apresentam lucro no papel mas caixa apertado.`
    recs.push("Implementar trava de comercialização para ao menos 30–40% da produção antes do plantio — proteger a margem mínima antes de assumir risco de preço")
    recs.push("Mapear o custo de insumos por categoria (fertilizante, defensivo, semente) e identificar onde está o desvio em relação ao benchmark de 26–28 sc/ha")
    recs.push("Negociar antecipação de compra de insumos para o primeiro trimestre do ano — janela típica de 8–12% de desconto nos principais itens")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (ci >= 32) {
    const texto = `Custo de insumos em patamar crítico: ${ci} sc/ha representa ${pctCusto}% da receita bruta — acima do threshold de viabilidade para operações de soja a este nível de produtividade. Acima de 32 sc/ha de insumos, a operação entra na zona onde qualquer queda de preço ou frustração de safra resulta em prejuízo líquido, independentemente de outros controles.\n\nA revisão do protocolo de insumos é urgente. Não se trata de cortar investimento agronômico, mas de reposicionar o custo: revisar doses, fontes de fertilizante e calendário de aplicação com suporte técnico.`
    recs.push("Mapear o custo de insumos por categoria (fertilizante, semente, defensivo) e identificar qual linha representa o maior desvio em relação ao benchmark de 26–28 sc/ha — é o ponto de partida para priorizar a renegociação")
    recs.push("Solicitar cotação de insumos com 3 fornecedores distintos para o próximo ciclo — benchmarking de compra é a forma mais rápida de identificar se o desvio está no preço pago ou no volume consumido")
    recs.push("Negociar barter com trading para insumos do próximo ciclo — trava o custo em reais/soja sem exposição cambial e sem saída de caixa antecipada")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // Default
  if (!trava) recs.push("Implantar estratégia de trava de comercialização (hedge, CPR ou venda antecipada) para ao menos 30% da produção")
  if (!mercado) recs.push("Incluir análise de mercado e timing de comercialização nas reuniões do conselho")
  if (hpt <= 200) recs.push("Rever estrutura de mão de obra — produtividade por colaborador está abaixo do benchmark de 300 ha/funcionário")
  return {
    texto: `O custo de insumos de ${ci} sc/ha posiciona a operação ${ci <= 28 ? "no benchmark" : "acima do benchmark"} do setor. ${trava ? "A trava de comercialização protege a margem." : "A ausência de trava de comercialização é o principal fator de risco de resultado."}`,
    recomendacoes: fill3(recs, [
      "Implantar custo por unidade produzida com revisão trimestral",
      "Criar política de comercialização com janelas definidas de venda ao longo do ano",
      "Benchmarcar custos de insumos com 3 fornecedores anualmente",
    ]),
  }
}

// ── MILHO — Bloco 1 ──────────────────────────────────────────────────────────

function milhoB1(f: FormSnapshot): { texto: string; recomendacoes: string[] } {
  const prod = parseProd(f) ?? 120
  const arren = f.percentualArrendado ?? 0
  const cuArren = arrenSc(arren) * 2.2  // em sc milho equivalente
  const recs: string[] = []

  // Milho safrinha: benchmark 120 sc/ha, ótimo 140+
  if (prod >= 140 && arren === 0) {
    const texto = `Produtividade de milho safrinha de ${prod} sc/ha está expressivamente acima do benchmark de mercado (120 sc/ha para o Centro-Oeste). Com terra 100% própria, o diferencial de custo de arrendamento (equivalente a 9–16 sc de milho/ha) é integralmente capturado como margem. Esta combinação — alta produtividade e sem custo de terra — posiciona a operação entre os 10% mais rentáveis do milho safrinha brasileiro.\n\nO milho safrinha como segunda safra sobre a soja é um dos melhores sistemas de geração de renda por hectare quando a produtividade supera 130 sc/ha. Com ${prod} sc/ha, o custo fixo da infraestrutura já está diluído na soja — o milho gera caixa praticamente limpo.`
    recs.push("Calcular o resultado financeiro do milho safrinha separado da soja — receita menos custo direto da segunda safra — para evidenciar quanto o milho está contribuindo para o resultado total da propriedade")
    recs.push("Avaliar estrutura de armazenagem para milho: com ${prod} sc/ha, o ganho de venda fora do pico de colheita pode ser de R$5–10/sc adicional")
    recs.push("Implantar trava de comercialização para 30% do milho antes do plantio da soja (que define o calendário da safrinha) — garante margem mínima independente do preço")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (prod >= 120 && prod < 140 && arren === 0) {
    const texto = `Produtividade de ${prod} sc/ha no benchmark de mercado para milho safrinha, com a vantagem estrutural de 100% de terra própria. O milho safrinha tem margem bruta naturalmente mais estreita que a soja (23–27% vs 30–34%) mas, como segunda safra sobre infraestrutura já amortizada, gera caixa com custo fixo baixo.\n\nCom ${prod} sc/ha e sem arrendamento, o milho safrinha é uma fonte complementar de resultado expressiva. O desafio é manter este patamar com as crescentes restrições de janela de plantio no Centro-Oeste.`
    recs.push("Calcular o resultado financeiro do milho safrinha das últimas 3 safras — produtividade, receita e custo direto — para avaliar tendência de melhora ou deterioração da margem da segunda safra")
    recs.push("Comparar o custo de insumos do milho safrinha com o benchmark do setor: qualquer desvio acima de 62 sc/ha de insumos compromete a margem estreita da segunda safra")
    recs.push("Avaliar o custo de oportunidade de não fazer a safrinha — o capital e a infraestrutura empregados geram mais retorno no milho ou em outra destinação?")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (prod < 100) {
    const texto = `Produtividade de milho safrinha de ${prod} sc/ha está abaixo do threshold de viabilidade econômica para a maioria das regiões do Centro-Oeste (90–100 sc/ha mínimo). Neste patamar, o milho safrinha deixa de ser uma alavanca de resultado e passa a ser uma fonte de custo adicional sobre a operação de soja.\n\nO impacto financeiro é direto: com custos de segunda safra de 55–65 sc/ha e produtividade abaixo de 100 sc/ha, a margem bruta é de apenas 35–45 sc/ha antes dos custos operacionais — menos de R$1.700/ha ao preço atual, insuficiente para remunerar o capital mobilizado.`
    recs.push("Calcular o resultado financeiro líquido do milho safrinha com a produtividade atual — se a atividade está gerando margem negativa, é necessário revisar o modelo de negócio da segunda safra antes de comprometer mais capital")
    recs.push("Avaliar se o investimento adicional para elevar a produtividade da safrinha tem retorno financeiro positivo frente à margem atual — calcular o payback antes de qualquer decisão de expansão")
    recs.push("Comparar o resultado do milho safrinha com a alternativa de arrendamento da área após a soja — em algumas situações, alugar a área para terceiros produz resultado superior com risco zero")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // Generic milho
  return {
    texto: `Produtividade de milho safrinha de ${prod} sc/ha ${prod >= 120 ? "no benchmark" : "abaixo do benchmark"} de mercado (referência: 120 sc/ha). ${arren === 0 ? "Terra própria garante a viabilidade da operação mesmo com margem de safrinha mais estreita." : "O custo de arrendamento comprime ainda mais a margem já estreita do milho safrinha."}`,
    recomendacoes: fill3(recs, [
      "Calcular o resultado financeiro do milho safrinha separado da soja para evidenciar a contribuição real da segunda safra ao resultado total",
      "Comparar o custo de insumos da safrinha com o benchmark do setor — desvio acima de 62 sc/ha compromete a margem estreita da segunda safra",
      "Registrar produtividade e margem por área para identificar onde o milho safrinha gera maior retorno financeiro",
    ]),
  }
}

// ── MILHO — Bloco 2 ──────────────────────────────────────────────────────────

function milhoB2(f: FormSnapshot): { texto: string; recomendacoes: string[] } {
  const ci = custoMid(f.custoInsumos)  // sc milho/ha
  const prod = parseProd(f) ?? 120
  const trava = f.travaComercializacao
  const recs: string[] = []

  // Benchmark milho: ~57–62 sc milho/ha (mesmo R$/ha que soja 26–28 sc, mas milho vale ~2,2× menos)
  // Equivalência: soja ≤26 ↔ milho ≤55 | soja 30 ↔ milho 66 | soja ≥32 ↔ milho ≥70
  const pctCusto = prod > 0 ? (ci / prod * 100).toFixed(0) : "?"

  if (ci <= 55) {
    const texto = `Custo de insumos de ${ci} sc milho/ha é excelente para o benchmark da cultura — representa ${pctCusto}% da receita bruta a ${prod} sc/ha. Em relação à soja, equivale a menos de 26 sc soja/ha pela relação de troca de preço, o que posiciona esta operação no piso histórico de custo de insumos do Centro-Oeste.\n\nCom ${ci} sc/ha de insumos e ${prod} sc/ha de produção, a margem bruta antes dos custos operacionais é de ${prod - ci} sc/ha (${((prod - ci) / prod * 100).toFixed(0)}% da receita) — base sólida para o sistema integrado soja-milho.`
    recs.push(trava ? "Manter política de trava de comercialização: garantir preço mínimo antes do plantio protege a margem e permite comprometer insumos da próxima safra com segurança" : "Implantar trava de comercialização do milho: com custo de insumos eficiente, a trava garante que a margem operacional seja capturada independentemente do preço na colheita")
    recs.push("Benchmarcar o custo de insumos com operações de milho safrinha da mesma microrregião — identificar se há ganho de preço de compra disponível via negociação com cooperativa ou distribuidor direto")
    recs.push("Monitorar a relação milho/soja (sc milho = quantas sc soja) como indicador de quando travar a comercialização — relação acima de 2,3 é favorável para venda de milho")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (ci >= 66) {
    const desvioSc = ci - 62
    const desvioReais = (desvioSc * 50).toFixed(0)
    const texto = `Custo de insumos de ${ci} sc milho/ha representa ${pctCusto}% da receita bruta — acima do benchmark de referência para milho no Centro-Oeste (57–62 sc/ha). Com milho valendo ~R$50/sc, cada saca acima do benchmark representa R$50/ha de custo adicional: o desvio de ${desvioSc} sc/ha equivale a R$${desvioReais}/ha por safra consumido sem necessidade.\n\nNa margem estreita da segunda safra — onde a margem bruta típica é de apenas 20–30 sc/ha — um desvio de custo de ${desvioSc} sc/ha representa ${((desvioSc / 25) * 100).toFixed(0)}% da margem disponível sendo consumida por custo de insumos acima do benchmark.`
    recs.push("Solicitar cotação de insumos com 3 fornecedores diferentes (cooperativa, distribuidor regional e direto com fabricante) para identificar onde está o desvio de preço de compra")
    recs.push("Mapear o custo de insumos do milho por categoria (fertilizante, semente, defensivo) e identificar qual linha concentra o maior desvio em relação ao benchmark de 57–62 sc/ha")
    recs.push("Negociar barter milho/insumos com cooperativa ou trading — trava o custo em sacas de milho e elimina o risco cambial sobre os fertilizantes importados")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  return {
    texto: `Custo de insumos de ${ci} sc milho/ha (${pctCusto}% da receita bruta). ${ci <= 62 ? "Alinhado ao benchmark para milho no Centro-Oeste (57–62 sc/ha)." : "Acima do benchmark — há espaço para otimização via revisão do protocolo de adubação."} ${trava ? "Trava de comercialização protege a margem." : "Implementar trava de comercialização é o próximo passo para proteger a margem do milho."}`,
    recomendacoes: fill3(recs, [
      "Calcular o custo de insumos por saca de milho produzida e comparar com o benchmark do setor para identificar o desvio de eficiência",
      "Monitorar a relação milho/soja ao longo do ano para identificar a janela ideal de comercialização",
      "Implantar custo por saca de milho separado do sistema soja para monitorar rentabilidade da segunda safra",
    ]),
  }
}

// ── ALGODÃO — Bloco 1 ────────────────────────────────────────────────────────

function algodaoB1(f: FormSnapshot): { texto: string; recomendacoes: string[] } {
  const prodCaroco = parseProd(f) ?? 280
  const prodPluma = prodCaroco * 0.37  // @pluma/ha
  const arren = f.percentualArrendado ?? 0
  const recs: string[] = []

  // IMEA benchmarks: break-even 114 @pluma = 308 @caroço; bom 118 @pluma = 319 @caroço; ótimo 130+ @pl = 351+
  const abaixoBreakeven = prodPluma < 114
  const noBreakeven = prodPluma >= 114 && prodPluma < 118
  const noBenchmark = prodPluma >= 118 && prodPluma < 128
  const acimaBenchmark = prodPluma >= 128

  if (acimaBenchmark && arren === 0) {
    const texto = `Produtividade de ${prodCaroco} @/ha de algodão em caroço (equivalente a ~${prodPluma.toFixed(0)} arrobas de pluma) está expressivamente acima do benchmark IMEA para Mato Grosso (118 @pluma/ha). Com terra 100% própria, a operação elimina um dos maiores custos do algodoeiro mato-grossense — o arrendamento, que pode representar 10–15 @pluma/ha. Esta combinação de alta produtividade e custo fundiário zero é a estrutura de resultado mais sólida possível na cotonicultura brasileira.\n\nO algodão exige altíssimo investimento por hectare (R$13.000–15.000/ha de COE). Com ${prodCaroco} @caroço/ha, a operação está cobrindo todos os custos com folga e gerando EBITDA positivo — o que é raro dado o alto patamar de break-even da cultura.`
    recs.push("Implantar análise de resultado por talhão e por variedade — na cotonicultura, diferenças de 15–20 @caroço/ha entre talhões são comuns e identificam oportunidades de ajuste de manejo")
    recs.push("Avaliar estratégia de hedge na B3 ou HedgePoint para ao menos 30% da produção — o câmbio é o principal vetor de risco de preço do algodão e pode ser protegido com custo acessível")
    recs.push("Monitorar qualidade de fibra (UHML, resistência, micronaire) por área — qualidade de fibra acima da média pode gerar prêmio de 5–10% sobre o preço base")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (noBenchmark) {
    const texto = `Produtividade de ${prodCaroco} @/ha de algodão em caroço (~${prodPluma.toFixed(0)} @pluma/ha) está no benchmark IMEA (118 @pluma/ha), acima do ponto de equilíbrio calculado para a safra 2024/25 (114 @pluma/ha). Esta posição é viável, mas com margem estreita: a cotonicultura exige que o custo operacional efetivo (COE) de R$13.000–15.000/ha seja coberto com sobra mínima de 4–8 @pluma/ha.\n\nCom ${arren === 0 ? "terra própria, a posição é confortável" : `arrendamento representando ${arren <= 15 ? "3–5" : "8–12"} @pluma/ha de custo adicional, a margem é muito estreita`}. O foco de gestão deve ser na manutenção da produtividade no benchmark e no controle rígido do COE.`
    if (arren > 0) recs.push("Renegociar contratos de arrendamento para pagamento variável em arrobas de pluma — em uma cultura de margem estreita, custo fixo de arrendamento é o maior risco estrutural")
    recs.push("Acompanhar o COE mensalmente durante a safra — o algodão tem potencial de estouro de custo significativo (defensivos, colheita) que pode destruir a margem")
    recs.push("Avaliar seguro agrícola para o algodão — com break-even alto (114 @pluma), uma frustração de safra sem seguro pode gerar prejuízo de R$3.000–5.000/ha")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (noBreakeven) {
    const texto = `Produtividade de ${prodCaroco} @/ha de algodão em caroço (~${prodPluma.toFixed(0)} @pluma/ha) está no ponto de equilíbrio estimado pelo IMEA para a safra 2024/25 (114 @pluma/ha). Neste patamar, a operação cobre o Custo Operacional Efetivo, mas sem margem para custos de capital, depreciação e remuneração da terra.\n\nEsta é a posição de maior risco no algodão: no break-even, qualquer variação negativa de preço, produtividade ou câmbio converte o resultado em prejuízo. A gestão de risco (seguro, hedge, controle rigoroso de COE) é mais crítica aqui do que em qualquer outro patamar.`
    recs.push("Contratar seguro agrícola obrigatório para o algodão — na faixa de break-even, o seguro é o que separa uma safra difícil de uma crise financeira")
    recs.push("Implantar meta de produtividade de 125+ @caroço/ha (47+ @pluma) como condição de continuidade da atividade — abaixo desse patamar, o capital poderia ser melhor alocado em outra cultura")
    recs.push("Revisar o modelo de negócio: avaliar se a integração com cultura de soja em sistema de rotação pode reduzir o custo médio por hectare da propriedade")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // Abaixo do break-even
  const deficit = (114 - prodPluma).toFixed(0)
  const texto = `Produtividade de ${prodCaroco} @/ha de algodão em caroço (~${prodPluma.toFixed(0)} @pluma/ha) está ${deficit} arrobas de pluma por hectare abaixo do ponto de equilíbrio calculado pelo IMEA (114 @pluma/ha). Neste patamar, a operação de algodão está gerando prejuízo operacional — o custo de produção não é coberto pela receita independentemente do preço do algodão.\n\nO algodão abaixo do break-even é uma das situações de maior risco do agronegócio brasileiro: o investimento por hectare é o mais alto entre as culturas comerciais (R$13.000–15.000/ha de COE) e o resultado negativo corrói capital rapidamente. A revisão do modelo é urgente.`
  recs.push("Calcular o resultado financeiro líquido das últimas 2 safras de algodão — receita total menos custo completo incluindo capital de giro, custo de capital e depreciação — para dimensionar a extensão do prejuízo e a capacidade de reinvestimento")
  recs.push("Avaliar redução de área de algodão ou substituição parcial por soja — em produtividades abaixo de 300 @caroço/ha, a soja geralmente oferece melhor retorno por hectare")
  recs.push("Levantar o resultado financeiro real das últimas 2–3 safras de algodão incluindo custo de capital — sem esse diagnóstico, não é possível decidir se a continuidade da atividade é viável")
  return { texto, recomendacoes: fill3(recs, []) }
}

// ── ALGODÃO — Bloco 2 ────────────────────────────────────────────────────────

function algodaoB2(f: FormSnapshot): { texto: string; recomendacoes: string[] } {
  const ci = custoMid(f.custoInsumos)  // @pluma/ha
  const prodPluma = (parseProd(f) ?? 280) * 0.37
  const trava = f.travaComercializacao
  const recs: string[] = []

  // Benchmark: 65 @pluma/ha de insumos = ~55% da receita a 118 @pluma
  const pctReceita = prodPluma > 0 ? (ci / prodPluma * 100).toFixed(0) : "?"

  if (ci <= 55 && prodPluma >= 118) {
    const texto = `Custo de insumos de ${ci} @pluma/ha representa ${pctReceita}% da receita bruta — abaixo do benchmark de mercado para o algodão mato-grossense (65 @pluma/ha) e excelente para a margem do cultivo. O algodão é culturalmente associado a custos altíssimos de insumos; manter abaixo de 55 @/ha com produtividade acima de 118 @pluma demonstra gestão de insumos diferenciada.\n\nCom esta relação custo/receita, a margem bruta após insumos é de ~${(prodPluma - ci).toFixed(0)} @pluma/ha (${(100 - Number(pctReceita)).toFixed(0)}% da receita), suficiente para cobrir os demais custos com sobra para reinvestimento.`
    recs.push(trava ? "Manter política de hedge na B3/HedgePoint — com custo de insumos abaixo do benchmark, a proteção de preço garante que a eficiência operacional se converta em caixa" : "Implementar hedge de algodão na B3 ou HedgePoint para 30% da produção — com custo baixo, proteger o preço garante que a eficiência de insumos seja capturada como resultado")
    recs.push("Documentar o custo de insumos por categoria e por safra — criar histórico de benchmark próprio que sirva como referência de compra e planejamento financeiro")
    recs.push("Monitorar o prêmio de qualidade recebido por lote comercializado — operações com fibra premium recebem 5–10% acima do preço base, o que pode representar R$500–1.500/ha adicional de receita")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (ci >= 70) {
    const desvio = (ci - 65).toFixed(0)
    const texto = `Custo de insumos de ${ci} @pluma/ha representa ${pctReceita}% da receita bruta — acima do benchmark (65 @pluma/ha) e próximo do patamar onde a margem operacional é destruída. O algodão exige o maior investimento por hectare entre as culturas comerciais brasileiras (R$13.000–15.000/ha de COE); com custo de insumos de ${ci} @/ha, o desvio de ${desvio} @/ha equivale a R$${(Number(desvio) * 300).toFixed(0)}/ha de margem perdida anualmente — capital que poderia remunerar dívida, reinvestimento ou distribuição de resultado.\n\nO impacto é ampliado pela escala: cada real por hectare economizado no insumo de algodão se multiplica por toda a área plantada, tornando a otimização de compra o alavancador de resultado mais direto da operação.`
    recs.push("Mapear o custo de insumos por categoria (semente, fertilizante, defensivo, adjuvante) e comparar com fazendas de referência na microrregião — identificar em qual linha está o maior desvio para priorizar a negociação")
    recs.push("Negociar contrato de fornecimento centralizado com cooperativa ou distribuidor direto — na escala do algodão, compras centralizadas por safra geram desconto de 8–15% sobre os principais itens")
    recs.push("Avaliar arranjo de barter com trading para insumos da próxima safra — trava o custo em arrobas de algodão e elimina o risco cambial sobre os fertilizantes importados")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  return {
    texto: `Custo de insumos de ${ci} @pluma/ha representa ${pctReceita}% da receita bruta. ${ci <= 65 ? "Alinhado ao benchmark para o algodão mato-grossense." : "Acima do benchmark — revisão do protocolo de insumos é recomendada."} ${trava ? "Hedge de preço protege a margem." : "Implementar hedge de preço é prioritário dado o alto investimento por hectare da cotonicultura."}`,
    recomendacoes: fill3(recs, [
      "Implantar trava de preço (hedge B3/HedgePoint) para ao menos 30% da produção esperada",
      "Mapear custo de insumos por categoria e comparar com benchmark da microrregião — identificar em qual linha está o maior desvio para priorizar negociação",
      "Acompanhar COE mensal durante a safra para identificar desvios antes que se tornem críticos",
    ]),
  }
}

// ── GADO — Bloco 1 ───────────────────────────────────────────────────────────

function gadoB1(f: FormSnapshot): { texto: string; recomendacoes: string[] } {
  const s = f.sistemaGado
  const arren = f.percentualArrendado ?? 0
  const recs: string[] = []

  if (s === "confinado") {
    const gpd = parseFloat(f.gpdMedio) || 1.4
    const dias = f.diasConfinamento
    const diasMid: Record<string, number> = { lte90: 75, "90_120": 105, "120_150": 135, gte150: 165 }
    const diasNum = diasMid[dias] ?? 120
    const ganhoTotal = (gpd * diasNum / 15).toFixed(1)  // arrobas ganhas (15kg = 1 arroba)

    if (gpd >= 1.7 && (dias === "90_120" || dias === "lte90")) {
      const texto = `GPD de ${gpd} kg/dia com período de confinamento de ${dias === "lte90" ? "menos de 90" : "90 a 120"} dias é a combinação de elite do confinamento brasileiro: alto desempenho técnico com período curto, maximizando o giro de lote e o retorno sobre a infraestrutura. Ganho total estimado de ~${ganhoTotal} arrobas por animal confinado.\n\nConfinamentos com GPD acima de 1,6 kg/dia e ciclo abaixo de 120 dias têm custo fixo diluído em mais lotes por ano e maior flexibilidade para entrar e sair do mercado de boi gordo. Esta operação está no quartil de eficiência técnica dos confinadores do Centro-Oeste.`
      recs.push("Registrar GPD por lote e por genética para identificar os cruzamentos de melhor conversão — ganhos de 0,1–0,2 kg/dia por lote se acumulam em resultado expressivo no volume total")
      recs.push("Avaliar a capacidade de aumentar o número de lotes por ano — com GPD de 1,7+ e ciclo curto, a infraestrutura provavelmente ainda tem capacidade ociosa")
      recs.push("Monitorar o mercado de boi magro e boi gordo continuamente — a janela de entrada e saída do confinamento com GPD alto é o principal alavancador de resultado adicional")
      return { texto, recomendacoes: fill3(recs, []) }
    }

    if (gpd < 1.2) {
      const custoArroba = gpd > 0 ? (13 / (gpd / 15)).toFixed(0) : "?"
      const texto = `GPD de ${gpd} kg/dia está abaixo do threshold de viabilidade econômica do confinamento (1,2–1,3 kg/dia mínimo). Neste patamar, o custo por arroba produzida no confinamento é de aproximadamente R$${custoArroba}/@ — acima do preço de mercado do boi gordo. A operação está destruindo capital: cada animal confinado com GPD abaixo de 1,2 sai com resultado financeiro negativo.\n\nO impacto financeiro é direto: com custo de dieta de R$13/dia e GPD de ${gpd} kg/dia, a produção de arroba custa R$${custoArroba}/@, enquanto o boi gordo é negociado a R$280–300/@. A margem é negativa antes mesmo de computar a compra do boi magro.`
      recs.push("Calcular o resultado financeiro por lote (receita de boi gordo menos compra de boi magro e custo de dieta) — o número define se a atividade está gerando margem positiva e qual o tamanho do prejuízo atual")
      recs.push("Comparar o custo de dieta por @ produzida com benchmarks de confinamentos da mesma escala — o desvio identifica se o problema está no preço de compra dos ingredientes, no nível de perda ou no volume ofertado por animal")
      recs.push("Avaliar a categoria e o peso de entrada dos animais confinados — boi de baixo peso de entrada com ciclo longo tem custo por arroba estruturalmente mais alto; otimizar a compra do magro é a alavanca de resultado mais rápida")
      return { texto, recomendacoes: fill3(recs, []) }
    }

    if (dias === "gte150") {
      const texto = `Período de confinamento acima de 150 dias com GPD de ${gpd} kg/dia. Confinamentos longos têm custo acumulado muito elevado e risco crescente de rendimento de carcaça excessivo (que reduz a eficiência de conversão). Acima de 150 dias, o custo marginal por arroba adicional aumenta significativamente enquanto o GPD tende a cair.\n\nA análise econômica de um confinamento acima de 150 dias geralmente demonstra que os últimos 30–40 dias produzem arroba a custo de R$280–320/@, enquanto os primeiros 90 dias produzem a R$180–220/@. Revisar o ciclo é uma alavanca de resultado imediata.`
      recs.push("Calcular o custo marginal por arroba nos últimos 30 dias do confinamento — a maioria dos confinamentos longos demonstra que encerrar 20–30 dias antes gera o mesmo resultado financeiro com menos capital imobilizado")
      recs.push("Revisar o protocolo de abate para identificar o ponto de gordura ideal — muitas vezes o frigorífico aceita animais com 6mm de cobertura de gordura, o que pode ser atingido 20–30 dias antes")
      recs.push("Avaliar aumento do GPD via ajuste de dieta para reduzir o ciclo mantendo o acabamento — menos dias com mesmo resultado de carcaça aumenta o giro e a rentabilidade da infraestrutura")
      return { texto, recomendacoes: fill3(recs, []) }
    }

    // Default confinado
    return {
      texto: `GPD de ${gpd} kg/dia com ciclo de confinamento de ${dias === "90_120" ? "90–120" : dias === "120_150" ? "120–150" : "menos de 90"} dias. ${gpd >= 1.5 ? "Desempenho técnico adequado para o sistema." : "Há espaço para melhoria de GPD com revisão de dieta e sanidade."}`,
      recomendacoes: fill3(recs, [
        "Registrar GPD por lote para acompanhamento da curva de crescimento e identificação de desvios",
        "Calcular o custo por arroba produzida no confinamento como indicador central de rentabilidade do lote",
        "Monitorar custo por arroba produzida semanalmente — indicador central de rentabilidade do confinamento",
      ]),
    }
  }

  // Pasto e semi
  const lotacao = f.taxaLotacao
  const desfrute = f.taxaDesfrute
  const degradada = f.pastageDegradada
  const meses = f.mesesSemiConf

  // Map to numeric levels
  const lotNum: Record<string, number> = { lte08: 0.6, "08_12": 1.0, "12_20": 1.6, gte20: 2.2 }
  const dsfNum: Record<string, number> = { lte40: 35, "40_55": 47, "55_70": 62, gte70: 75 }
  const degNum: Record<string, number> = { lte20: 10, "20_40": 30, "40_60": 50, gte60: 70 }

  const lot = lotNum[lotacao] ?? 1.0
  const dsf = dsfNum[desfrute] ?? 47
  const deg = degNum[degradada] ?? 30

  if (lot >= 1.6 && dsf >= 62 && deg <= 20) {
    const texto = `Operação de pecuária extensiva${s === "semi" ? "/semi-confinada" : ""} de referência: alta lotação (${lot} UA/ha), desfrute acima de 60% e pastagem em boa condição (menos de 20% degradada). Esta combinação é atingida por menos de 15% das fazendas de pecuária de corte do Centro-Oeste e indica gestão ativa de pastagem — rotação, adubação e controle de lotação.\n\nCom desfrute acima de 60%, a fazenda gera mais arrobas por hectare que a média regional. Este resultado não vem da lotação isolada — vem da condição da pastagem, que por sua vez é resultado de anos de investimento em reforma e manejo.`
    recs.push("Registrar a produtividade por piquete ou paddock para identificar as áreas de maior resposta à intensificação e direcionar o próximo ciclo de reforma")
    recs.push(s === "semi" ? "Otimizar o período de semi-confinamento para maximizar o acabamento de carcaça sem comprometer a lotação das pastagens — testar ciclos de 90–120 dias para aumentar o desfrute para 70%+" : "Avaliar implantação de semi-confinamento nos meses de seca para elevar o desfrute para 70%+ sem aumentar a área")
    recs.push("Acompanhar o custo de produção por arroba como KPI central — com produtividade alta, o objetivo é reduzir o COE abaixo de R$160/@ (ciclo completo)")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (deg >= 50) {
    const texto = `O principal gargalo desta operação é a degradação de pastagem: ${deg}% da área com pastagem comprometida. Com pastos degradados, a lotação real é limitada pela capacidade de suporte baixa — não pela gestão. Mesmo com melhora na gestão comercial ou financeira, o resultado por hectare permanece baixo enquanto a base forrageira não for recuperada.\n\nPastagem degradada em 40–60% da área representa uma perda de capacidade de suporte de 40–60 UA, o equivalente a uma operação inteira não realizada por falta de manutenção do ativo mais básico da pecuária extensiva.`
    recs.push("Elaborar plano de reforma de pastagem com cronograma e orçamento — priorizar as áreas de maior retorno financeiro por hectare e calcular o payback de cada reforma antes de comprometer capital")
    recs.push("Avaliar financiamento de recuperação de pastagem via programas específicos (ABC Agro, Pronamp) — custo de crédito para reforma de pastagem é substancialmente menor que para custeio")
    recs.push("Intensificar o uso das áreas em boa condição para compensar a capacidade de suporte perdida nas degradadas — cada UA/ha adicional nas áreas boas reduz o impacto financeiro da degradação até que a reforma seja concluída")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (lot <= 0.7 && dsf <= 35) {
    const recHa = (lot * (dsf / 100) * 18 * 290).toFixed(0)
    const texto = `A combinação de baixa lotação (${lot} UA/ha) com desfrute abaixo de 40% indica uma operação muito abaixo do potencial produtivo da área. Neste patamar, a fazenda está utilizando menos de 50% da capacidade produtiva disponível — o patrimônio fundiário está gerando metade ou menos do resultado possível.\n\nO impacto financeiro é mensurável: com ${lot} UA/ha e desfrute de ${dsf}%, a receita estimada é de ~R$${recHa}/ha/ano. Uma operação de referência (1,5 UA/ha e 55% de desfrute) gera ~R$${(1.5 * 0.55 * 18 * 290).toFixed(0)}/ha/ano — a diferença representa o custo de oportunidade anual da operação abaixo do potencial.`
    recs.push("Calcular o resultado financeiro por hectare desta operação — receita de boi gordo menos todos os custos por área — e comparar com o valor de arrendamento de pastagem na microrregião para dimensionar o custo de oportunidade do modelo atual")
    recs.push("Calcular o retorno financeiro de cada UA/ha adicional de lotação: com boi gordo a R$290/@ e 50% de desfrute, cada UA/ha a mais gera ~R$870/ha de receita incremental — use esse número para avaliar o payback de qualquer investimento de infraestrutura")
    recs.push("Avaliar se o capital imobilizado em terra e rebanho está sendo remunerado adequadamente — operação com desfrute abaixo de 40% e lotação abaixo de 0,8 UA/ha raramente remunera o custo de oportunidade da terra")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (s === "semi" && (meses === "4_6" || meses === "gte6") && lot >= 1.2 && dsf >= 55) {
    const texto = `O semi-confinamento bem estruturado com ${meses === "4_6" ? "4–6" : "mais de 6"} meses de intensificação, lotação de ${lot} UA/ha e desfrute acima de 55% demonstra o melhor dos dois mundos: a eficiência de custo do pasto durante parte do ano com a intensificação de acabamento do semi-confinamento. Este sistema, quando bem executado, gera uma das melhores relações arroba/custo da bovinocultura de corte.\n\nO semi-confinamento por 4–6 meses permite acabamento de carcaça superior, acesso a prêmio de frigorífico e desfrute mais alto sem o custo fixo do confinamento pleno.`
    recs.push("Monitorar o custo da dieta de semi-confinamento por arroba produzida — a eficiência da suplementação varia muito por ingrediente e o controle mensal identifica desvios rapidamente")
    recs.push("Negociar com frigorífico o prêmio por acabamento do semi-confinamento — com 4–6 meses, o acabamento de carcaça é superior ao pasto e deve ser precificado")
    recs.push("Avaliar aumento do período de semi-confinamento para 6+ meses nas categorias de maior valor (vaca gorda, novilho precoce) para maximizar o prêmio de qualidade")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // Generic
  return {
    texto: `Operação de ${s === "semi" ? "semi-confinamento" : "pecuária a pasto"} com lotação de ${lot} UA/ha e desfrute de ${dsf}%. ${dsf >= 55 ? "Desfrute acima da média nacional (40–50%)." : "Há potencial de intensificação para aumentar o desfrute."} ${deg <= 30 ? "Condição de pastagem adequada." : "Degradação de pastagem é o principal gargalo a endereçar."}`,
    recomendacoes: fill3(recs, [
      "Calcular o resultado financeiro por hectare (receita de boi gordo menos custo total por área) e comparar com o benchmark regional de pecuária",
      "Avaliar o custo de oportunidade da terra — comparar o resultado atual com o valor de arrendamento da mesma área para dimensionar se a atividade está remunerando o patrimônio",
      "Monitorar custo de produção por arroba mensalmente como indicador central de rentabilidade da operação",
    ]),
  }
}

// ── GADO — Bloco 2 ───────────────────────────────────────────────────────────

function gadoB2(f: FormSnapshot): { texto: string; recomendacoes: string[] } {
  const s = f.sistemaGado
  const trava = f.travaComercializacao
  const mercado = f.boaLeituraMercado
  const recs: string[] = []

  if (s === "confinado") {
    const conv = f.conversaoAlimentar
    const custoDieta = f.custoDietaArroba
    const convNum: Record<string, number> = { lte6: 5.5, "6_7": 6.5, "7_8": 7.5, "8_9": 8.5, gte9: 9.5 }
    const custoNum: Record<string, number> = { lte90: 80, "90_110": 100, "110_130": 120, "130_150": 140, gte150: 160 }
    const cn = convNum[conv] ?? 7
    const cd = custoNum[custoDieta] ?? 120

    if (cn <= 6 && cd <= 100) {
      const texto = `Conversão alimentar de ${cn}:1 com custo de dieta de R$${cd}/@ produzida — combinação de elite do confinamento brasileiro. A conversão abaixo de 6:1 indica excelente eficiência metabólica do lote (genética respondendo ao sistema) e a dieta a R$${cd}/@ está entre as mais competitivas do mercado. Com boi gordo a R$280–310/@, a margem bruta estimada é de R$${(280 - cd - 80).toFixed(0)}–${(310 - cd - 80).toFixed(0)}/@ sobre o custo de dieta e manejo.\n\nEsta eficiência técnico-econômica é o que permite ao confinamento gerar resultado mesmo quando a relação boi gordo/milho é desfavorável.`
      recs.push(trava ? "Manter política de proteção de preço — com margem alta, travar o boi gordo futuro garante previsibilidade para comprometer capital com a próxima entrada" : "Implementar trava de preço do boi gordo antes da entrada no confinamento — com eficiência técnica alta, garantir o preço de saída é o que falta para maximizar a previsibilidade do resultado")
      recs.push("Registrar conversão alimentar por lote e por dieta — com CA de 5.5, identificar qual genética e qual ingrediente produz este resultado permite replicá-lo nos lotes seguintes")
      recs.push("Avaliar aumento de capacidade do confinamento — com margem de R$180–220/@, cada 100 arrobas adicionais por ciclo representam R$18.000–22.000 de resultado incremental")
      return { texto, recomendacoes: fill3(recs, []) }
    }

    if (cn >= 8 || cd >= 140) {
      const margemRisco = (280 - cd - 80).toFixed(0)
      const texto = `${cn >= 8 ? `Conversão alimentar de ${cn}:1 está acima do patamar de viabilidade econômica do confinamento (benchmark: 6.5–7.5:1)` : `Custo de dieta de R$${cd}/@ está em patamar crítico`}${cd >= 140 ? `. Com custo de dieta de R$${cd}/@ e boi gordo a R$280–290/@, a margem bruta sobre dieta é de apenas R$${margemRisco}–${(Number(margemRisco) + 20).toFixed(0)}/@ — insuficiente para cobrir o custo de compra do boi magro e os demais custos` : ""}. O confinamento neste patamar de eficiência está gerando arroba a custo de R$${(cd + 80).toFixed(0)}–${(cd + 100).toFixed(0)}/@ (incluindo manejo e overhead), zona de margem negativa na maioria dos cenários de preço de boi gordo.\n\nA viabilidade financeira do lote está comprometida: com custo total por @ entre R$${(cd + 80).toFixed(0)} e R$${(cd + 100).toFixed(0)}, e boi gordo negociado a R$280–300/@, a operação está destruindo capital a cada ciclo.`
      recs.push("Calcular o resultado financeiro por lote com custo real de dieta, compra do boi magro e overhead — o número por lote define se a atividade está gerando margem positiva ou destruindo capital, e qual o tamanho do desvio")
      recs.push("Comparar o custo de dieta por @ produzida com benchmarks de confinamentos da mesma escala — identificar se o desvio está no preço de compra dos ingredientes, na estrutura de armazenagem ou no nível de perda operacional")
      recs.push("Calcular o resultado por lote com custo real (compra do boi magro + dieta + manejo + overhead) e compará-lo com o preço de boi gordo projetado antes de cada entrada")
      return { texto, recomendacoes: fill3(recs, []) }
    }

    return {
      texto: `Conversão alimentar de ${cn}:1 com custo de dieta de R$${cd}/@ — ${cn <= 7 ? "dentro do benchmark do confinamento" : "acima do benchmark ideal"}. ${trava ? "Trava de comercialização garante previsibilidade de resultado." : "Implementar trava de preço do boi gordo antes da entrada reduz o risco de preço no ciclo."}`,
      recomendacoes: fill3(recs, [
        "Registrar conversão alimentar e custo de dieta por lote para identificar desvios e melhores práticas",
        "Travar o preço de saída do boi gordo antes da entrada do lote no confinamento",
        "Monitorar a relação boi gordo/milho semanalmente como indicador de margem do confinamento",
      ]),
    }
  }

  // Pasto e semi
  const ci = custoMid(f.custoInsumos)  // @/UA/ano
  const gpd = parseFloat(f.gpdMedio) || 0

  if (ci <= 1 && trava && mercado) {
    const texto = `Custo de suplementação e insumos veterinários de ${ci} @/UA/ano — no piso do benchmark para pecuária extensiva bem gerida (referência: 1–1,5 @/UA/ano). Combinado com negociação com múltiplos frigoríficos e boa leitura de mercado, a operação tem controle sobre as duas principais alavancas de resultado da pecuária: o custo de manter o animal e o preço de vendê-lo.\n\nNo ciclo completo da pecuária extensiva (custo COE de R$161/@ em 2024), operar com suplementação controlada e multiple frigoríficos coloca esta fazenda na faixa de maior rentabilidade do sistema.`
    recs.push("Registrar o custo por arroba produzida por categoria (bezerro, novilha, novilho, vaca) para identificar qual é a mais rentável para o sistema e direcionar o rebanho")
    recs.push("Avaliar implantação de pastagem de inverno ou suplementação estratégica para elevar o desfrute sem comprometer a eficiência de custo já alcançada")
    recs.push("Formalizar a política de comercialização: datas de venda por categoria, frigoríficos preferidos e preço mínimo de saída")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (ci >= 2) {
    const desvioUA = (ci - 1.5).toFixed(1)
    const desvioReaisPeca = (Number(desvioUA) * 290).toFixed(0)
    const texto = `Custo de suplementação e insumos veterinários de ${ci} @/UA/ano está acima do benchmark para pecuária extensiva (1–1,5 @/UA/ano). O impacto financeiro é direto: com o desvio de ${desvioUA} @/UA/ano e boi gordo a R$290/@, cada UA do rebanho custa R$${desvioReaisPeca} a mais por ano que o benchmark. Em um rebanho de 500 UA, o desvio acumulado é de R$${(Number(desvioReaisPeca) * 500).toFixed(0)}/ano de margem que escapa pelo custo de manutenção do animal acima do necessário.\n\nO desvio de custo de insumos pecuários raramente é estrutural — quase sempre está concentrado em uma ou duas linhas de despesa que fogem do controle pela falta de benchmarking formal.`
    recs.push("Levantar o custo de insumos pecuários por categoria (suplementação mineral, medicamentos, outros) e comparar com o benchmark por UA para identificar qual linha concentra o maior desvio")
    recs.push("Implantar controle de compra centralizado de insumos veterinários — pecuária extensiva tipicamente ganha 15–25% no custo de suplementação quando a compra sai do varejo e passa para cooperativa ou atacado")
    recs.push("Negociar compra de insumos em escala (cooperativa, associação de produtores) para reduzir o custo unitário de suplementos e medicamentos")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  return {
    texto: `Custo de suplementação de ${ci} @/UA/ano ${ci <= 1.5 ? "dentro do benchmark" : "acima do benchmark"} para pecuária extensiva. ${trava ? "Negociação com múltiplos frigoríficos garante poder de comercialização." : "Ampliar a base de compradores (múltiplos frigoríficos) aumenta o poder de negociação e o preço médio de venda."}`,
    recomendacoes: fill3(recs, [
      "Registrar custo de suplementação por categoria de animal para identificar onde está o maior custo por @ produzida",
      "Negociar com no mínimo 2–3 frigoríficos distintos por ciclo para garantir competição de preço",
      "Implantar monitoramento mensal do custo/arroba como indicador central de gestão da pecuária",
    ]),
  }
}

// ── CANA — Bloco 1 ───────────────────────────────────────────────────────────

function canaB1(f: FormSnapshot): { texto: string; recomendacoes: string[] } {
  const tch = parseProd(f) ?? 75
  const arren = f.percentualArrendado ?? 0
  const recs: string[] = []

  // Benchmark 2024/25: 75–77 TCH; break-even com custo completo: ~81 TCH; bom: 80+; ótimo: 85+
  if (tch >= 85 && arren === 0) {
    const texto = `Produtividade de ${tch} TCH está expressivamente acima do benchmark de produção do Centro-Sul (75–77 t/ha em 2024/25) com terra 100% própria. No setor canavieiro, onde a margem operacional é estruturalmente estreita (7–15% sobre COE), a combinação de alta produtividade com ausência de custo de arrendamento coloca esta operação entre as mais rentáveis do sistema.\n\nCom ${tch} TCH e ATR médio de 138–145 kg/t a R$1,12–1,20/kg, a receita bruta estimada é de R$${(tch * 140 * 1.16 / 1000).toFixed(0)}.000/ha — acima do custo de referência de R$13.000–15.000/ha (COE soca + amortização da reforma).`
    recs.push("Monitorar a curva de produtividade por número de corte — a cana-soca normalmente decai a partir do 4º–5º corte; planejar reforma antes que a TCH caia abaixo do ponto de equilíbrio")
    recs.push("Acompanhar o teor de ATR (Açúcares Totais Recuperáveis) por variedade e área — ATR acima de 145 kg/t pode gerar prêmio de preço na negociação com a usina")
    recs.push("Analisar o contrato de fornecimento com a usina: cláusulas de reajuste, ATR de referência e penalidades por qualidade fora da curva — estão alinhadas com a produtividade atual?")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (tch >= 75 && tch < 85) {
    const texto = `Produtividade de ${tch} TCH dentro do benchmark de produção do Centro-Sul (75–77 t/ha). A margem operacional da cana neste patamar é estreita: com custo de R$167/t (referência Conab) e receita de ~R$168–175/t (75 TCH × 140 kgATR × R$1,16/kg), o resultado oscila entre 1% e 5% acima do ponto de equilíbrio.\n\nO setor canavieiro entrou em 2024/25 com custos em alta (7–8% acima da safra anterior) e produtividade em queda. Neste cenário, operar no benchmark é operar na margem mínima — qualquer redução de TCH ou de preço ATR pode resultar em prejuízo.`
    recs.push("Calcular o ponto de equilíbrio específico da operação: TCH mínimo para cobrir todo o COE ao preço atual do ATR — e acompanhar se está acima ou abaixo em cada ciclo")
    recs.push(arren === 0 ? "Com terra própria, avaliar reforma antecipada das áreas que apresentam queda de TCH — a reformação custa R$14.000–17.000/ha mas a curva de recuperação retorna à rentabilidade em 2–3 safras" : "Renegociar contratos de arrendamento para valor variável (% da receita de ATR) — elimina o risco de custo fixo em anos de queda de TCH ou ATR")
    recs.push("Implantar gestão do canavial por ciclo de corte — mapear quais soqueiras estão no 3º+ corte e com TCH em queda para priorizar a ordem de reforma")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (tch < 70) {
    const deficit = 75 - tch
    const perdaReceita = (deficit * 75 * 1.40 * 1.16).toFixed(0)
    const texto = `Produtividade de ${tch} TCH está ${deficit} toneladas abaixo do benchmark de mercado (75–77 t/ha) e próxima ou abaixo do ponto de equilíbrio operacional (estimado em 74–81 t/ha dependendo do custo do ATR). Neste patamar, a operação de cana não está gerando resultado positivo em termos de custo completo.\n\nO impacto financeiro de cada tonelada abaixo do benchmark é imediato: com ATR de 140 kg/t e preço de R$1,16/kg, cada tonelada/ha a menos equivale a R$${(75 * 1.16).toFixed(0)}/ha de receita não realizada. O desvio de ${deficit} TCH representa uma perda de receita estimada de R$${perdaReceita}/ha/ano — sobre uma estrutura de custo que já não varia proporcionalmente.`
    recs.push("Mapear o canavial por ciclo de corte e TCH histórico para identificar o percentual de área abaixo do ponto de equilíbrio — o mapeamento define quanto da área precisa de reforma urgente e o capital necessário")
    recs.push("Calcular o ponto de equilíbrio específico da operação (TCH mínimo para cobrir COE ao preço atual do ATR) — e identificar quantos hectares estão gerando resultado negativo hoje")
    recs.push("Avaliar a posição financeira da operação antes de comprometer capital com nova safra — operação com TCH abaixo do break-even acumula deficit a cada ciclo; o diagnóstico financeiro precede qualquer decisão de expansão")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  return {
    texto: `Produtividade de ${tch} TCH. ${tch >= 80 ? "Acima do benchmark de produção do Centro-Sul." : "No patamar de benchmark."} ${arren === 0 ? "Terra própria garante estrutura de custo mais competitiva." : "Custo de arrendamento comprime a margem já estreita da cana."}`,
    recomendacoes: fill3(recs, [
      "Acompanhar o ponto de equilíbrio de TCH versus custo do ATR a cada ciclo",
      "Mapear o canavial por ciclo de corte para planejar reforma antes da queda de produtividade",
      "Analisar o contrato de fornecimento com a usina — posição de negociação sobre ATR e frete",
    ]),
  }
}

// ── CANA — Bloco 2 ───────────────────────────────────────────────────────────

function canaB2(f: FormSnapshot): { texto: string; recomendacoes: string[] } {
  const ci = custoMid(f.custoInsumos)  // TCH equivalente/ha
  const tch = parseProd(f) ?? 75
  const trava = f.travaComercializacao
  const recs: string[] = []

  // ci aqui = custo de insumos em TCH equivalente
  // Benchmark: ~21 TCH/ha (R$3,500 / R$167/t)
  const pctReceita = tch > 0 ? (ci / tch * 100).toFixed(0) : "?"

  if (ci <= 16 && tch >= 80) {
    const texto = `Custo de insumos de ${ci} TCH/ha representa ${pctReceita}% da receita bruta — no piso de eficiência para o setor canavieiro e expressivamente abaixo do benchmark de referência (21 TCH/ha). Com ${tch} TCH de produção e custo de insumos controlado, a margem operacional desta operação está bem acima da média do setor.\n\nNa cana, onde a margem é estruturalmente estreita, reduzir o custo de insumos de 21 para 16 TCH/ha equivale a um ganho de 5 TCH de margem adicional — o mesmo efeito de aumentar a produtividade em 5 toneladas por hectare, mas com muito menos risco.`
    recs.push("Documentar o custo de insumos por categoria (fertilizante, herbicida, defensivo) e por safra — criar histórico próprio de benchmark que sirva de referência para planejamento e negociação de compra")
    recs.push(trava ? "Manter contrato de fornecimento negociado — com custo baixo, garantir o preço do ATR é o que falta para consolidar a rentabilidade" : "Buscar contrato de fornecimento plurianual com a usina com preço de ATR negociado — com custo de produção baixo, a posição de negociação é favorável")
    recs.push("Monitorar a relação custo/TCH anualmente para garantir que a eficiência de insumos não se deteriore com a entrada de novas soqueiras e maior necessidade de adubação de manutenção")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (ci >= 26) {
    const desvioTCH = ci - 21
    const desvioReaisCana = (desvioTCH * 75 * 1.16).toFixed(0)
    const texto = `Custo de insumos de ${ci} TCH/ha representa ${pctReceita}% da receita bruta — acima do benchmark de referência (21 TCH/ha) e em zona de compressão severa de margem. O desvio de ${desvioTCH} TCH/ha equivale a R$${desvioReaisCana}/ha de custo adicional que não existe nas operações de referência — sobre uma estrutura de custo total de R$13.000–15.000/ha, este desvio representa ${((desvioTCH / tch) * 100).toFixed(1)}% da receita sendo consumida em excesso de insumos.\n\nO impacto é duplo: custo de insumos alto pressiona a margem já estreita da cana e, em anos de ATR baixo ou TCH abaixo do orçado, pode converter o resultado de positivo para negativo sem nenhuma saída de caixa extraordinária.`
    recs.push("Negociar compra centralizada de insumos com cooperativa ou diretamente com fabricante — o volume por safra na cana justifica contratos diretos com desconto de 8–15% sobre os principais fertilizantes")
    recs.push("Calcular o custo de insumos por TCH produzida e comparar com o benchmark da usina ou da região — identificar em qual soqueira ou área o custo/TCH está mais alto como ponto de partida para a otimização")
    recs.push("Mapear o custo de insumos por categoria (fertilizante, herbicida, defensivo, corretivo) para identificar qual linha representa o maior desvio — base para priorizar a negociação e o controle de compra")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  return {
    texto: `Custo de insumos de ${ci} TCH/ha representa ${pctReceita}% da receita bruta. ${ci <= 21 ? "Alinhado ao benchmark do setor canavieiro." : "Acima do benchmark — oportunidade de otimização em adubação e herbicidas."} ${trava ? "Contrato negociado com a usina garante previsibilidade de receita." : "Buscar contrato plurianual com preço de ATR acordado aumenta a previsibilidade de resultado."}`,
    recomendacoes: fill3(recs, [
      "Acompanhar o custo de insumos por hectare separado do custo de colheita e transporte para identificar onde está o maior potencial de otimização",
      "Benchmarcar o custo de insumos por ha com outras unidades fornecedoras da usina ou com dados do Conab para a região — identificar se o desvio é de preço de compra ou de volume",
      "Negociar contrato de fornecimento com preço de ATR acordado para ao menos 50% da produção",
    ]),
  }
}

// ── Bloco 3 — Financeiro (todas as culturas) ─────────────────────────────────

function gerarB3(f: FormSnapshot, b3: number): { texto: string; recomendacoes: string[] } {
  const a = f.atividade
  const frustIdx = f.frustracaoSafraIdx ?? 0
  const custeio = f.percentualCusteio
  const capt = f.captacoes
  const recs: string[] = []

  // Contexto de custeio por cultura
  const nomeCusteio: Record<string, string> = {
    soja: "custeio bancário (Pronamp, cooperativa, barter)",
    milho: "custeio bancário de safrinha",
    algodao: "custeio bancário (o capital imobilizado por hectare no algodão é o mais alto entre as culturas)",
    gado: "crédito pecuário (giro de curto prazo para compra de animais e insumos)",
    cana: "financiamento de reformas e custeio de soca (fluxo mensal com a usina)",
  }
  const ctxCusteio = nomeCusteio[a] ?? "custeio bancário"

  if (frustIdx <= 1 && (custeio === "nao_utilizo" || custeio === "25") && capt === "nao_precisei") {
    const frustStr = frustIdx === 0
      ? "sem nenhuma frustração de safra nos últimos 3 anos"
      : "com apenas um evento de frustração de safra nos últimos 3 anos — dentro do risco normal do setor"
    const custeioStr = custeio === "nao_utilizo"
      ? "zero dependência de " + ctxCusteio
      : "baixa dependência (≤25%) de " + ctxCusteio
    const texto = `A saúde financeira desta operação é robusta: ${frustStr}, ${custeioStr} e sem crescimento de captações. Esta combinação é o estado ideal de resiliência financeira no agronegócio — a operação tem capacidade de absorver choques sem recorrer a crédito emergencial.\n\nOperar com capital predominantemente próprio em ${a === "algodao" ? "uma cultura de altíssimo investimento por hectare como o algodão" : a === "gado" ? "pecuária de ciclo longo" : "grãos"} demonstra disciplina de caixa construída ao longo de múltiplas safras. Esse colchão financeiro é o que torna possível tomar decisões estratégicas de longo prazo sem pressão de curto prazo.`
    recs.push("Formalizar a reserva de liquidez como política: manter caixa equivalente a 20–30% do custeio anual protege contra frustração de safra sem recorrer a crédito emergencial")
    recs.push("Avaliar investimentos com ROI calculado — com saúde financeira sólida, é o momento ideal para investimentos de longo prazo (terra, infraestrutura, tecnologia)")
    recs.push(frustIdx >= 1
      ? "Contratar seguro agrícola para os próximos ciclos — o histórico de frustração, mesmo que raro, justifica o custo do prêmio frente ao risco de captação emergencial"
      : a === "cana" ? "Negociar adiantamento de ATR com a usina para projetos de reforma — com saúde financeira sólida, as condições de crédito são as mais favoráveis" : "Avaliar substituição parcial de custeio bancário por capital próprio de safra anterior — cada ponto percentual a menos de custeio reduz o custo financeiro em 0,3–0,5 sc/ha")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (frustIdx >= 2 && capt === "aumentou") {
    const texto = `A combinação de frustração de safra frequente (2+ eventos nos últimos 3 anos) com crescimento de captações é o sinal mais claro de deterioração da saúde financeira no agronegócio. Cada safra frustrada sem reserva de caixa força uma captação adicional, que aumenta o custo financeiro da safra seguinte, que por sua vez reduz a margem disponível para reconstruir a reserva — um ciclo de deterioração difícil de romper sem intervenção estruturada.\n\nO endereçamento desta situação exige um plano financeiro de médio prazo (3–5 safras), não apenas ajustes operacionais. A prioridade é estabilizar as captações antes de qualquer novo investimento.`
    recs.push("Elaborar plano de desalavancagem financeira com o conselho: definir metas anuais de redução de dependência de crédito e revisão no fechamento de cada safra")
    recs.push(a === "algodao" ? "Renegociar barter de insumos para eliminação de juros — no algodão, a troca direta insumos/algodão reduz o custo financeiro em relação ao custeio bancário em até 30%" : "Renegociar condições de custeio bancário: linhas de cooperativa e Pronamp têm taxa inferior ao crédito convencional — avaliar migração com plano de pagamento adequado ao fluxo de caixa")
    recs.push("Contratar seguro agrícola para proteger o custo de produção contra novas frustrações de safra — o prêmio do seguro é muito menor que o custo de uma nova captação de emergência")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (custeio === "76_100") {
    const texto = `Dependência de 76–100% do custeio bancário para financiar a produção representa o nível máximo de exposição financeira no agronegócio. A operação está financiando praticamente toda a safra com capital de terceiros — o que significa que os juros (1,5–3,5% ao mês no crédito de giro) são um custo relevante no DRE e que qualquer frustração de receita tem impacto direto na capacidade de quitação.\n\nNeste modelo, a taxa de juro é o terceiro maior custo da operação (após insumos e arrendamento/terra). Um plano de redução gradual para 50% de custeio bancário em 3 safras pode liberar 2–4 sc/ha de margem adicional por ano.`
    recs.push("Criar plano de redução de custeio bancário: meta de reduzir 20 pontos percentuais por safra, reinvestindo parte do resultado de cada ciclo como capital próprio")
    recs.push("Buscar linhas de financiamento mais baratas: Pronamp (até R$2,4 milhões a 8,5% aa), crédito cooperativo e barter têm custo substancialmente menor que o crédito bancário convencional")
    recs.push("Implantar fluxo de caixa 12 meses como ferramenta de planejamento — com custeio alto, a gestão de vencimentos e receitas precisa ser rigorosa para evitar descasamento")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  if (capt === "aumentou" && frustIdx <= 1) {
    const texto = `O crescimento de captações de recursos, mesmo sem histórico de frustração de safra recente, indica que as despesas ou investimentos cresceram mais rápido que a geração de caixa. Isso pode refletir expansão de área, investimentos em infraestrutura ou simplesmente compressão de margem ao longo das últimas safras. Em qualquer caso, é um sinal de atenção que merece diagnóstico.\n\nA distinção entre crescimento de captações por expansão estratégica (positivo) versus crescimento por custeio corrente insuficiente (negativo) é fundamental. O plano de ação é diferente em cada caso.`
    recs.push("Separar o endividamento por finalidade: qual parte é de custeio corrente (custo) e qual é de investimento (ativo) — são situações diferentes com soluções diferentes")
    recs.push("Calcular o fluxo de caixa real das últimas 3 safras (receita total menos todos os desembolsos) — se o fluxo é positivo mas as captações cresceram, o problema é de timing, não de resultado")
    recs.push("Definir com o conselho o nível máximo de endividamento aceitável em relação ao faturamento anual — ter esse limite explícito cria disciplina de decisão de investimento")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // Generic based on tier
  const t = tier(b3)
  const textos = {
    forte: `A estrutura financeira da operação é robusta — baixa dependência de crédito e histórico sem grandes frustrações de safra garantem resiliência em cenários adversos.`,
    medio: `A estrutura financeira tem resiliência moderada. Há espaço para reduzir dependência de crédito e construir reservas que ampliem a capacidade de investimento.`,
    fraco: `A estrutura financeira apresenta vulnerabilidades relevantes. Endereçar dependência de crédito e construir reservas é essencial para proteger o patrimônio.`,
  }
  if (frustIdx >= 1) recs.push("Estruturar seguro agrícola/pecuário para proteger o custo de produção contra eventos climáticos e sanitários")
  if (custeio === "51_75" || custeio === "76_100") recs.push("Criar plano de desalavancagem financeira com metas anuais para o conselho acompanhar")
  if (capt === "aumentou") recs.push("Renegociar condições de custeio e avaliar fontes alternativas de financiamento")
  return {
    texto: textos[t],
    recomendacoes: fill3(recs, [
      "Implantar fluxo de caixa 12 meses como ferramenta de gestão financeira",
      "Criar fundo de reserva de safra — meta: 15% do faturamento anual",
      "Revisar estrutura de custeio bancário e avaliar capital próprio como percentual crescente",
    ]),
  }
}

// ── Bloco 4 — Gestão Gerencial (todas as culturas) ───────────────────────────

function gerarB4(f: FormSnapshot, b4: number): { texto: string; recomendacoes: string[] } {
  const a = f.atividade
  const sw = f.usaSoftwareGestao
  const sabeCNota   = sc10(f.sabeCustoPorUnidade)
  const clarezaCNota = sc10(f.clarezaCustos)
  const sabeC    = sabeCNota >= 7    // domínio sólido do custo/unidade
  const clarezaC = clarezaCNota >= 7 // clareza sólida sobre despesas
  const sabeParcial   = sabeCNota >= 4
  const clarezaParcial = clarezaCNota >= 4
  const base = f.baseDecisoes
  const reuniao = f.reuniaoFechamento
  const recs: string[] = []

  const kpiPrincipal: Record<string, string> = {
    soja: "custo por saca produzida (sc/ha de custo vs sc/ha de produção)",
    milho: "custo por saca de milho e margem da safrinha separada da soja",
    algodao: "custo por arroba de pluma produzida e ponto de equilíbrio por área",
    gado: "custo por arroba produzida (COE/arroba) e desfrute anual do rebanho",
    cana: "custo por tonelada de cana e TCH por ciclo de corte",
  }
  const kpi = kpiPrincipal[a] ?? "custo por unidade produzida"

  // 1. Maturidade máxima — tudo verde
  if (sw === "utilizo_confio" && sabeC && clarezaC && base === "dados" && reuniao) {
    const texto = `Maturidade gerencial no nível mais alto do diagnóstico: uso consistente de software de gestão como base de decisão, clareza completa sobre custos e despesas, e reunião formal de fechamento de safra. Esta operação tem todos os instrumentos necessários para transformar dado em decisão de qualidade.\n\nO diferencial de maturidade gerencial no agronegócio não é ter o software ou o consultor — é ter o ritual de uso. Reuniões de fechamento, acompanhamento de KPIs e decisões baseadas em dados são práticas raras no setor e criam vantagem competitiva que se acumula safra a safra.`
    recs.push(`Escalar a cultura de dados: criar um painel executivo com os 4–6 KPIs centrais da operação — ${kpi} no centro — e apresentá-lo mensalmente ao conselho`)
    recs.push("Implantar orçamento anual com revisão trimestral: planejamento de receitas e despesas por safra com metas por bloco de custo e análise de desvio no fechamento")
    recs.push("Documentar os aprendizados das reuniões de fechamento de safra em registro formal — esses insights são o ativo intangível mais valioso da gestão e tendem a se perder sem registro")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // 2. Software inacessível ao produtor — gargalo primário de visibilidade
  if (sw === "nao_utilizo" || sw === "so_escritorio") {
    const texto = `O maior gargalo gerencial desta operação é o acesso do tomador de decisão aos dados da fazenda. ${sw === "nao_utilizo" ? "Sem software de gestão, as decisões são tomadas com base em registros informais ou memória — o que funciona em escala pequena mas falha sistematicamente em operações maiores e em ciclos de margem comprimida." : "Com o software restrito ao escritório, os dados existem mas não chegam a quem decide — o produtor toma decisões de milhões de reais com base na percepção, não no número."}\n\nO salto de maturidade aqui não é de tecnologia — é de ritual. Definir quais relatórios o produtor recebe mensalmente, em que formato e com que frequência, é o que transforma o software de ferramenta do escritório em ferramenta de gestão.`
    recs.push(sw === "nao_utilizo"
      ? "Implantar o Arato como software de gestão agrícola, com lançamento de todas as despesas por centro de custo desde a próxima safra"
      : "Definir um relatório mensal padrão do escritório para o produtor: resultado por cultura, custo acumulado vs orçado e fluxo de caixa previsto — máximo 1 página")
    recs.push(`Calcular e monitorar mensalmente o ${kpi} — este é o indicador mais importante para avaliar se a operação está melhorando ou piorando`)
    recs.push("Implantar reunião de fechamento de safra obrigatória: comparativo resultado real vs planejado, análise de desvios e definição de metas para o próximo ciclo")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // 3. Perfil contraditório — tem software mas decide por experiência e sem clareza de custo
  // (software bom + base=experiencia + (clarezaCustos<7 OU sabeC<7) → confiança falsa)
  if ((sw === "utilizo_confio" || sw === "utilizo_sem_seguranca") && base === "experiencia" && (!clarezaC || !sabeC)) {
    const semClara = clarezaCNota < 4 && sabeCNota < 4
      ? "não tem clareza sobre as despesas nem domínio do custo por unidade produzida"
      : clarezaCNota < 4
        ? "não tem clareza sobre todas as despesas da operação"
        : sabeParcial && !sabeC
          ? `tem domínio parcial do custo por unidade (${sabeCNota}/10) — sabe a referência, mas ainda não a usa sistematicamente na hora de decidir`
          : "ainda não tem o custo por unidade produzida como referência central de decisão"
    const texto = `A operação utiliza software de gestão, mas o dado ainda não chegou ao centro da decisão — as escolhas continuam sendo feitas principalmente pela experiência e intuição do produtor, que ${semClara}. Este é o perfil de "confiança parcial": o sistema existe, mas não é consultado na hora em que o produtor decide comprar insumo, vender produção ou contratar serviço.\n\nO risco é maior aqui do que em operações sem software: a percepção de que "tem sistema" reduz a urgência de mudança, enquanto as decisões continuam desconectadas dos dados que o sistema contém. A maturidade gerencial real começa quando o dado e a decisão estão no mesmo momento.`
    recs.push(sabeCNota < 4
      ? `Prioridade imediata: calcular o ${kpi} desta safra no software — este número conecta dado a resultado e torna qualquer análise gerencial possível`
      : sabeParcial && !sabeC
        ? `Elevar o domínio do custo por unidade de ${sabeCNota}/10 para referência de decisão: inserir o ${kpi} como pauta fixa em toda reunião de compra ou venda de produção`
        : `Criar rotina mensal de leitura do relatório de ${kpi} no software — não para analisar, mas para que o número esteja presente na próxima decisão de compra ou venda`)
    recs.push(clarezaCNota < 4
      ? "Mapear todas as despesas da fazenda por categoria no software — fixas (terra, depreciação, mão de obra) e variáveis (insumos, serviços, colheita) — e revisar mensalmente até ter clareza completa do fluxo"
      : clarezaParcial && !clarezaC
        ? `Aprofundar a clareza de despesas (${clarezaCNota}/10): revisar mensalmente os centros de custo no software e identificar as 3 categorias com maior desvio em relação ao orçado`
        : "Identificar 3 decisões recorrentes (compra de insumo, venda, contratação) e criar o protocolo de consultar o software antes de cada uma — pequeno ritual que conecta dado e decisão")
    recs.push(!reuniao
      ? "Implantar reunião de fechamento de safra: comparativo resultado real vs planejado, análise de desvios e metas para o próximo ciclo — o fechamento é o momento de confirmar se a intuição foi correta"
      : "Expandir o uso do software para planejamento: inserir o orçamento do próximo ciclo antes do plantio e acompanhar desvios mensalmente")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // 4. Decisão por experiência pura — custo/unidade abaixo do limiar sólido
  if (base === "experiencia" && !sabeC) {
    const texto = sabeParcial
      ? `A operação funciona principalmente com base na experiência, com domínio parcial do custo por unidade (${sabeCNota}/10). O produtor tem noção do número, mas ainda não o usa como referência central nas decisões de compra, venda e investimento.\n\nO salto não é calcular — é ritualizar: incluir o ${kpi} na pauta de toda decisão relevante é o que transforma conhecimento parcial em vantagem competitiva acumulada.`
      : `A operação funciona principalmente com base na experiência e intuição — modelo que funcionou bem em gerações anteriores mas que apresenta limitações crescentes à medida que escala, custos e volatilidade aumentam. Sem o custo por unidade produzida como referência sólida, não é possível avaliar se uma decisão de compra, venda ou investimento foi boa ou ruim — só se o ano foi bom ou ruim.\n\nA intuição do produtor experiente captura padrões que o dado às vezes perde — mas o dado captura tendências e desvios que a intuição sistematicamente ignora. A combinação dos dois é o modelo mais robusto, e o ponto de entrada é dominar o ${kpi}.`
    recs.push(sabeParcial
      ? `Elevar o domínio do ${kpi} de ${sabeCNota}/10 para referência de decisão: definir que toda compra de insumo acima de X reais e toda venda de produção seja consultada contra o custo/unidade atualizado`
      : `Prioridade imediata: calcular o ${kpi} desta safra — mesmo que seja a única mudança gerencial do ciclo atual, ter esse número muda a qualidade de todas as decisões seguintes`)
    recs.push("Identificar 3 decisões recorrentes que dependem de intuição hoje (compra de insumo, venda, contratação) e criar a referência de dado mínima para cada uma — não precisa ser complexo, precisa ser consistente")
    recs.push(!reuniao
      ? "Implantar reunião de fechamento de safra: comparativo resultado real vs percepção — o fechamento mostra onde a intuição acertou e onde errou, e é o ponto de partida para a profissionalização gerencial"
      : "Usar a reunião de fechamento de safra já existente para introduzir análise de dados: apresentar 3 indicadores numéricos (custo/unidade, margem, produtividade) ao lado da análise qualitativa usual")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // 5. Software com segurança, sabeC, clarezaC, reunião — mas decisão por experiência
  if (base === "experiencia" && sabeC && clarezaC && reuniao) {
    const texto = `A infraestrutura gerencial é completa: software confiável, clareza de custos, conhecimento do custo por unidade produzida e reunião de fechamento de safra. O único gap identificado é que as decisões do dia a dia ainda se apoiam principalmente na experiência — o que significa que os dados existem e são analisados no fechamento, mas não são consultados no momento da decisão.\n\nEste perfil frequentemente indica que o dado está disponível mas não está formatado para o momento da decisão: a análise acontece depois, não durante. A próxima evolução é criar alertas e painéis que levem o dado para a hora da escolha.`
    recs.push(`Criar 2–3 alertas simples no software que avisem quando um KPI sair da faixa — ${kpi} acima do orçado, estoque de insumo abaixo do planejado — para que o dado entre na decisão antes do fechamento`)
    recs.push("Transformar a reunião de fechamento de safra em reunião de planejamento para o ciclo seguinte: usar os dados do fechamento para construir as metas e o orçamento do próximo plantio")
    recs.push("Formalizar 3 regras de decisão baseadas em dados — ex: 'só compro insumo quando o custo/saca projetado está abaixo de X' — para sistematizar o que hoje é intuição calibrada")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // 6. Ausência de reunião de fechamento — com boa base em outros aspectos
  if (!reuniao) {
    const faltantes: string[] = []
    if (!clarezaC) faltantes.push(`clareza completa sobre as despesas da fazenda (${clarezaCNota}/10)`)
    if (base !== "dados") faltantes.push("decisões sistematicamente baseadas em dados")
    const faltaTexto = faltantes.length > 0 ? ` e ainda apresenta pontos de melhoria: ${faltantes.join(" e ")}` : ""
    const texto = `A gestão tem base sólida${faltaTexto ? faltaTexto : " — software confiável, custo por unidade e clareza de despesas"}, mas o ponto crítico é a ausência de reunião formal de fechamento de safra. Sem esse ritual, os aprendizados de cada ciclo — o que funcionou, o que custou mais, onde a margem escapou — ficam dispersos e a próxima safra começa sem diagnóstico da anterior.\n\nO fechamento de safra não é uma formalidade: é o momento onde a operação identifica se melhorou ou piorou em relação ao ciclo anterior e define quais ajustes fazer. Sem esse marco formal, cada safra recomeça do zero — mesmo com bons dados disponíveis.`
    recs.push("Implantar reunião de fechamento de safra com pauta estruturada: resultado real vs orçado, custo por unidade, margem por área e decisões para o próximo ciclo — 2–3 horas por ano com impacto direto nas safras seguintes")
    recs.push(`Criar um registro formal dos aprendizados de cada safra — problemas identificados, soluções testadas e resultados — referência permanente para o conselho e para o produtor`)
    if (!clarezaC) recs.push(`Aprofundar a clareza de despesas (${clarezaCNota}/10): mapear todas as categorias no software — fixas, variáveis, sazonais — e revisar mensalmente até ter visão completa do fluxo`)
    else recs.push("Implantar orçamento de safra antes do plantio: metas de produtividade, custo máximo por unidade e preço mínimo de venda — base de comparação para o fechamento")
    return { texto, recomendacoes: fill3(recs, []) }
  }

  // 7. Generic por tier
  const t = tier(b4)
  const textos = {
    forte: "Você toma decisões baseadas em dados e tem visibilidade clara dos custos. O próximo passo é escalar essa cultura de gestão para toda a operação.",
    medio: "A maturidade gerencial está em desenvolvimento. Avançar no uso de dados e na periodicidade das análises vai gerar ganhos crescentes de margem e previsibilidade.",
    fraco: "A gestão profissional é o maior gargalo atual. Implantar processos de controle e decisão baseada em dados é o que vai separar um negócio rural de um negócio estruturado.",
  }
  if (!sabeC) recs.push(sabeParcial
    ? `Elevar o domínio do ${kpi} de ${sabeCNota}/10: incluir esse número em toda decisão de compra, venda e investimento`
    : `Calcular o ${kpi} como indicador base de decisão — ponto de entrada para toda a gestão por dados`)
  if (!clarezaC) recs.push(clarezaParcial
    ? `Aprofundar a clareza de despesas (${clarezaCNota}/10): revisar mensalmente as categorias de custo no software até atingir visão completa`
    : "Mapear e categorizar todas as despesas da fazenda no software — fixas, variáveis e sazonais")
  if (!reuniao) recs.push("Implantar reunião de fechamento de safra com análise comparativa meta × realizado")
  return {
    texto: textos[t],
    recomendacoes: fill3(recs, [
      "Criar dashboard mensal de indicadores-chave com 3 a 5 métricas de acompanhamento",
      "Implantar orçamento anual revisado trimestralmente pelo conselho",
      `Definir o ${kpi} como KPI central e revisá-lo em cada reunião de fechamento`,
    ]),
  }
}

// ── Bloco 5 — Ecossistema de Assessoria ──────────────────────────────────────

export function analisarB5(f: FormSnapshot, scores: Scores): { texto: string; recomendacoes: string[] } {
  const profs      = f.profissionais ?? []
  const sat        = f.satisfacaoProfissionais ?? {}
  const alinhados  = f.profissionaisAlinhados
  const recs: string[] = []

  const tem = (p: string) => profs.includes(p)
  const avgSat = profs.length > 0
    ? profs.reduce((sum, p) => sum + (sat[p] ?? 5), 0) / profs.length
    : null

  // ── Cada profissional ausente gera recomendação com benefício ────────────
  // priority = score do bloco mais impactado (menor = mais urgente)
  const missingDef: Array<{ label: string; priority: number; rec: string }> = []

  if (!tem("agronomo"))
    missingDef.push({
      label: "Consultor Agronômico",
      priority: scores.b1,
      rec: "Contratar um Consultor Agronômico: é quem transforma produtividade em meta gerenciável. Identifica talhões de baixo desempenho, ajusta o protocolo de manejo safra a safra e reduz custo de insumos sem abrir mão de resultado — impacto direto em Operação e eficiência de compras",
    })

  if (!tem("mercado_fisico"))
    missingDef.push({
      label: "Especialista de Mercado Físico",
      priority: scores.b2,
      rec: "Incluir um Especialista de Mercado Físico: é o profissional que define o timing de venda, estrutura trava de preço antes do plantio e transforma a comercialização de aposta em estratégia com margem protegida — sem ele, o produtor vende no pior momento porque não tem quem avise qual é o melhor",
    })

  if (!tem("mercado_financeiro"))
    missingDef.push({
      label: "Assessoria de Mercado Financeiro",
      priority: scores.b2 + 1,
      rec: "Avaliar Assessoria de Mercado Financeiro: permite usar hedge (NDF, opções, futuros) para fixar preço antes da semeadura e proteger a margem da operação independentemente da variação do mercado — especialmente crítico em operações com alto custo fixo de arrendamento",
    })

  if (!tem("compras"))
    missingDef.push({
      label: "Gestores de Compras",
      priority: scores.b2 + 2,
      rec: "Estruturar Gestão de Compras especializada: timing de aquisição de insumos, negociação em escala e gestão de fornecedores são a diferença entre pagar preço de mercado e ter custo estruturalmente competitivo — cada ponto percentual de desconto em insumos vai direto para a margem",
    })

  if (!tem("gestor_financeiro"))
    missingDef.push({
      label: "Gestor Financeiro e Estratégico",
      priority: scores.b4,
      rec: "Incorporar um Gestor Financeiro e Estratégico: é quem transforma o fluxo de caixa de intuição em ferramenta de gestão. Planeja a necessidade de custeio por safra, avalia o retorno real de cada investimento e traz o dado para o centro da decisão — o impacto direto é na Maturidade Gerencial",
    })

  if (!tem("contabil"))
    missingDef.push({
      label: "Assessoria Contábil",
      priority: scores.b3,
      rec: "Contratar Assessoria Contábil com experiência rural: apuração de custo real por saca, controle de resultado por safra e planejamento tributário são o piso da profissionalização financeira — sem esse número, o produtor não sabe se lucrou de verdade ou apenas girou capital",
    })

  if (!tem("juridico"))
    missingDef.push({
      label: "Assessoria Jurídica",
      priority: scores.b3 + 2,
      rec: "Incluir Assessoria Jurídica no ecossistema: protege contratos de arrendamento (cláusulas de revisão, indexação), estrutura sucessão patrimonial e blinda a operação de passivos trabalhistas e fundiários — quando materializados em escala, consomem anos de resultado acumulado",
    })

  // Ordena do mais urgente ao menos urgente
  missingDef.sort((a, b) => a.priority - b.priority)
  const missingLabels = missingDef.map(m => m.label)
  missingDef.forEach(m => recs.push(m.rec))

  // ── Recomendações de coordenação para os que já existem ──────────────────
  if (profs.length >= 2 && alinhados === false)
    recs.push("Organizar reuniões a cada 4 meses com todos os assessores contratados: revisão dos resultados parciais, realinhamento de estratégias e identificação de riscos por área — a sinergia entre especialistas raramente acontece espontaneamente e precisa ser agendada")

  if (profs.length >= 2 && avgSat !== null && avgSat >= 7 && missingDef.length === 0)
    recs.push("Criar um painel de indicadores compartilhado com todos os assessores para que cada especialista trabalhe com a mesma referência de dados")

  // Garante ao menos 3 recomendações
  if (recs.length < 3)
    recs.push("Definir um orçamento anual para assessoria externa — o custo de um ecossistema completo é fracionário comparado ao custo de uma decisão de grande porte tomada sem o especialista certo")
  if (recs.length < 3)
    recs.push("Avaliar o ecossistema de assessoria anualmente — as necessidades mudam com o crescimento da operação; o profissional essencial hoje pode não ser o mesmo de daqui a 3 anos")

  // ── Texto de análise ──────────────────────────────────────────────────────
  let texto: string

  if (profs.length === 0) {
    // Zero profissionais
    texto = `Sua operação não conta com nenhum dos sete profissionais avaliados. Cada decisão de manejo, comercialização, planejamento financeiro, compliance jurídico e estratégia recai integralmente sobre você — sem suporte especializado, sem segunda opinião, sem quem conheça os números da fazenda além de você mesmo.\n\nOperações que crescem sem construir esse ecossistema chegam a um teto: o produtor vira gargalo das próprias decisões. O risco não é apenas de erro técnico — é o custo de oportunidade de cada escolha feita sem o especialista que poderia ter apontado o caminho mais eficiente.`

  } else if (missingDef.length > 0) {
    // Tem alguns, faltam outros
    const temStr  = profs.map(p => PROF_LABELS[p] ?? p).join(", ")
    const faltStr = missingLabels.join(", ")

    // Cruzamentos com B1–B4
    const crossRefs: string[] = []
    if (!tem("agronomo") && scores.b1 < 15)
      crossRefs.push(`a pontuação de Operação (${scores.b1}/25) reflete a falta de acompanhamento técnico agronômico contínuo`)
    if (!tem("mercado_fisico") && !tem("mercado_financeiro") && scores.b2 < 15)
      crossRefs.push(`a exposição comercial de Custos & Comercialização (${scores.b2}/25) está diretamente ligada à ausência de especialistas de mercado`)
    if (!tem("contabil") && !tem("gestor_financeiro") && scores.b3 < 15)
      crossRefs.push(`a fragilidade de Saúde Financeira (${scores.b3}/25) está associada à falta de profissionais especializados em resultado e caixa`)
    if (!tem("gestor_financeiro") && scores.b4 < 15)
      crossRefs.push(`as decisões por intuição de Maturidade Gerencial (${scores.b4}/25) são o sintoma típico de uma operação sem gestor financeiro e estratégico`)
    if (tem("juridico") && (sat["juridico"] ?? 10) < 5 && scores.b3 < 15)
      crossRefs.push(`você tem Assessoria Jurídica, mas a satisfação baixa (${sat["juridico"] ?? "?"}/10) impacta a proteção contratual e patrimonial`)

    const crossStr = crossRefs.length > 0
      ? `\n\nOs impactos já aparecem no diagnóstico: ${crossRefs.join("; ")}.`
      : ""

    const satIntro = avgSat !== null && avgSat >= 7
      ? `Os ${profs.length} profissional${profs.length > 1 ? "is" : ""} que você tem — ${temStr} — entregam bem (satisfação média ${avgSat.toFixed(1)}/10).`
      : `Você já conta com ${profs.length} profissional${profs.length > 1 ? "is" : ""}: ${temStr}.`

    texto = `${satIntro} Mas faltam ainda: ${faltStr}.\n\nUm ecossistema de assessoria completo não é custo — é alavanca. Cada pilar protege uma frente diferente da operação: o agronômico protege a produtividade, o comercial protege a receita, o financeiro protege o caixa e a decisão, o jurídico protege o patrimônio, o de compras protege o custo. Quando algum desses pilares está ausente, o risco entra pela porta que ficou aberta.${crossStr}`

  } else {
    // Ecossistema completo
    const satStr = avgSat !== null ? `satisfação média de ${avgSat.toFixed(1)}/10` : "boa cobertura"
    texto = `Você tem um dos ecossistemas mais completos avaliados: todos os sete profissionais contratados, com ${satStr}. Este é o ponto de partida de uma operação genuinamente profissionalizada — cada frente da operação tem um especialista responsável.\n\nO diferencial daqui para frente não é mais encontrar os profissionais certos: você já os tem. É fazer com que eles trabalhem de forma integrada — com a mesma referência de dados, alinhados nos mesmos objetivos e convocados juntos nas decisões que envolvem mais de uma área.`
    if (alinhados === false)
      texto += " Mas você ainda não os sentou juntos — e esse é o próximo passo mais importante."
  }

  return { texto, recomendacoes: recs }
}

// ── Exports públicos ─────────────────────────────────────────────────────────

export function analisarB1(f: FormSnapshot, b1: number): { texto: string; recomendacoes: string[] } {
  const a = f.atividade
  if (a === "soja") return sojaB1(f)
  if (a === "milho") return milhoB1(f)
  if (a === "algodao") return algodaoB1(f)
  if (a === "cana") return canaB1(f)
  if (a === "gado") return gadoB1(f)
  // Generic fallback
  const t = tier(b1)
  return {
    texto: t === "forte"
      ? "Sua base operacional é sólida. A autonomia sobre estrutura e operações reduz custos variáveis e dá controle real sobre a produção."
      : t === "medio"
        ? "Sua operação tem pontos sólidos, mas a dependência de serviços terceirizados ou área arrendada cria vulnerabilidades de custo que um conselho especializado pode ajudar a endereçar."
        : "A base operacional apresenta dependência elevada. Estruturar autonomia produtiva é o primeiro passo para recuperar margens e escalar o negócio de forma sustentável.",
    recomendacoes: [
      "Criar painel de indicadores operacionais revisado mensalmente pelo conselho",
      "Definir metas de produtividade por cultura com base no benchmark regional",
      "Avaliar custo total da terceirização versus internalização por atividade",
    ],
  }
}

export function analisarB2(f: FormSnapshot, b2: number): { texto: string; recomendacoes: string[] } {
  const a = f.atividade
  if (a === "soja") return sojaB2(f)
  if (a === "milho") return milhoB2(f)
  if (a === "algodao") return algodaoB2(f)
  if (a === "cana") return canaB2(f)
  if (a === "gado") return gadoB2(f)
  const t = tier(b2)
  return {
    texto: t === "forte"
      ? "Seus custos de produção e eficiência de mão de obra estão bem posicionados. A estratégia de proteção de preço fortalece ainda mais sua margem."
      : t === "medio"
        ? "Há oportunidade de otimização nos custos de produção e na estratégia comercial. Pequenos ajustes nessas duas frentes podem impactar significativamente o resultado."
        : "Os custos de produção e a estratégia comercial precisam de atenção imediata. Sem controle fino dessas alavancas, a margem fica exposta às oscilações do mercado.",
    recomendacoes: [
      "Implantar custo por unidade produzida com revisão trimestral",
      "Criar política de comercialização com janelas definidas de venda ao longo do ano",
      "Benchmarcar custos de insumos com 3 fornecedores anualmente",
    ],
  }
}

export function analisarB3(f: FormSnapshot, b3: number): { texto: string; recomendacoes: string[] } {
  return gerarB3(f, b3)
}

export function analisarB4(f: FormSnapshot, b4: number): { texto: string; recomendacoes: string[] } {
  return gerarB4(f, b4)
}
