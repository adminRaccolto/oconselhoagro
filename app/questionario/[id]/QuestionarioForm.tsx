"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { ArrowRight, Loader2 } from "lucide-react"
import type { FormSnapshot } from "@/lib/diagnostico-score"
import { PROF_LABELS } from "@/lib/diagnostico-score"
import type { LeadData } from "@/lib/lead-codec"

// ── Types ─────────────────────────────────────────────────────────────────────

type Atividade = string
type SistemaGado = string | undefined
type Bloco = "operacao" | "custos" | "financeiro" | "gestao" | "ecossistema"

interface QState {
  // B1
  temEstruturaPropria: boolean | null
  percentualArrendado: number | null
  arrendamentoValor: string
  arrendamentoUnidade: "sacas" | "arrobas"
  operacoesTerceirizadas: string[]
  producaoMedia: string
  taxaLotacao: string; taxaDesfrute: string; pastageDegradada: string; mesesSemiConf: string
  gpdMedio: string; diasConfinamento: string
  // B2
  custoInsumos: string
  hectaresPorTrabalhador: number | null
  travaComercializacao: boolean | null
  boaLeituraMercado: boolean | null
  conversaoAlimentar: string; custoDietaArroba: string
  // B3
  frustracaoSafraIdx: number | null; sacasPerdidas: string
  percentualCusteio: string; captacoes: string
  // B4
  usaSoftwareGestao: string; sabeCustoPorUnidade: number | null
  clarezaCustos: number | null; baseDecisoes: string; reuniaoFechamento: boolean | null
  // B5
  profissionais: string[]
  satisfacaoProfissionais: Record<string, number>
  profissionaisAlinhados: boolean | null
  sentimentoAlinhamento: string
}

// ── Constants ─────────────────────────────────────────────────────────────────

const ARRENDADO_OPCOES = [
  { valor: 0,  label: "Tudo próprio — sem área arrendada" },
  { valor: 15, label: "Até 30% da área é arrendada" },
  { valor: 45, label: "30% a 60% da área é arrendada" },
  { valor: 75, label: "Mais de 60% da área é arrendada" },
]
const HA_TRABALHADOR_OPCOES = [
  { valor: 100, label: "Menos de 150 ha por colaborador" },
  { valor: 200, label: "150 a 300 ha por colaborador" },
  { valor: 400, label: "300 a 500 ha por colaborador" },
  { valor: 600, label: "Mais de 500 ha por colaborador" },
]
const SOFTWARE_GESTAO_OPCOES = [
  { valor: "utilizo_confio",        label: "Utilizo e confio nos dados — base para decisão" },
  { valor: "so_escritorio",         label: "Somente o escritório usa — não acompanho" },
  { valor: "utilizo_sem_seguranca", label: "Utilizo, mas sem segurança nos lançamentos" },
  { valor: "nao_utilizo",           label: "Não utilizo software de gestão" },
]
const BASE_DECISOES_OPCOES = [
  { valor: "dados",       label: "Principalmente em dados e relatórios" },
  { valor: "ambos",       label: "Combinação de dados e experiência" },
  { valor: "experiencia", label: "Principalmente na experiência e intuição" },
]
const CUSTEIO_OPCOES = [
  { valor: "nao_utilizo", label: "Não utilizo custeio bancário" },
  { valor: "25",          label: "Aproximadamente 25%" },
  { valor: "26_50",       label: "Entre 26% e 50%" },
  { valor: "51_75",       label: "Entre 51% e 75%" },
  { valor: "76_100",      label: "Entre 76% e 100%" },
]
const CAPTACOES_OPCOES = [
  { valor: "nao_precisei", label: "Não precisei captar recursos — opera com capital próprio" },
  { valor: "diminuiu",     label: "Diminuíram ou se mantiveram — saúde financeira estável" },
  { valor: "aumentou",     label: "Aumentaram — cresceu a dependência de crédito" },
]

// ── Per-culture helpers ────────────────────────────────────────────────────────

function isGraos(a: Atividade) { return a === "soja" || a === "milho" }

function getEstruturaLabel(a: Atividade, s: SistemaGado) {
  if (isGraos(a)) return "A fazenda possui silo ou armazém próprio?"
  if (a === "algodao") return "A fazenda possui estrutura própria de armazenamento ou enfardamento?"
  if (a === "cana")    return "A fazenda possui colhedora ou frota própria de corte?"
  if (a === "gado" && s === "confinado") return "Possui instalações próprias de confinamento (cochos, bebedouros, curral)?"
  return "A fazenda possui estrutura de manejo adequada (curral, brete, balança)?"
}

function getProducaoLabel(a: Atividade) {
  if (a === "soja")    return "Produção média de soja por hectare (sc/ha)"
  if (a === "milho")   return "Produção média de milho por hectare (sc/ha)"
  if (a === "algodao") return "Produção média de algodão em caroço por hectare (@/ha)"
  return "Produção média de cana por hectare (TCH)"
}

function getOperacoesOpcoes(a: Atividade, s: SistemaGado) {
  if (a === "gado" && s === "confinado") return [
    { valor: "nutricao", label: "Formulação de dieta / nutrição" },
    { valor: "compra",   label: "Compra de animais" },
    { valor: "transporte", label: "Transporte" },
    { valor: "nenhuma",  label: "Nenhuma — tudo próprio" },
  ]
  if (a === "gado") return [
    { valor: "peao",          label: "Mão de obra de peão" },
    { valor: "sanitario",     label: "Manejo sanitário" },
    { valor: "suplementacao", label: "Suplementação" },
    { valor: "transporte",    label: "Transporte de gado" },
    { valor: "nenhuma",       label: "Nenhuma — tudo próprio" },
  ]
  if (a === "cana") return [
    { valor: "colheita",   label: "Corte / Colheita" },
    { valor: "plantio",    label: "Plantio e Reforma" },
    { valor: "aplicacao",  label: "Aplicação" },
    { valor: "transporte", label: "Transporte" },
    { valor: "nenhuma",    label: "Nenhuma — tudo próprio" },
  ]
  return [
    { valor: "colheita",   label: "Colheita" },
    { valor: "plantio",    label: a === "algodao" ? "Plantio e Reforma" : "Plantio" },
    { valor: "aplicacao",  label: "Aplicação" },
    { valor: "transporte", label: "Transporte" },
    { valor: "nenhuma",    label: "Nenhuma — tudo próprio" },
  ]
}

function getCustoInsumoLabel(a: Atividade, s: SistemaGado) {
  if (a === "soja")  return "Custos de insumos diretos (sementes, fertilizantes e defensivos) em sacas de soja por hectare"
  if (a === "milho") return "Custos de insumos diretos (sementes, fertilizantes e defensivos) em sacas de milho por hectare"
  if (a === "algodao") return "Custos de insumos diretos em arrobas de pluma por hectare"
  if (a === "cana")    return "Custos de insumos diretos em toneladas de cana por hectare (TCH/ha)"
  if (a === "gado" && s !== "confinado")
    return "Custo de suplementação, sal mineral e insumos veterinários por UA/ano (em arrobas equivalentes)"
  return ""
}

function getCustoInsumoOpcoes(a: Atividade, s: SistemaGado): { valor: string; label: string }[] {
  // Soja: benchmark 26–28 sc soja/ha
  if (a === "soja") return [
    { valor: "lte26", label: "≤ 26 sc/ha" }, { valor: "27", label: "27 sc/ha" },
    { valor: "28", label: "28 sc/ha" },       { valor: "29", label: "29 sc/ha" },
    { valor: "30", label: "30 sc/ha" },       { valor: "31", label: "31 sc/ha" },
    { valor: "32", label: "32 sc/ha" },       { valor: "gte32", label: "≥ 32 sc/ha" },
  ]
  // Milho: mesma R$/ha, mas milho vale ~2,2× menos que soja → benchmark 57–62 sc milho/ha
  if (a === "milho") return [
    { valor: "m_lte55",  label: "≤ 55 sc/ha"     },
    { valor: "m_56_62",  label: "56 a 62 sc/ha"  },
    { valor: "m_63_68",  label: "63 a 68 sc/ha"  },
    { valor: "m_69_74",  label: "69 a 74 sc/ha"  },
    { valor: "m_gte75",  label: "≥ 75 sc/ha"     },
  ]
  if (a === "algodao") return [
    { valor: "lte50", label: "Até 50 @/ha" }, { valor: "55", label: "55 @/ha" },
    { valor: "60", label: "60 @/ha" },        { valor: "65", label: "65 @/ha" },
    { valor: "70", label: "70 @/ha" },        { valor: "75", label: "75 @/ha" },
    { valor: "80", label: "80 @/ha" },        { valor: "gte80", label: "Acima de 80 @/ha" },
  ]
  if (a === "cana") return [
    { valor: "lte15", label: "Até 15 TCH/ha" }, { valor: "16_20", label: "16 a 20 TCH/ha" },
    { valor: "21_25", label: "21 a 25 TCH/ha" }, { valor: "26_30", label: "26 a 30 TCH/ha" },
    { valor: "gte31", label: "Acima de 31 TCH/ha" },
  ]
  if (a === "gado" && s !== "confinado") return [
    { valor: "lte1", label: "Até 1 @/UA/ano" }, { valor: "1_15", label: "1 a 1,5 @/UA/ano" },
    { valor: "15_2", label: "1,5 a 2 @/UA/ano" }, { valor: "gte2", label: "Acima de 2 @/UA/ano" },
  ]
  return []
}

function getTravaLabel(a: Atividade) {
  if (isGraos(a))      return "Costuma travar seus custos com venda antecipada de grãos?"
  if (a === "algodao") return "Faz hedge (B3/HedgePoint) para proteção de preço?"
  if (a === "cana")    return "Fixa o preço do ATR ou tem contrato de fornecimento negociado com antecedência?"
  if (a === "gado")    return "Negocia com mais de um frigorífico?"
  return "Faz proteção de preço ou trava de comercialização?"
}

function getMercadoLabel(a: Atividade) {
  if (a === "cana") return "Considera ter boa posição de negociação com a usina?"
  if (a === "gado") return "Considera ter boa leitura do mercado de boi gordo?"
  return "Considera ter boa leitura do mercado de comercialização?"
}

function getFrustracaoLabel(a: Atividade) {
  if (a === "gado") return "Houve evento crítico no rebanho nos últimos 3 anos (seca severa, surto de doença, mortalidade elevada)?"
  return "Houve frustração de safra nos últimos 3 anos?"
}

function getFrustracaoOpcoes(a: Atividade) {
  if (a === "gado") return [
    { label: "Nenhum — sem eventos críticos" }, { label: "1 evento nos últimos 3 anos" },
    { label: "2 eventos" }, { label: "3 ou mais eventos" },
  ]
  return [
    { label: "Nenhuma — sem perdas relevantes" }, { label: "1 safra afetada nos últimos 3 anos" },
    { label: "2 safras afetadas" }, { label: "3 ou mais safras afetadas" },
  ]
}

function getPerdaUnidade(a: Atividade) {
  if (a === "cana") return "TCH/ha"
  if (a === "algodao") return "@/ha"
  if (a === "gado") return "arrobas"
  return "sacas/ha"
}

function getSacaLabel(a: Atividade) {
  if (a === "gado" || a === "algodao") return "Sabe quanto custa (em reais) produzir 1 arroba do seu produto?"
  if (a === "cana") return "Sabe quanto custa (em reais) produzir 1 tonelada de cana?"
  return "Sabe quanto custa (em reais) produzir 1 saca do seu produto?"
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function BoolBtn({ valor, atual, onChange }: { valor: boolean; atual: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(valor)}
      className={`flex-1 py-3 rounded-xl border text-sm font-heading font-bold transition-colors ${atual === valor ? "bg-navy text-gold border-navy" : "border-navy/15 text-navy/70 bg-white hover:border-navy/40"}`}>
      {valor ? "Sim" : "Não"}
    </button>
  )
}

function RadioGroup<T extends string | number>({ opcoes, valor, onChange }: {
  opcoes: { valor: T; label: string }[]; valor: T | null; onChange: (v: T) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      {opcoes.map(op => (
        <button key={String(op.valor)} type="button" onClick={() => onChange(op.valor)}
          className={`text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${valor === op.valor ? "bg-navy text-gold border-navy" : "border-navy/10 text-navy bg-white hover:border-navy/30"}`}>
          {op.label}
        </button>
      ))}
    </div>
  )
}

const BLOCOS: { id: Bloco; label: string; sub: string }[] = [
  { id: "operacao",    label: "Operação & Produção",         sub: "Estrutura física e autonomia operacional da fazenda." },
  { id: "custos",      label: "Custos & Comercialização",    sub: "Estrutura de custos e posicionamento comercial." },
  { id: "financeiro",  label: "Financeiro",                  sub: "Saúde financeira, crédito e histórico." },
  { id: "gestao",      label: "Gestão",                      sub: "Maturidade gerencial e uso de dados para decisão." },
  { id: "ecossistema", label: "Ecossistema de Assessoria",   sub: "Profissionais externos e alinhamento estratégico." },
]

// ── Main component ─────────────────────────────────────────────────────────────

export function QuestionarioForm({ leadId, lead }: { leadId: string; lead: LeadData }) {
  const router = useRouter()
  const a = lead.atividade
  const s = lead.sistemaGado
  const primeiroNome = lead.nome.split(" ")[0]

  const [bloco, setBloco] = useState<Bloco>("operacao")
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState("")

  const [q, setQ] = useState<QState>({
    temEstruturaPropria: null, percentualArrendado: null,
    arrendamentoValor: "", arrendamentoUnidade: "sacas",
    operacoesTerceirizadas: [], producaoMedia: "",
    taxaLotacao: "", taxaDesfrute: "", pastageDegradada: "", mesesSemiConf: "",
    gpdMedio: "", diasConfinamento: "",
    custoInsumos: "", hectaresPorTrabalhador: null,
    travaComercializacao: null, boaLeituraMercado: null,
    conversaoAlimentar: "", custoDietaArroba: "",
    frustracaoSafraIdx: null, sacasPerdidas: "", percentualCusteio: "", captacoes: "",
    usaSoftwareGestao: "", sabeCustoPorUnidade: null as number | null,
    clarezaCustos: null as number | null, baseDecisoes: "", reuniaoFechamento: null,
    profissionais: [], satisfacaoProfissionais: {},
    profissionaisAlinhados: null, sentimentoAlinhamento: "",
  })

  function set<K extends keyof QState>(field: K, value: QState[K]) {
    setQ(prev => ({ ...prev, [field]: value }))
    setErro("")
  }

  function toggleProfissional(valor: string) {
    setQ(prev => {
      const curr = prev.profissionais
      const next = curr.includes(valor) ? curr.filter(v => v !== valor) : [...curr, valor]
      // remove satisfaction for deselected professional
      const sat = { ...prev.satisfacaoProfissionais }
      if (!next.includes(valor)) delete sat[valor]
      return { ...prev, profissionais: next, satisfacaoProfissionais: sat }
    })
    setErro("")
  }

  function setSatisfacao(prof: string, val: number) {
    setQ(prev => ({ ...prev, satisfacaoProfissionais: { ...prev.satisfacaoProfissionais, [prof]: val } }))
  }

  function toggleOperacao(valor: string) {
    setQ(prev => {
      const curr = prev.operacoesTerceirizadas
      if (valor === "nenhuma") return { ...prev, operacoesTerceirizadas: ["nenhuma"] }
      const sem = curr.filter(v => v !== "nenhuma")
      return { ...prev, operacoesTerceirizadas: sem.includes(valor) ? sem.filter(v => v !== valor) : [...sem, valor] }
    })
    setErro("")
  }

  // ── Validation ───────────────────────────────────────────────────────────────

  function validarOperacao(): boolean {
    if (q.temEstruturaPropria === null || q.percentualArrendado === null)
      return setErroR("Responda todas as perguntas antes de continuar.")
    if (q.operacoesTerceirizadas.length === 0)
      return setErroR("Selecione ao menos uma opção de operações.")
    if (a !== "gado" && !q.producaoMedia)
      return setErroR("Informe a produção média.")
    if (a === "gado" && s !== "confinado") {
      if (!q.taxaLotacao || !q.taxaDesfrute || !q.pastageDegradada)
        return setErroR("Responda todas as perguntas antes de continuar.")
      if (s === "semi" && !q.mesesSemiConf)
        return setErroR("Informe os meses de semi-confinamento.")
    }
    if (a === "gado" && s === "confinado" && (!q.gpdMedio || !q.diasConfinamento))
      return setErroR("Responda todas as perguntas antes de continuar.")
    return true
  }

  function validarCustos(): boolean {
    if (a === "gado" && s === "confinado") {
      if (!q.conversaoAlimentar || !q.custoDietaArroba)
        return setErroR("Responda todas as perguntas antes de continuar.")
    } else {
      if (!q.custoInsumos) return setErroR("Selecione a opção de custo de insumos.")
    }
    if (q.hectaresPorTrabalhador === null) return setErroR("Selecione a produtividade de mão de obra.")
    if (q.travaComercializacao === null) return setErroR("Responda a pergunta sobre comercialização.")
    if (q.boaLeituraMercado === null) return setErroR("Responda a pergunta sobre leitura de mercado.")
    return true
  }

  function validarFinanceiro(): boolean {
    if (q.frustracaoSafraIdx === null) return setErroR("Selecione uma opção.")
    if (q.frustracaoSafraIdx > 0 && !q.sacasPerdidas) return setErroR("Informe a quantidade perdida.")
    if (!q.percentualCusteio) return setErroR("Selecione o percentual de custeio.")
    if (!q.captacoes) return setErroR("Selecione a opção de captação.")
    return true
  }

  function validarGestao(): boolean {
    if (!q.usaSoftwareGestao) return setErroR("Selecione o uso de software de gestão.")
    if (q.sabeCustoPorUnidade === null) return setErroR("Responda a pergunta sobre custo por unidade.")
    if (q.clarezaCustos === null) return setErroR("Responda a pergunta sobre clareza de custos.")
    if (!q.baseDecisoes) return setErroR("Selecione a base para decisões.")
    if (q.reuniaoFechamento === null) return setErroR("Responda a pergunta sobre reunião de fechamento.")
    return true
  }

  function setErroR(msg: string): boolean { setErro(msg); return false }

  function avancarBloco() {
    const validadores: Record<Bloco, () => boolean> = {
      operacao: validarOperacao,
      custos: validarCustos,
      financeiro: validarFinanceiro,
      gestao: validarGestao,
      ecossistema: () => {
        if (q.profissionaisAlinhados === null && q.profissionais.length > 0)
          return setErroR("Responda se seus profissionais já sentaram juntos.")
        if (!q.sentimentoAlinhamento)
          return setErroR("Selecione como se sentiria com os profissionais alinhados.")
        return true
      },
    }
    if (!validadores[bloco]()) return
    setErro("")
    const ordem: Bloco[] = ["operacao", "custos", "financeiro", "gestao", "ecossistema"]
    const idx = ordem.indexOf(bloco)
    if (idx < 4) { setBloco(ordem[idx + 1]); window.scrollTo(0, 0) }
    else enviarDiagnostico()
  }

  async function enviarDiagnostico() {
    setLoading(true)
    try {
      const snapshot: FormSnapshot = {
        nome: lead.nome, email: lead.email,
        atividade: a as FormSnapshot["atividade"], sistemaGado: s as FormSnapshot["sistemaGado"],
        temEstruturaPropria: q.temEstruturaPropria,
        percentualArrendado: q.percentualArrendado,
        operacoesTerceirizadas: q.operacoesTerceirizadas,
        producaoMedia: q.producaoMedia,
        taxaLotacao: q.taxaLotacao, taxaDesfrute: q.taxaDesfrute,
        pastageDegradada: q.pastageDegradada, mesesSemiConf: q.mesesSemiConf,
        gpdMedio: q.gpdMedio, diasConfinamento: q.diasConfinamento,
        custoInsumos: q.custoInsumos,
        conversaoAlimentar: q.conversaoAlimentar, custoDietaArroba: q.custoDietaArroba,
        hectaresPorTrabalhador: q.hectaresPorTrabalhador,
        travaComercializacao: q.travaComercializacao,
        boaLeituraMercado: q.boaLeituraMercado,
        frustracaoSafraIdx: q.frustracaoSafraIdx,
        sacasPerdidas: q.sacasPerdidas,
        percentualCusteio: q.percentualCusteio, captacoes: q.captacoes,
        usaSoftwareGestao: q.usaSoftwareGestao,
        sabeCustoPorUnidade: q.sabeCustoPorUnidade,
        clarezaCustos: q.clarezaCustos,
        baseDecisoes: q.baseDecisoes, reuniaoFechamento: q.reuniaoFechamento,
        profissionais: q.profissionais,
        satisfacaoProfissionais: q.satisfacaoProfissionais,
        profissionaisAlinhados: q.profissionaisAlinhados,
        sentimentoAlinhamento: q.sentimentoAlinhamento,
      }

      // A URL do relatório é gerada e criptografada pelo servidor — nunca mais no browser
      const res = await fetch("/api/diagnostico/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: lead.nome, email: lead.email,
          telefone: lead.telefone, cpfCnpj: lead.cpf,
          atividade: a, sistemaGado: s,
          temEstruturaPropria: q.temEstruturaPropria,
          percentualArrendado: q.percentualArrendado,
          operacoesTerceirizadas: q.operacoesTerceirizadas,
          producaoMedia: q.producaoMedia || undefined,
          taxaLotacao: q.taxaLotacao || undefined,
          taxaDesfrute: q.taxaDesfrute || undefined,
          pastageDegradada: q.pastageDegradada || undefined,
          mesesSemiConf: q.mesesSemiConf || undefined,
          gpdMedio: q.gpdMedio || undefined,
          diasConfinamento: q.diasConfinamento || undefined,
          custoInsumos: q.custoInsumos || undefined,
          hectaresPorTrabalhador: q.hectaresPorTrabalhador,
          travaComercializacao: q.travaComercializacao,
          boaLeituraMercado: q.boaLeituraMercado,
          conversaoAlimentar: q.conversaoAlimentar || undefined,
          custoDietaArroba: q.custoDietaArroba || undefined,
          frustracaoSafra: q.frustracaoSafraIdx,
          sacasPerdidas: q.sacasPerdidas ? Number(q.sacasPerdidas) : undefined,
          percentualCusteio: q.percentualCusteio,
          captacoes: q.captacoes,
          usaSoftwareGestao: q.usaSoftwareGestao,
          sabeCustoPorUnidade: q.sabeCustoPorUnidade,
          clarezaCustos: q.clarezaCustos,
          baseDecisoes: q.baseDecisoes,
          reuniaoFechamento: q.reuniaoFechamento,
          // B5 — necessário para criptografia completa no servidor
          profissionais: q.profissionais,
          satisfacaoProfissionais: q.satisfacaoProfissionais,
          profissionaisAlinhados: q.profissionaisAlinhados,
          sentimentoAlinhamento: q.sentimentoAlinhamento,
        }),
      })

      if (!res.ok) {
        setLoading(false)
        return setErro("Erro ao enviar. Tente novamente.")
      }

      const data = await res.json()
      const relatorioUrl = data.relatorioUrl as string

      // Redireciona direto ao relatório — o e-mail também contém o link
      router.push(relatorioUrl || `/diagnostico/obrigado?email=${encodeURIComponent(lead.email)}`)
    } catch {
      setLoading(false)
      setErro("Erro de conexão. Tente novamente.")
    }
  }

  // ── UI helpers ───────────────────────────────────────────────────────────────

  const labelCls = "block text-xs font-heading font-semibold text-navy/55 uppercase tracking-wide mb-2"
  const inputCls = "w-full px-4 py-3 rounded-xl border border-navy/12 bg-white text-navy text-sm focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition"

  const blocoIdx = BLOCOS.findIndex(b => b.id === bloco)
  const blocoInfo = BLOCOS[blocoIdx]

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#0d2744] flex flex-col">

      {/* Top bar */}
      <div className="px-6 py-4 border-b border-white/10 flex items-center gap-4">
        <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={140} height={30} className="h-7 w-auto" />
        <div className="ml-auto flex items-center gap-3">
          <span className="text-white/30 text-xs hidden sm:block">
            {primeiroNome} · {a.charAt(0).toUpperCase() + a.slice(1)}
          </span>
        </div>
      </div>

      {/* Progress */}
      <div className="px-6 pt-6 pb-2 max-w-2xl mx-auto w-full">
        <div className="flex items-center gap-2 mb-1">
          {BLOCOS.map((b, i) => (
            <div key={b.id} className={`h-1 flex-1 rounded-full transition-all ${i < blocoIdx ? "bg-gold" : i === blocoIdx ? "bg-gold/60" : "bg-white/10"}`} />
          ))}
        </div>
        <p className="text-gold/70 text-[10px] font-bold tracking-[0.15em] uppercase mt-2">
          Bloco {blocoIdx + 1} de 5
        </p>
      </div>

      {/* Card */}
      <div className="flex-1 px-4 pb-10 max-w-2xl mx-auto w-full">
        <div className="bg-[#f5f7fa] rounded-2xl overflow-hidden shadow-2xl shadow-black/30">

          {/* Card header */}
          <div className="bg-navy px-7 py-5 border-b border-white/10">
            <h2 className="text-white font-heading font-black text-lg leading-tight">{blocoInfo.label}</h2>
            <p className="text-white/40 text-xs mt-1">{blocoInfo.sub}</p>
          </div>

          {/* Card body */}
          <div className="px-7 py-7 flex flex-col gap-6">

            {/* ── BLOCO 1 — OPERAÇÃO ── */}
            {bloco === "operacao" && <>
              <div>
                <label className={labelCls}>{getEstruturaLabel(a, s)}</label>
                <div className="flex gap-3">
                  <BoolBtn valor={true}  atual={q.temEstruturaPropria} onChange={v => set("temEstruturaPropria", v)} />
                  <BoolBtn valor={false} atual={q.temEstruturaPropria} onChange={v => set("temEstruturaPropria", v)} />
                </div>
              </div>

              <div>
                <label className={labelCls}>Qual o percentual de área arrendada?</label>
                <RadioGroup opcoes={ARRENDADO_OPCOES} valor={q.percentualArrendado}
                  onChange={v => set("percentualArrendado", v)} />
              </div>

              {q.percentualArrendado !== null && q.percentualArrendado > 0 && (
                <div>
                  <label className={labelCls}>Quanto paga de arrendamento por hectare?</label>
                  {a === "gado" && (
                    <div className="flex gap-2 mb-3">
                      {(["sacas", "arrobas"] as const).map(u => (
                        <button key={u} type="button" onClick={() => set("arrendamentoUnidade", u)}
                          className={`flex-1 py-2 rounded-xl border text-sm font-heading font-bold transition-colors ${q.arrendamentoUnidade === u ? "bg-navy text-gold border-navy" : "border-navy/15 text-navy/60 bg-white hover:border-navy/40"}`}>
                          {u === "sacas" ? "Sacas de soja" : "Arrobas (@)"}
                        </button>
                      ))}
                    </div>
                  )}
                  <input className={inputCls} type="number" step="0.1"
                    placeholder={a === "gado"
                      ? `Qtd de ${q.arrendamentoUnidade === "arrobas" ? "arrobas (@)" : "sacas de soja"} por hectare`
                      : "Sacas de soja por hectare"}
                    value={q.arrendamentoValor}
                    onChange={e => set("arrendamentoValor", e.target.value)} />
                </div>
              )}

              <div>
                <label className={labelCls}>Quais operações são terceirizadas? (pode selecionar mais de uma)</label>
                <div className="flex flex-col gap-2">
                  {getOperacoesOpcoes(a, s).map(op => {
                    const ativo = q.operacoesTerceirizadas.includes(op.valor)
                    return (
                      <button key={op.valor} type="button" onClick={() => toggleOperacao(op.valor)}
                        className={`text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${ativo ? "bg-navy text-gold border-navy" : "border-navy/10 text-navy bg-white hover:border-navy/30"}`}>
                        {ativo ? "✓ " : ""}{op.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {a !== "gado" && (
                <div>
                  <label className={labelCls}>{getProducaoLabel(a)}</label>
                  <input className={inputCls} type="number" step="0.5"
                    placeholder={a === "cana" ? "Ex: 85" : a === "algodao" ? "Ex: 280" : "Ex: 62"}
                    value={q.producaoMedia} onChange={e => set("producaoMedia", e.target.value)} />
                </div>
              )}

              {a === "gado" && s !== "confinado" && <>
                <div>
                  <label className={labelCls}>Taxa de lotação atual da pastagem</label>
                  <RadioGroup opcoes={[
                    { valor: "lte08", label: "Menos de 0,8 UA/ha" },
                    { valor: "08_12", label: "0,8 a 1,2 UA/ha" },
                    { valor: "12_20", label: "1,2 a 2,0 UA/ha" },
                    { valor: "gte20", label: "Mais de 2,0 UA/ha" },
                  ]} valor={q.taxaLotacao} onChange={v => set("taxaLotacao", v)} />
                </div>
                <div>
                  <label className={labelCls}>Taxa de desfrute (% do rebanho vendido por ano)</label>
                  <RadioGroup opcoes={[
                    { valor: "lte40", label: "Menos de 40%" },
                    { valor: "40_55", label: "40% a 55%" },
                    { valor: "55_70", label: "55% a 70%" },
                    { valor: "gte70", label: "Mais de 70%" },
                  ]} valor={q.taxaDesfrute} onChange={v => set("taxaDesfrute", v)} />
                </div>
                <div>
                  <label className={labelCls}>Percentual de pastagem degradada</label>
                  <RadioGroup opcoes={[
                    { valor: "lte20", label: "Menos de 20%" },
                    { valor: "20_40", label: "20% a 40%" },
                    { valor: "40_60", label: "40% a 60%" },
                    { valor: "gte60", label: "Mais de 60%" },
                  ]} valor={q.pastageDegradada} onChange={v => set("pastageDegradada", v)} />
                </div>
                {s === "semi" && (
                  <div>
                    <label className={labelCls}>Quantos meses por ano os animais ficam no semi-confinamento?</label>
                    <RadioGroup opcoes={[
                      { valor: "lte2", label: "Menos de 2 meses" },
                      { valor: "2_4",  label: "2 a 4 meses" },
                      { valor: "4_6",  label: "4 a 6 meses" },
                      { valor: "gte6", label: "Mais de 6 meses" },
                    ]} valor={q.mesesSemiConf} onChange={v => set("mesesSemiConf", v)} />
                  </div>
                )}
              </>}

              {a === "gado" && s === "confinado" && <>
                <div>
                  <label className={labelCls}>GPD médio dos lotes no confinamento (kg/dia)</label>
                  <input className={inputCls} type="number" step="0.1" placeholder="Ex: 1.6"
                    value={q.gpdMedio} onChange={e => set("gpdMedio", e.target.value)} />
                </div>
                <div>
                  <label className={labelCls}>Média de dias de confinamento por lote</label>
                  <RadioGroup opcoes={[
                    { valor: "lte90",   label: "Menos de 90 dias" },
                    { valor: "90_120",  label: "90 a 120 dias" },
                    { valor: "120_150", label: "120 a 150 dias" },
                    { valor: "gte150",  label: "Mais de 150 dias" },
                  ]} valor={q.diasConfinamento} onChange={v => set("diasConfinamento", v)} />
                </div>
              </>}
            </>}

            {/* ── BLOCO 2 — CUSTOS ── */}
            {bloco === "custos" && <>
              {a === "gado" && s === "confinado" ? <>
                <div>
                  <label className={labelCls}>Conversão alimentar média (kg de ração por kg de ganho)</label>
                  <RadioGroup opcoes={[
                    { valor: "lte6", label: "Até 6:1 — muito eficiente" }, { valor: "6_7", label: "6 a 7:1" },
                    { valor: "7_8", label: "7 a 8:1" }, { valor: "8_9", label: "8 a 9:1" },
                    { valor: "gte9", label: "Acima de 9:1" },
                  ]} valor={q.conversaoAlimentar} onChange={v => set("conversaoAlimentar", v)} />
                </div>
                <div>
                  <label className={labelCls}>Custo da dieta por arroba produzida (R$/@)</label>
                  <RadioGroup opcoes={[
                    { valor: "lte90", label: "Até R$ 90/@" }, { valor: "90_110", label: "R$ 90 a R$ 110/@" },
                    { valor: "110_130", label: "R$ 110 a R$ 130/@" }, { valor: "130_150", label: "R$ 130 a R$ 150/@" },
                    { valor: "gte150", label: "Acima de R$ 150/@" },
                  ]} valor={q.custoDietaArroba} onChange={v => set("custoDietaArroba", v)} />
                </div>
              </> : (
                <div>
                  <label className={labelCls}>{getCustoInsumoLabel(a, s)}</label>
                  <RadioGroup opcoes={getCustoInsumoOpcoes(a, s)} valor={q.custoInsumos}
                    onChange={v => set("custoInsumos", v)} />
                </div>
              )}

              <div>
                <label className={labelCls}>Produtividade de mão de obra (hectares por colaborador)</label>
                <RadioGroup opcoes={HA_TRABALHADOR_OPCOES} valor={q.hectaresPorTrabalhador}
                  onChange={v => set("hectaresPorTrabalhador", v)} />
              </div>

              <div>
                <label className={labelCls}>{getTravaLabel(a)}</label>
                <div className="flex gap-3">
                  <BoolBtn valor={true}  atual={q.travaComercializacao} onChange={v => set("travaComercializacao", v)} />
                  <BoolBtn valor={false} atual={q.travaComercializacao} onChange={v => set("travaComercializacao", v)} />
                </div>
              </div>

              <div>
                <label className={labelCls}>{getMercadoLabel(a)}</label>
                <div className="flex gap-3">
                  <BoolBtn valor={true}  atual={q.boaLeituraMercado} onChange={v => set("boaLeituraMercado", v)} />
                  <BoolBtn valor={false} atual={q.boaLeituraMercado} onChange={v => set("boaLeituraMercado", v)} />
                </div>
              </div>
            </>}

            {/* ── BLOCO 3 — FINANCEIRO ── */}
            {bloco === "financeiro" && <>
              <div>
                <label className={labelCls}>{getFrustracaoLabel(a)}</label>
                <div className="flex flex-col gap-2">
                  {getFrustracaoOpcoes(a).map((op, i) => (
                    <button key={i} type="button"
                      onClick={() => { set("frustracaoSafraIdx", i); if (i === 0) set("sacasPerdidas", "") }}
                      className={`text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${q.frustracaoSafraIdx === i ? "bg-navy text-gold border-navy" : "border-navy/10 text-navy bg-white hover:border-navy/30"}`}>
                      {op.label}
                    </button>
                  ))}
                </div>
              </div>

              {q.frustracaoSafraIdx !== null && q.frustracaoSafraIdx > 0 && (
                <div>
                  <label className={labelCls}>
                    Em média, quantas <strong>{getPerdaUnidade(a)}</strong> você DEIXOU de produzir nos anos afetados?
                  </label>
                  <input className={inputCls} type="number" min="0" step="1"
                    placeholder={`Ex: ${a === "cana" ? "20" : a === "gado" ? "50" : "8"}`}
                    value={q.sacasPerdidas}
                    onChange={e => set("sacasPerdidas", e.target.value.replace(/[.,]/g, ""))} />
                </div>
              )}

              <div>
                <label className={labelCls}>Qual o percentual do custo de produção financiado com custeio bancário?</label>
                <RadioGroup opcoes={CUSTEIO_OPCOES} valor={q.percentualCusteio}
                  onChange={v => set("percentualCusteio", v)} />
              </div>

              <div>
                <label className={labelCls}>Nos últimos 3 anos, a captação de recursos financeiros (custeio):</label>
                <RadioGroup opcoes={CAPTACOES_OPCOES} valor={q.captacoes}
                  onChange={v => set("captacoes", v)} />
              </div>
            </>}

            {/* ── BLOCO 5 — ECOSSISTEMA ── */}
            {bloco === "ecossistema" && <>
              <div>
                <label className={labelCls}>Quais profissionais ou empresas você já contratou ou contrata regularmente? (pode selecionar mais de um)</label>
                <div className="flex flex-col gap-2">
                  {(Object.entries(PROF_LABELS) as [string, string][]).map(([id, label]) => {
                    const ativo = q.profissionais.includes(id)
                    return (
                      <button key={id} type="button" onClick={() => toggleProfissional(id)}
                        className={`text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${ativo ? "bg-navy text-gold border-navy" : "border-navy/10 text-navy bg-white hover:border-navy/30"}`}>
                        {ativo ? "✓ " : ""}{label}
                      </button>
                    )
                  })}
                </div>
                {q.profissionais.length === 0 && (
                  <p className="text-navy/40 text-xs mt-3 leading-relaxed">Não há problema em não ter nenhum — isso é parte do diagnóstico.</p>
                )}
              </div>

              {q.profissionais.length > 0 && (
                <div>
                  <label className={labelCls}>De 0 a 10, como você avalia a satisfação com cada um deles?</label>
                  <div className="flex flex-col gap-5 mt-1">
                    {q.profissionais.map(id => {
                      const val = q.satisfacaoProfissionais[id] ?? 5
                      return (
                        <div key={id}>
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-medium text-navy/70">{PROF_LABELS[id]}</span>
                            <span className="text-xs font-black font-heading text-navy w-5 text-right">{val}</span>
                          </div>
                          <input
                            type="range" min={0} max={10} step={1}
                            value={val}
                            onChange={e => setSatisfacao(id, Number(e.target.value))}
                            className="w-full accent-[#C9A227] cursor-pointer"
                          />
                          <div className="flex justify-between text-[10px] text-navy/30 mt-0.5">
                            <span>0 — Muito insatisfeito</span>
                            <span>10 — Excelente</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {q.profissionais.length > 1 && (
                <div>
                  <label className={labelCls}>Esses profissionais já sentaram juntos para alinhar estratégias sobre a sua fazenda?</label>
                  <div className="flex gap-3">
                    <BoolBtn valor={true}  atual={q.profissionaisAlinhados} onChange={v => set("profissionaisAlinhados", v)} />
                    <BoolBtn valor={false} atual={q.profissionaisAlinhados} onChange={v => set("profissionaisAlinhados", v)} />
                  </div>
                </div>
              )}

              <div>
                <label className={labelCls}>Se todos os seus assessores trabalhassem de forma integrada e alinhada à sua fazenda, como você se sentiria?</label>
                <div className="flex flex-col gap-2">
                  {[
                    { valor: "me_sentiria_mais_seguro",       label: "Me sentiria muito mais seguro nas decisões" },
                    { valor: "olharia_com_desconfianca",      label: "Olharia com desconfiança — prefiro decidir sozinho" },
                    { valor: "nao_faria_diferenca",           label: "Não faria muita diferença no meu dia a dia" },
                  ].map(op => (
                    <button key={op.valor} type="button" onClick={() => set("sentimentoAlinhamento", op.valor)}
                      className={`text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${q.sentimentoAlinhamento === op.valor ? "bg-navy text-gold border-navy" : "border-navy/10 text-navy bg-white hover:border-navy/30"}`}>
                      {op.label}
                    </button>
                  ))}
                </div>
              </div>
            </>}

            {/* ── BLOCO 4 — GESTÃO ── */}
            {bloco === "gestao" && <>
              <div>
                <label className={labelCls}>Como é o uso de software de gestão na fazenda?</label>
                <RadioGroup opcoes={SOFTWARE_GESTAO_OPCOES} valor={q.usaSoftwareGestao}
                  onChange={v => set("usaSoftwareGestao", v)} />
              </div>

              <div>
                <label className={labelCls}>{getSacaLabel(a)}</label>
                <div className="flex justify-between items-center mb-2 mt-3">
                  <span className="text-xs text-navy/50">Grau de domínio</span>
                  <span className="text-sm font-black font-heading text-navy w-6 text-right">
                    {q.sabeCustoPorUnidade ?? "—"}
                  </span>
                </div>
                <input
                  type="range" min={0} max={10} step={1}
                  value={q.sabeCustoPorUnidade ?? 0}
                  onChange={e => set("sabeCustoPorUnidade", Number(e.target.value))}
                  className="w-full accent-[#C9A227] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-navy/30 mt-1">
                  <span>0 — Não sei</span>
                  <span>10 — Sei exatamente</span>
                </div>
              </div>

              <div>
                <label className={labelCls}>Tem clareza de todas as despesas envolvidas na fazenda?</label>
                <div className="flex justify-between items-center mb-2 mt-3">
                  <span className="text-xs text-navy/50">Grau de clareza</span>
                  <span className="text-sm font-black font-heading text-navy w-6 text-right">
                    {q.clarezaCustos ?? "—"}
                  </span>
                </div>
                <input
                  type="range" min={0} max={10} step={1}
                  value={q.clarezaCustos ?? 0}
                  onChange={e => set("clarezaCustos", Number(e.target.value))}
                  className="w-full accent-[#C9A227] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-navy/30 mt-1">
                  <span>0 — Nenhuma</span>
                  <span>10 — Total</span>
                </div>
              </div>

              <div>
                <label className={labelCls}>Suas decisões de gestão são baseadas principalmente em:</label>
                <RadioGroup opcoes={BASE_DECISOES_OPCOES} valor={q.baseDecisoes}
                  onChange={v => set("baseDecisoes", v)} />
              </div>

              <div>
                <label className={labelCls}>Realiza reunião de fechamento de safra com análise dos resultados?</label>
                <div className="flex gap-3">
                  <BoolBtn valor={true}  atual={q.reuniaoFechamento} onChange={v => set("reuniaoFechamento", v)} />
                  <BoolBtn valor={false} atual={q.reuniaoFechamento} onChange={v => set("reuniaoFechamento", v)} />
                </div>
              </div>
            </>}

            {/* Error + CTA */}
            {erro && (
              <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                {erro}
              </div>
            )}

            <button
              onClick={avancarBloco}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 transition-colors disabled:opacity-60 shadow-md shadow-black/10"
            >
              {loading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Processando...</>
                : bloco === "ecossistema"
                  ? <>Receber meu diagnóstico <ArrowRight className="w-4 h-4" /></>
                  : <>Próximo bloco <ArrowRight className="w-4 h-4" /></>
              }
            </button>

            {bloco === "ecossistema" && (
              <p className="text-center text-navy/40 text-xs">
                O diagnóstico será enviado para <strong>{lead.email}</strong>
              </p>
            )}
          </div>
        </div>

        {/* Back link */}
        {blocoIdx > 0 && (
          <button
            onClick={() => { setBloco(BLOCOS[blocoIdx - 1].id); setErro(""); window.scrollTo(0, 0) }}
            className="mt-4 text-white/30 text-xs hover:text-white/50 transition-colors block text-center w-full"
          >
            ← Bloco anterior
          </button>
        )}
      </div>
    </div>
  )
}
