import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { decodeRelatorio } from "@/lib/diagnostico-codec"
import {
  computeScores,
  analisarB1, analisarB2, analisarB3, analisarB4,
  type FormSnapshot,
} from "@/lib/diagnostico-score"
import { PrintButton } from "./PrintButton"

export const dynamic = "force-dynamic"

const ATIVIDADE_LABEL: Record<string, string> = {
  soja: "Soja", milho: "Milho", algodao: "Algodão",
  cana: "Cana-de-Açúcar", gado: "Pecuária", outro: "Outra",
}
const SISTEMA_LABEL: Record<string, string> = {
  pasto: "Boi a Pasto", semi: "Semi-confinado", confinado: "Confinamento",
}

function nivelConfig(nivel: string) {
  if (nivel === "BOM")   return { color: "#15803d", label: "Bom",    textCls: "text-emerald-700", bgCls: "bg-emerald-50",  borderCls: "border-emerald-200" }
  if (nivel === "MÉDIO") return { color: "#d97706", label: "Médio",  textCls: "text-amber-700",   bgCls: "bg-amber-50",    borderCls: "border-amber-200"   }
  return                        { color: "#dc2626", label: "Atenção", textCls: "text-red-700",     bgCls: "bg-red-50",     borderCls: "border-red-200"      }
}

function scoreColor(pct: number) {
  if (pct >= 75) return "#15803d"
  if (pct >= 50) return "#d97706"
  return "#dc2626"
}

function scoreLabelShort(pct: number) {
  if (pct >= 75) return "Bom"
  if (pct >= 50) return "Atenção"
  return "Crítico"
}

function ScoreGauge({ score, nivel }: { score: number; nivel: string }) {
  const r = 64
  const circ = +(2 * Math.PI * r).toFixed(2)
  const offset = +(circ * (1 - score / 100)).toFixed(2)
  const { color, label } = nivelConfig(nivel)
  return (
    <svg width="170" height="170" viewBox="0 0 170 170" aria-label={`Pontuação ${score} de 100 — ${label}`}>
      <circle cx="85" cy="85" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="9" />
      <circle
        cx="85" cy="85" r={r}
        fill="none"
        stroke={color}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform="rotate(-90 85 85)"
      />
      <text x="85" y="76" textAnchor="middle" fill="white"
        fontSize="36" fontWeight="900" fontFamily="Arial, sans-serif" style={{ fontVariantNumeric: "tabular-nums" }}>
        {score}
      </text>
      <text x="85" y="94" textAnchor="middle" fill="rgba(255,255,255,0.35)"
        fontSize="10.5" fontFamily="Arial, sans-serif">
        de 100 pontos
      </text>
      <text x="85" y="113" textAnchor="middle" fill={color}
        fontSize="10" fontWeight="800" fontFamily="Arial, sans-serif" letterSpacing="1.5">
        {label.toUpperCase()}
      </text>
    </svg>
  )
}

function BlocoMiniBar({ label, score }: { label: string; score: number }) {
  const pct = Math.round(score / 25 * 100)
  const col = scoreColor(pct)
  return (
    <div className="flex items-center gap-3">
      <span className="text-[11px] text-white/45 w-20 shrink-0 leading-none">{label}</span>
      <div className="flex-1 h-[3px] rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: col }} />
      </div>
      <span className="text-xs tabular-nums w-8 text-right shrink-0 font-bold" style={{ color: col }}>{score}</span>
    </div>
  )
}

function BlocoCard({
  numero, titulo, score, texto, recomendacoes,
}: {
  numero: number; titulo: string; score: number
  texto: string; recomendacoes: string[]
}) {
  const pct = Math.round(score / 25 * 100)
  const col  = scoreColor(pct)
  const lbl  = scoreLabelShort(pct)

  return (
    <div className="rounded-2xl overflow-hidden border border-navy/8 shadow-sm shadow-black/5 print:border print:border-navy/15">
      {/* Card header */}
      <div className="bg-navy px-6 py-4 flex items-center gap-4">
        {/* Bloco number */}
        <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-black text-sm"
          style={{ background: `${col}22`, border: `1.5px solid ${col}66`, color: col }}>
          {numero}
        </div>
        {/* Title */}
        <span className="text-white font-heading font-bold text-[15px] flex-1 leading-tight">{titulo}</span>
        {/* Score + badge */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            {/* Mini arc */}
            <svg width="34" height="34" viewBox="0 0 34 34">
              <circle cx="17" cy="17" r="13" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3.5" />
              <circle cx="17" cy="17" r="13" fill="none" stroke={col} strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={+(2 * Math.PI * 13).toFixed(2)}
                strokeDashoffset={+(2 * Math.PI * 13 * (1 - pct / 100)).toFixed(2)}
                transform="rotate(-90 17 17)" />
              <text x="17" y="21" textAnchor="middle" fill="white"
                fontSize="9.5" fontWeight="900" fontFamily="Arial, sans-serif">{score}</text>
            </svg>
            <div className="text-right">
              <div className="text-[10px] text-white/35 leading-none">/ 25</div>
            </div>
          </div>
          <span className="text-[10px] font-black tracking-wider uppercase px-2.5 py-1 rounded-full"
            style={{ color: col, background: `${col}18`, border: `1px solid ${col}40` }}>
            {lbl}
          </span>
        </div>
      </div>

      {/* Card body */}
      <div className="bg-white px-6 py-5">
        {/* Severity stripe */}
        <div className="mb-4 h-0.5 rounded-full" style={{ background: `linear-gradient(90deg, ${col} 0%, transparent 100%)`, opacity: 0.35 }} />

        <p className="text-sm text-navy/75 leading-[1.85] mb-5" style={{ maxWidth: "62ch", whiteSpace: "pre-line" }}>
          {texto.replace(/\\n/g, "\n")}
        </p>

        <div className="border-t border-navy/6 pt-4">
          <p className="text-[9.5px] font-heading font-black tracking-[0.18em] uppercase text-gold mb-3">
            Recomendações prioritárias
          </p>
          <div className="flex flex-col gap-3">
            {recomendacoes.map((r, i) => (
              <div key={i} className="flex gap-3 items-start">
                <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black shrink-0 mt-0.5"
                  style={{ background: "#c9a22718", border: "1px solid #c9a22740", color: "#c9a227" }}>
                  {i + 1}
                </div>
                <p className="text-[13.5px] text-navy/80 leading-snug">{r}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default async function RelatorioPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const form = decodeRelatorio(id)
  if (!form) notFound()

  const scores = computeScores(form as FormSnapshot)
  const { nivel } = scores
  const { textCls, bgCls, borderCls } = nivelConfig(nivel)

  const b1 = analisarB1(form as FormSnapshot, scores.b1)
  const b2 = analisarB2(form as FormSnapshot, scores.b2)
  const b3 = analisarB3(form as FormSnapshot, scores.b3)
  const b4 = analisarB4(form as FormSnapshot, scores.b4)

  const nomeDisplay   = form.nome?.split(" ")[0] ?? "Produtor"
  const atividadeLabel = ATIVIDADE_LABEL[form.atividade ?? ""] ?? form.atividade
  const sistemaLabel   = form.sistemaGado ? SISTEMA_LABEL[form.sistemaGado] : null
  const dataFormatada  = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })

  return (
    <div className="min-h-screen bg-[#eef2f7] print:bg-white">

      {/* ── Sticky nav ── */}
      <div className="print:hidden sticky top-0 z-50 bg-[#0a1f38]/95 backdrop-blur border-b border-white/8 px-5 py-3 flex items-center gap-4">
        <Link href="/" className="shrink-0">
          <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={130} height={28} className="h-7 w-auto" />
        </Link>
        <span className="text-white/30 text-xs hidden sm:block">Diagnóstico de Posicionamento Gerencial</span>
        <div className="ml-auto"><PrintButton /></div>
      </div>

      {/* ── Hero header ── */}
      <div className="bg-[#0d2744] print:bg-[#0d2744]">
        <div className="max-w-4xl mx-auto px-5 pt-10 pb-8">

          {/* Logo + meta — print only */}
          <div className="hidden print:flex items-center gap-3 mb-8">
            <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={140} height={30} className="h-7 w-auto" />
            <span className="text-white/30 text-xs ml-auto">{dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1)}</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-8">

            {/* Left — context */}
            <div className="flex-1 min-w-0">
              <p className="text-gold text-[10px] font-heading font-black tracking-[0.22em] uppercase mb-3">
                O Conselho Agro &nbsp;·&nbsp; Diagnóstico Gerencial
              </p>
              <h1 className="text-white font-heading font-black text-2xl sm:text-[28px] leading-tight mb-2 text-balance">
                {nomeDisplay}, este é o diagnóstico da sua propriedade
              </h1>
              <p className="text-white/40 text-sm leading-relaxed mb-5">
                {atividadeLabel}{sistemaLabel ? ` · ${sistemaLabel}` : ""}
                {" "}·{" "}
                {dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1)}
              </p>

              {/* Bloco mini bars */}
              <div className="flex flex-col gap-2.5 max-w-xs">
                <BlocoMiniBar label="Operação" score={scores.b1} />
                <BlocoMiniBar label="Custos" score={scores.b2} />
                <BlocoMiniBar label="Financeiro" score={scores.b3} />
                <BlocoMiniBar label="Gestão" score={scores.b4} />
              </div>
            </div>

            {/* Right — gauge */}
            <div className="flex flex-col items-center gap-3 shrink-0">
              <ScoreGauge score={scores.total} nivel={nivel} />
              <span className={`text-[11px] font-black tracking-[0.15em] uppercase px-4 py-1.5 rounded-full border ${textCls} ${bgCls} ${borderCls} print:border`}>
                Nível {nivelConfig(nivel).label}
              </span>
            </div>
          </div>
        </div>

        {/* Gold divider */}
        <div className="h-[3px]" style={{ background: "linear-gradient(90deg, transparent 0%, #c9a227 20%, #e8c84a 50%, #c9a227 80%, transparent 100%)" }} />
      </div>

      {/* ── Body ── */}
      <div className="max-w-4xl mx-auto px-4 py-8 print:py-0 print:px-0 print:max-w-full">

        {/* CTA topo */}
        <div className="print:hidden mb-6 rounded-2xl overflow-hidden border border-gold/20 bg-white/80">
          <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <p className="text-[10px] font-heading font-black tracking-[0.18em] uppercase text-gold mb-0.5">Próximo passo</p>
              <p className="text-sm text-navy/80 leading-snug">
                O Conselho Agro foi criado para endereçar exatamente os pontos deste diagnóstico.
              </p>
            </div>
            <Link href={`/inscricao/${id}`}
              className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gold text-navy font-heading font-black text-xs tracking-wide uppercase hover:bg-yellow-400 transition-colors shadow-sm">
              Me inscrever
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </Link>
          </div>
        </div>

        {/* Intro */}
        <div className="bg-white rounded-2xl px-6 py-5 mb-5 border border-navy/6 shadow-sm shadow-black/4 print:border print:border-navy/15 print:shadow-none">
          <p className="text-sm text-navy/75 leading-[1.9]">
            {nomeDisplay}, esta análise avaliou sua operação em <strong className="text-navy">quatro dimensões estratégicas</strong>:
            estrutura operacional, gestão de custos e comercialização, saúde financeira e maturidade gerencial.
            Seu resultado <strong className={textCls}>Nível {nivelConfig(nivel).label} ({scores.total}/100)</strong> indica{" "}
            {nivel === "BOM"
              ? "uma operação bem estruturada, com pontos de excelência que podem ser escalados com apoio especializado."
              : nivel === "MÉDIO"
              ? "uma operação com fundamentos sólidos, mas com gargalos que — uma vez endereçados — podem elevar significativamente sua margem e competitividade."
              : "oportunidades de melhoria estrutural relevantes em múltiplas frentes. Um conselho especializado pode acelerar essa transformação."}
          </p>
        </div>

        {/* Blocos */}
        <div className="flex flex-col gap-4 print:gap-6">
          <BlocoCard numero={1} titulo="Operação & Produção"      score={scores.b1} texto={b1.texto} recomendacoes={b1.recomendacoes} />
          <BlocoCard numero={2} titulo="Custos & Comercialização" score={scores.b2} texto={b2.texto} recomendacoes={b2.recomendacoes} />
          <BlocoCard numero={3} titulo="Financeiro"               score={scores.b3} texto={b3.texto} recomendacoes={b3.recomendacoes} />
          <BlocoCard numero={4} titulo="Gestão"                   score={scores.b4} texto={b4.texto} recomendacoes={b4.recomendacoes} />
        </div>

        {/* CTA rodapé */}
        <div className="print:hidden mt-8 rounded-2xl overflow-hidden bg-[#0d2744] text-center px-8 py-10">
          <p className="text-gold text-[10px] font-heading font-black tracking-[0.22em] uppercase mb-3">Próximo passo</p>
          <h2 className="text-white font-heading font-black text-xl sm:text-2xl mb-3 leading-tight text-balance">
            O Conselho Agro foi criado para resolver exatamente isso
          </h2>
          <p className="text-white/50 text-sm max-w-md mx-auto leading-relaxed mb-7">
            Um conselho de especialistas dedicado ao seu negócio rural — financeiro, jurídico, comercial, sucessório
            e operacional — trabalhando integrados, com visão estratégica de longo prazo.
          </p>
          <Link href={`/inscricao/${id}`}
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 transition-colors shadow-lg shadow-black/20">
            Me inscrever no Conselho Agro
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </Link>
          <p className="text-white/20 text-xs mt-4 font-heading tracking-wide">
            Vagas avaliadas individualmente · Informações do diagnóstico carregadas automaticamente
          </p>
        </div>

        {/* Print footer */}
        <div className="hidden print:flex items-center justify-between pt-8 border-t border-navy/10 mt-8">
          <p className="text-navy/35 text-xs">O Conselho Agro · Diagnóstico de Posicionamento Gerencial · {dataFormatada}</p>
          <p className="text-navy/35 text-xs">oconselhoagro.com.br</p>
        </div>
      </div>
    </div>
  )
}
