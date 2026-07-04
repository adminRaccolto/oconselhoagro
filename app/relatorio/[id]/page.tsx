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

function nivelCor(nivel: string) {
  if (nivel === "BOM") return { bg: "bg-emerald-500", text: "text-emerald-600", ring: "ring-emerald-400" }
  if (nivel === "MÉDIO") return { bg: "bg-amber-500", text: "text-amber-600", ring: "ring-amber-400" }
  return { bg: "bg-red-500", text: "text-red-600", ring: "ring-red-400" }
}

function ScoreBar({ score, max = 25 }: { score: number; max?: number }) {
  const pct = Math.round((score / max) * 100)
  const col = pct >= 75 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-red-500"
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 rounded-full bg-navy/10 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${col}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-bold tabular-nums text-navy/70 w-12 text-right">{score}/{max}</span>
    </div>
  )
}

function BlocoCard({
  numero, titulo, score, texto, recomendacoes,
}: {
  numero: number; titulo: string; score: number
  texto: string; recomendacoes: string[]
}) {
  return (
    <div className="rounded-2xl border border-navy/10 overflow-hidden">
      <div className="bg-navy px-6 py-4 flex items-center gap-4">
        <div className="w-8 h-8 rounded-full bg-gold/20 border border-gold/40 flex items-center justify-center text-gold font-black text-sm shrink-0">
          {numero}
        </div>
        <span className="text-white font-heading font-bold text-sm flex-1">{titulo}</span>
        <ScoreBar score={score} />
      </div>
      <div className="px-6 py-5 bg-white">
        <p className="text-sm text-navy/75 leading-relaxed mb-5">{texto}</p>
        <div>
          <p className="text-[10px] font-heading font-bold tracking-[0.15em] uppercase text-gold mb-3">
            Recomendações prioritárias
          </p>
          <div className="flex flex-col gap-2">
            {recomendacoes.map((r, i) => (
              <div key={i} className="flex gap-3 items-start">
                <div className="w-5 h-5 rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center text-[10px] font-black text-gold shrink-0 mt-0.5">
                  {i + 1}
                </div>
                <p className="text-sm text-navy/80 leading-snug">{r}</p>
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
  const cor = nivelCor(nivel)

  const b1 = analisarB1(form as FormSnapshot, scores.b1)
  const b2 = analisarB2(form as FormSnapshot, scores.b2)
  const b3 = analisarB3(form as FormSnapshot, scores.b3)
  const b4 = analisarB4(form as FormSnapshot, scores.b4)

  const nomeDisplay = form.nome?.split(" ")[0] ?? "Produtor"
  const atividadeLabel = ATIVIDADE_LABEL[form.atividade ?? ""] ?? form.atividade
  const sistemaLabel = form.sistemaGado ? SISTEMA_LABEL[form.sistemaGado] : null
  const dataFormatada = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })

  return (
    <div className="min-h-screen bg-[#0d2744] print:bg-white">

      {/* ── Barra superior ── */}
      <div className="print:hidden sticky top-0 z-50 bg-[#0a1f38]/90 backdrop-blur border-b border-white/10 px-6 py-3 flex items-center gap-4">
        <Link href="/" className="shrink-0">
          <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={140} height={30} className="h-7 w-auto" />
        </Link>
        <span className="text-white/40 text-xs hidden sm:block">Diagnóstico de Posicionamento Gerencial</span>
        <div className="ml-auto">
          <PrintButton />
        </div>
      </div>

      {/* ── Relatório ── */}
      <div className="max-w-3xl mx-auto px-4 py-10 print:py-0 print:px-0 print:max-w-full">
        <div id="relatorio" className="bg-white rounded-2xl overflow-hidden shadow-2xl print:rounded-none print:shadow-none">

          {/* HEADER */}
          <div className="bg-navy px-8 py-8 relative overflow-hidden print:px-6 print:py-6">
            <div className="absolute inset-0 pointer-events-none" style={{
              background: "radial-gradient(ellipse at 80% 0%, rgba(201,162,39,.18) 0%, transparent 60%)"
            }} />

            {/* Logos */}
            <div className="relative flex items-center gap-4 mb-8">
              <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={160} height={34} className="h-8 w-auto" />
              <div className="w-px h-10 bg-white/20 mx-1" />
              <div className="flex flex-col gap-0.5">
                <span className="text-[8px] font-heading font-bold tracking-[0.15em] uppercase text-white/35">Um produto</span>
                <Image src="/logos/Comp_Br.png" alt="Raccolto" width={100} height={26} className="h-5 w-auto" />
              </div>
              {/* Nível */}
              <div className={`ml-auto px-4 py-1.5 rounded-full border text-[11px] font-black tracking-widest uppercase ${cor.text} border-current bg-white/5`}>
                Nível {nivel}
              </div>
            </div>

            {/* Título */}
            <div className="relative">
              <h1 className="text-2xl sm:text-3xl font-heading font-black text-white mb-2 leading-tight">
                Diagnóstico de Posicionamento Gerencial
              </h1>
              <p className="text-white/50 text-sm">
                {atividadeLabel}{sistemaLabel ? ` · ${sistemaLabel}` : ""}
                {form.nome ? ` · ${form.nome}` : ""}
              </p>
              <p className="text-gold/70 text-xs font-heading font-bold tracking-widest uppercase mt-3">
                {dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1)}
              </p>
            </div>
          </div>

          {/* SCORE GERAL */}
          <div className="grid grid-cols-5 border-b border-navy/10">
            {[
              { label: "Operação", val: scores.b1 },
              { label: "Custos", val: scores.b2 },
              { label: "Financeiro", val: scores.b3 },
              { label: "Gestão", val: scores.b4 },
            ].map(({ label, val }) => (
              <div key={label} className="px-4 py-5 border-r border-navy/10 last:border-r-0">
                <p className="text-[9px] font-heading font-bold tracking-widest uppercase text-navy/40 mb-1">{label}</p>
                <p className="text-xl font-black tabular-nums text-navy">{val}<span className="text-xs font-normal text-navy/30">/25</span></p>
              </div>
            ))}
            <div className="px-4 py-5 bg-navy/4">
              <p className="text-[9px] font-heading font-bold tracking-widest uppercase text-navy/40 mb-1">Total</p>
              <p className={`text-xl font-black tabular-nums ${cor.text}`}>
                {scores.total}<span className="text-xs font-normal text-navy/30">/100</span>
              </p>
            </div>
          </div>

          {/* CTA INSCRIÇÃO — TOPO */}
          <div className="px-8 py-5 bg-gold/10 border-b border-gold/20 flex flex-col sm:flex-row sm:items-center gap-4 print:hidden">
            <div className="flex-1">
              <p className="text-xs font-heading font-bold tracking-widest uppercase text-gold/80 mb-0.5">Quer resolver isso?</p>
              <p className="text-sm text-navy/80 font-medium leading-snug">
                O Conselho Agro é o próximo passo — especialistas dedicados ao seu negócio rural.
              </p>
            </div>
            <Link
              href={`/inscricao/${id}`}
              className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gold text-navy font-heading font-black text-xs tracking-wide uppercase hover:bg-yellow-400 transition-colors shadow-sm"
            >
              Me inscrever
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </Link>
          </div>

          {/* INTRODUÇÃO PERSONALIZADA */}
          <div className="px-8 py-7 bg-[#f5f8fc] border-b border-navy/10 print:px-6">
            <p className="text-sm text-navy/80 leading-relaxed">
              {nomeDisplay}, este diagnóstico avaliou sua operação em <strong className="text-navy">quatro dimensões</strong> estratégicas:
              estrutura operacional, gestão de custos e comercialização, saúde financeira e maturidade gerencial.
              Seu resultado <span className={`font-bold ${cor.text}`}>Nível {nivel} ({scores.total}/100)</span> indica{" "}
              {nivel === "BOM"
                ? "uma operação bem estruturada, com pontos de excelência que podem ser escalados com apoio especializado."
                : nivel === "MÉDIO"
                ? "uma operação com fundamentos, mas com gargalos que, se endereçados, podem elevar significativamente sua margem e competitividade."
                : "oportunidades de melhoria estrutural relevantes. Um conselho especializado pode acelerar a transformação desse cenário."}
            </p>
          </div>

          {/* BLOCOS DE ANÁLISE */}
          <div className="px-8 py-7 flex flex-col gap-5 print:px-6">
            <BlocoCard numero={1} titulo="Operação & Produção"       score={scores.b1} texto={b1.texto} recomendacoes={b1.recomendacoes} />
            <BlocoCard numero={2} titulo="Custos & Comercialização"  score={scores.b2} texto={b2.texto} recomendacoes={b2.recomendacoes} />
            <BlocoCard numero={3} titulo="Financeiro"                score={scores.b3} texto={b3.texto} recomendacoes={b3.recomendacoes} />
            <BlocoCard numero={4} titulo="Gestão"                    score={scores.b4} texto={b4.texto} recomendacoes={b4.recomendacoes} />
          </div>

          {/* CTA INSCRIÇÃO — RODAPÉ */}
          <div className="bg-navy px-8 py-10 text-center print:hidden">
            <p className="text-gold text-[10px] font-heading font-bold tracking-[0.2em] uppercase mb-3">Próximo passo</p>
            <h2 className="text-white font-heading font-black text-xl sm:text-2xl mb-3 leading-tight">
              O Conselho Agro foi criado para resolver exatamente isso
            </h2>
            <p className="text-white/55 text-sm max-w-md mx-auto leading-relaxed mb-7">
              Um conselho de especialistas dedicado ao seu negócio rural — financeiro, jurídico, comercial, sucessório e operacional — trabalhando integrados, com visão estratégica de longo prazo.
            </p>
            <Link
              href={`/inscricao/${id}`}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 transition-colors shadow-lg shadow-black/20"
            >
              Me inscrever no Conselho Agro
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </Link>
            <p className="text-white/25 text-xs mt-4 font-heading tracking-wide">Vagas avaliadas individualmente · Suas informações do diagnóstico são carregadas automaticamente</p>
          </div>

          {/* RODAPÉ PRINT */}
          <div className="hidden print:flex items-center justify-between px-6 py-4 bg-navy">
            <p className="text-white/40 text-xs">O Conselho Agro · Diagnóstico de Posicionamento Gerencial · {dataFormatada}</p>
            <p className="text-white/40 text-xs">Um produto Raccolto · oconselhoagro.com.br</p>
          </div>
        </div>
      </div>
    </div>
  )
}
