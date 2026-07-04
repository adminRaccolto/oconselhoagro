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
  if (nivel === "BOM")   return { color: "#15803d", bg: "#15803d18", border: "#15803d50", label: "Bom"    }
  if (nivel === "MÉDIO") return { color: "#d97706", bg: "#d9770618", border: "#d9770650", label: "Médio"  }
  return                        { color: "#dc2626", bg: "#dc262618", border: "#dc262650", label: "Atenção" }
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

// ──────────────────────────────────────────────────
// Radar Chart — 4 eixos com dados reais
// ──────────────────────────────────────────────────
function RadarChart({
  b1, b2, b3, b4,
}: { b1: number; b2: number; b3: number; b4: number }) {
  const cx = 130, cy = 118, maxR = 76

  // Normaliza 0→1
  const n = [b1 / 25, b2 / 25, b3 / 25, b4 / 25]

  // Vértices do polígono de dados (topo, direita, baixo, esquerda)
  const vx = [cx,                    cx + maxR * n[1], cx,                    cx - maxR * n[3]]
  const vy = [cy - maxR * n[0],      cy,               cy + maxR * n[2],      cy             ]

  const pt = (i: number) => `${vx[i].toFixed(1)},${vy[i].toFixed(1)}`
  const dataPath = `M ${pt(0)} L ${pt(1)} L ${pt(2)} L ${pt(3)} Z`

  // Grid (diamante) em 3 níveis
  const grid = (s: number) => {
    const r = (maxR * s).toFixed(1)
    return `M ${cx},${(cy - maxR * s).toFixed(1)} L ${(cx + maxR * s).toFixed(1)},${cy} L ${cx},${(cy + maxR * s).toFixed(1)} L ${(cx - maxR * s).toFixed(1)},${cy} Z`
  }

  const col = [scoreColor(b1 / 25 * 100), scoreColor(b2 / 25 * 100), scoreColor(b3 / 25 * 100), scoreColor(b4 / 25 * 100)]
  const labels = ["OPERAÇÃO", "CUSTOS", "FINANCEIRO", "GESTÃO"]
  const scores = [b1, b2, b3, b4]

  return (
    <svg
      viewBox="0 0 260 238"
      width="100%"
      style={{ maxWidth: 300, display: "block" }}
      aria-label="Radar de pontuação por dimensão gerencial"
    >
      {/* Grid rings */}
      {[0.33, 0.66, 1].map((s, i) => (
        <path key={i} d={grid(s)} fill="none"
          stroke={s === 1 ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)"}
          strokeWidth={s === 1 ? 1.5 : 1}
          strokeDasharray={s < 1 ? "3 4" : undefined} />
      ))}

      {/* Eixos */}
      <line x1={cx} y1={cy} x2={cx} y2={cy - maxR} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <line x1={cx} y1={cy} x2={cx + maxR} y2={cy} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <line x1={cx} y1={cy} x2={cx} y2={cy + maxR} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      <line x1={cx} y1={cy} x2={cx - maxR} y2={cy} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

      {/* Polígono de dados */}
      <path d={dataPath} fill="rgba(201,162,39,0.16)" stroke="#c9a227" strokeWidth="2.5" strokeLinejoin="round" />

      {/* Pontos de dados */}
      {[0, 1, 2, 3].map(i => (
        <circle key={i} cx={vx[i]} cy={vy[i]} r="5.5" fill={col[i]} stroke="rgba(0,0,0,0.3)" strokeWidth="1" />
      ))}

      {/* Label: Topo — Operação */}
      <text x={cx} y={cy - maxR - 18} textAnchor="middle"
        fill="rgba(255,255,255,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.5">
        {labels[0]}
      </text>
      <text x={cx} y={cy - maxR - 6} textAnchor="middle"
        fill={col[0]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">
        {scores[0]}<tspan fill="rgba(255,255,255,0.25)" fontSize="10">/25</tspan>
      </text>

      {/* Label: Direita — Custos */}
      <text x={cx + maxR + 9} y={cy - 5} textAnchor="start"
        fill="rgba(255,255,255,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.5">
        {labels[1]}
      </text>
      <text x={cx + maxR + 9} y={cy + 9} textAnchor="start"
        fill={col[1]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">
        {scores[1]}<tspan fill="rgba(255,255,255,0.25)" fontSize="10">/25</tspan>
      </text>

      {/* Label: Baixo — Financeiro */}
      <text x={cx} y={cy + maxR + 16} textAnchor="middle"
        fill="rgba(255,255,255,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.5">
        {labels[2]}
      </text>
      <text x={cx} y={cy + maxR + 28} textAnchor="middle"
        fill={col[2]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">
        {scores[2]}<tspan fill="rgba(255,255,255,0.25)" fontSize="10">/25</tspan>
      </text>

      {/* Label: Esquerda — Gestão */}
      <text x={cx - maxR - 9} y={cy - 5} textAnchor="end"
        fill="rgba(255,255,255,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.5">
        {labels[3]}
      </text>
      <text x={cx - maxR - 9} y={cy + 9} textAnchor="end"
        fill={col[3]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">
        {scores[3]}<tspan fill="rgba(255,255,255,0.25)" fontSize="10">/25</tspan>
      </text>
    </svg>
  )
}

// ──────────────────────────────────────────────────
// Gauge circular — pontuação total
// ──────────────────────────────────────────────────
function ScoreGauge({ score, nivel }: { score: number; nivel: string }) {
  const r = 60
  const circ = +(2 * Math.PI * r).toFixed(2)
  const offset = +(circ * (1 - score / 100)).toFixed(2)
  const { color, label } = nivelConfig(nivel)
  return (
    <svg width="160" height="160" viewBox="0 0 160 160"
      aria-label={`Pontuação ${score} de 100 — ${label}`}>
      {/* Track */}
      <circle cx="80" cy="80" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="10" />
      {/* Progress */}
      <circle
        cx="80" cy="80" r={r}
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform="rotate(-90 80 80)"
      />
      {/* Score */}
      <text x="80" y="72" textAnchor="middle" fill="white"
        fontSize="34" fontWeight="900" fontFamily="Arial, sans-serif">
        {score}
      </text>
      <text x="80" y="87" textAnchor="middle" fill="rgba(255,255,255,0.3)"
        fontSize="10" fontFamily="Arial, sans-serif">
        de 100
      </text>
      <text x="80" y="103" textAnchor="middle" fill={color}
        fontSize="9" fontWeight="800" fontFamily="Arial, sans-serif" letterSpacing="1.8">
        {label.toUpperCase()}
      </text>
    </svg>
  )
}

// ──────────────────────────────────────────────────
// BlocoCard — card de análise de cada dimensão
// ──────────────────────────────────────────────────
function BlocoCard({
  numero, titulo, score, texto, recomendacoes,
}: {
  numero: number; titulo: string; score: number
  texto: string; recomendacoes: string[]
}) {
  const pct = Math.round(score / 25 * 100)
  const col = scoreColor(pct)
  const lbl = scoreLabelShort(pct)
  const arcR = 13
  const arcCirc = +(2 * Math.PI * arcR).toFixed(2)
  const arcOffset = +(arcCirc * (1 - pct / 100)).toFixed(2)

  return (
    <div style={{ borderRadius: 16, overflow: "hidden", border: "1px solid rgba(13,39,68,0.08)", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
      {/* Header */}
      <div style={{ background: "#0d2744", padding: "16px 24px", display: "flex", alignItems: "center", gap: 14 }}>
        {/* Número */}
        <div style={{
          width: 28, height: 28, borderRadius: "50%",
          display: "flex", alignItems: "center", justifyContent: "center",
          background: `${col}20`, border: `1.5px solid ${col}60`,
          color: col, fontSize: 12, fontWeight: 900, fontFamily: "Arial, sans-serif",
          flexShrink: 0,
        }}>
          {numero}
        </div>
        {/* Título */}
        <span style={{ color: "white", fontWeight: 700, fontSize: 15, flex: 1, fontFamily: "Arial, sans-serif", lineHeight: 1.3 }}>
          {titulo}
        </span>
        {/* Mini gauge + badge */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <svg width="34" height="34" viewBox="0 0 34 34">
            <circle cx="17" cy="17" r={arcR} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3.5" />
            <circle cx="17" cy="17" r={arcR} fill="none" stroke={col} strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={arcCirc}
              strokeDashoffset={arcOffset}
              transform="rotate(-90 17 17)" />
            <text x="17" y="21" textAnchor="middle" fill="white"
              fontSize="9.5" fontWeight="900" fontFamily="Arial, sans-serif">{score}</text>
          </svg>
          <span style={{
            fontSize: 10, fontWeight: 900, letterSpacing: "0.08em", textTransform: "uppercase",
            padding: "3px 10px", borderRadius: 999,
            color: col, background: `${col}18`, border: `1px solid ${col}40`,
          }}>
            {lbl}
          </span>
        </div>
      </div>

      {/* Body */}
      <div style={{ background: "white", padding: "20px 24px" }}>
        <div style={{ height: 2, borderRadius: 2, marginBottom: 16, background: `linear-gradient(90deg, ${col} 0%, transparent 100%)`, opacity: 0.3 }} />
        <p style={{ fontSize: 14, color: "rgba(13,39,68,0.75)", lineHeight: 1.85, marginBottom: 20, maxWidth: "62ch", whiteSpace: "pre-line" }}>
          {texto.replace(/\\n/g, "\n")}
        </p>
        <div style={{ borderTop: "1px solid rgba(13,39,68,0.06)", paddingTop: 16 }}>
          <p style={{
            fontSize: 9.5, fontWeight: 900, letterSpacing: "0.18em", textTransform: "uppercase",
            color: "#c9a227", marginBottom: 12, fontFamily: "Arial, sans-serif",
          }}>
            Recomendações prioritárias
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {recomendacoes.map((rec, i) => (
              <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{
                  width: 20, height: 20, borderRadius: "50%", flexShrink: 0, marginTop: 1,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 9, fontWeight: 900,
                  background: "#c9a22718", border: "1px solid #c9a22740", color: "#c9a227",
                }}>
                  {i + 1}
                </div>
                <p style={{ fontSize: 13.5, color: "rgba(13,39,68,0.8)", lineHeight: 1.55 }}>{rec}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────
// Page
// ──────────────────────────────────────────────────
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
  const nc = nivelConfig(nivel)

  const b1 = analisarB1(form as FormSnapshot, scores.b1)
  const b2 = analisarB2(form as FormSnapshot, scores.b2)
  const b3 = analisarB3(form as FormSnapshot, scores.b3)
  const b4 = analisarB4(form as FormSnapshot, scores.b4)

  const nomeDisplay    = form.nome?.split(" ")[0] ?? "Produtor"
  const atividadeLabel = ATIVIDADE_LABEL[form.atividade ?? ""] ?? form.atividade
  const sistemaLabel   = form.sistemaGado ? SISTEMA_LABEL[form.sistemaGado] : null
  const dataFormatada  = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
  const dataCapt       = dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1)

  return (
    <div style={{ minHeight: "100vh", background: "#eef2f7" }}>

      {/* ── Nav ── */}
      <div className="print:hidden" style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(10,31,56,0.95)", backdropFilter: "blur(8px)",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
        padding: "10px 20px", display: "flex", alignItems: "center", gap: 16,
      }}>
        <Link href="/" style={{ flexShrink: 0 }}>
          <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={130} height={28} style={{ height: 28, width: "auto" }} />
        </Link>
        <span style={{ color: "rgba(255,255,255,0.28)", fontSize: 12, display: "none" }} className="sm:block">
          Diagnóstico de Posicionamento Gerencial
        </span>
        <div style={{ marginLeft: "auto" }}>
          <PrintButton />
        </div>
      </div>

      {/* ── Hero ── */}
      <div style={{ background: "#0d2744" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "40px 20px 32px" }}>

          {/* Logo print */}
          <div className="hidden print:flex" style={{ alignItems: "center", gap: 12, marginBottom: 32 }}>
            <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={140} height={30} style={{ height: 28, width: "auto" }} />
            <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 12, marginLeft: "auto" }}>{dataCapt}</span>
          </div>

          {/* Two-column: left = title + radar | right = gauge */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 32, alignItems: "center" }}>

            {/* Left */}
            <div style={{ flex: "1 1 280px", minWidth: 0 }}>
              <p style={{
                color: "#c9a227", fontSize: 9.5, fontWeight: 900,
                letterSpacing: "0.22em", textTransform: "uppercase",
                fontFamily: "Arial, sans-serif", marginBottom: 12,
              }}>
                O Conselho Agro &nbsp;·&nbsp; Diagnóstico Gerencial
              </p>
              <h1 style={{
                color: "white", fontWeight: 900, fontSize: 24, lineHeight: 1.3,
                fontFamily: "Arial, sans-serif", marginBottom: 6,
              }}>
                {nomeDisplay}, este é o diagnóstico da sua propriedade
              </h1>
              <p style={{ color: "rgba(255,255,255,0.38)", fontSize: 13, marginBottom: 24 }}>
                {atividadeLabel}{sistemaLabel ? ` · ${sistemaLabel}` : ""} · {dataCapt}
              </p>

              {/* Radar chart */}
              <RadarChart b1={scores.b1} b2={scores.b2} b3={scores.b3} b4={scores.b4} />
            </div>

            {/* Right — gauge + level */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, flexShrink: 0 }}>
              <ScoreGauge score={scores.total} nivel={nivel} />
              <span style={{
                fontSize: 11, fontWeight: 900, letterSpacing: "0.15em", textTransform: "uppercase",
                padding: "6px 16px", borderRadius: 999,
                color: nc.color, background: nc.bg, border: `1px solid ${nc.border}`,
              }}>
                Nível {nc.label}
              </span>
              {/* Legenda rápida */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4, width: "100%" }}>
                {[
                  ["Operação",  scores.b1],
                  ["Custos",    scores.b2],
                  ["Financeiro",scores.b3],
                  ["Gestão",    scores.b4],
                ].map(([lbl, s]) => {
                  const pct = Math.round((s as number) / 25 * 100)
                  const c = scoreColor(pct)
                  return (
                    <div key={lbl as string} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, width: 72, flexShrink: 0 }}>{lbl}</span>
                      <div style={{ flex: 1, height: 3, borderRadius: 2, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: c, borderRadius: 2 }} />
                      </div>
                      <span style={{ color: c, fontSize: 11, fontWeight: 900, width: 24, textAlign: "right", flexShrink: 0 }}>{s as number}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Divider dourado */}
        <div style={{ height: 3, background: "linear-gradient(90deg, transparent 0%, #c9a227 20%, #e8c84a 50%, #c9a227 80%, transparent 100%)" }} />
      </div>

      {/* ── Body ── */}
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "32px 16px" }}>

        {/* CTA topo */}
        <div className="print:hidden" style={{
          marginBottom: 24, borderRadius: 16, overflow: "hidden",
          border: "1px solid rgba(201,162,39,0.2)", background: "rgba(255,255,255,0.85)",
        }}>
          <div style={{ padding: "16px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <p style={{ fontSize: 9.5, fontWeight: 900, letterSpacing: "0.18em", textTransform: "uppercase", color: "#c9a227", marginBottom: 2, fontFamily: "Arial, sans-serif" }}>
                Próximo passo
              </p>
              <p style={{ fontSize: 14, color: "rgba(13,39,68,0.8)" }}>
                O Conselho Agro foi criado para endereçar exatamente os pontos deste diagnóstico.
              </p>
            </div>
            <Link href={`/inscricao/${id}`} style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "12px 24px", borderRadius: 999,
              background: "#c9a227", color: "#0d2744",
              fontWeight: 900, fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase",
              textDecoration: "none", flexShrink: 0,
            }}>
              Me inscrever
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </Link>
          </div>
        </div>

        {/* Intro */}
        <div style={{
          background: "white", borderRadius: 16, padding: "20px 24px", marginBottom: 20,
          border: "1px solid rgba(13,39,68,0.06)", boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
        }}>
          <p style={{ fontSize: 14, color: "rgba(13,39,68,0.75)", lineHeight: 1.9 }}>
            {nomeDisplay}, esta análise avaliou sua operação em <strong style={{ color: "#0d2744" }}>quatro dimensões estratégicas</strong>:
            estrutura operacional, gestão de custos e comercialização, saúde financeira e maturidade gerencial.
            Seu resultado <strong style={{ color: nc.color }}>Nível {nc.label} ({scores.total}/100)</strong> indica{" "}
            {nivel === "BOM"
              ? "uma operação bem estruturada, com pontos de excelência que podem ser escalados com apoio especializado."
              : nivel === "MÉDIO"
              ? "uma operação com fundamentos sólidos, mas com gargalos que — uma vez endereçados — podem elevar significativamente sua margem e competitividade."
              : "oportunidades de melhoria estrutural relevantes em múltiplas frentes. Um conselho especializado pode acelerar essa transformação."}
          </p>
        </div>

        {/* Blocos */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <BlocoCard numero={1} titulo="Operação & Produção"      score={scores.b1} texto={b1.texto} recomendacoes={b1.recomendacoes} />
          <BlocoCard numero={2} titulo="Custos & Comercialização" score={scores.b2} texto={b2.texto} recomendacoes={b2.recomendacoes} />
          <BlocoCard numero={3} titulo="Financeiro"               score={scores.b3} texto={b3.texto} recomendacoes={b3.recomendacoes} />
          <BlocoCard numero={4} titulo="Gestão"                   score={scores.b4} texto={b4.texto} recomendacoes={b4.recomendacoes} />
        </div>

        {/* CTA rodapé */}
        <div className="print:hidden" style={{
          marginTop: 32, borderRadius: 16, overflow: "hidden",
          background: "#0d2744", textAlign: "center", padding: "40px 32px",
        }}>
          <p style={{ color: "#c9a227", fontSize: 9.5, fontWeight: 900, letterSpacing: "0.22em", textTransform: "uppercase", marginBottom: 12, fontFamily: "Arial, sans-serif" }}>
            Próximo passo
          </p>
          <h2 style={{ color: "white", fontWeight: 900, fontSize: 22, marginBottom: 12, fontFamily: "Arial, sans-serif", lineHeight: 1.3 }}>
            O Conselho Agro foi criado para resolver exatamente isso
          </h2>
          <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 14, maxWidth: 420, margin: "0 auto 28px", lineHeight: 1.65 }}>
            Um conselho de especialistas dedicado ao seu negócio rural — financeiro, jurídico, comercial, sucessório
            e operacional — trabalhando integrados, com visão estratégica de longo prazo.
          </p>
          <Link href={`/inscricao/${id}`} style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "16px 32px", borderRadius: 999,
            background: "#c9a227", color: "#0d2744",
            fontWeight: 900, fontSize: 14, letterSpacing: "0.06em", textTransform: "uppercase",
            textDecoration: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.25)",
          }}>
            Me inscrever no Conselho Agro
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </Link>
          <p style={{ color: "rgba(255,255,255,0.18)", fontSize: 12, marginTop: 16, fontFamily: "Arial, sans-serif" }}>
            Vagas avaliadas individualmente · Informações do diagnóstico carregadas automaticamente
          </p>
        </div>

        {/* Rodapé impressão */}
        <div className="hidden print:flex" style={{ alignItems: "center", justifyContent: "space-between", paddingTop: 32, borderTop: "1px solid rgba(13,39,68,0.1)", marginTop: 32 }}>
          <p style={{ color: "rgba(13,39,68,0.35)", fontSize: 12 }}>O Conselho Agro · Diagnóstico de Posicionamento Gerencial · {dataFormatada}</p>
          <p style={{ color: "rgba(13,39,68,0.35)", fontSize: 12 }}>oconselhoagro.com.br</p>
        </div>
      </div>
    </div>
  )
}
