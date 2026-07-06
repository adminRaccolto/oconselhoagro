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
  if (nivel === "BOM")   return { color: "#15803d", bg: "#15803d18", border: "#15803d50", label: "Bom"     }
  if (nivel === "MÉDIO") return { color: "#d97706", bg: "#d9770618", border: "#d9770650", label: "Médio"   }
  return                        { color: "#dc2626", bg: "#dc262618", border: "#dc262650", label: "Atenção"  }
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

// ── Gauge circular (total) ──────────────────────────
function ScoreGauge({ score, nivel }: { score: number; nivel: string }) {
  const r = 62
  const circ = +(2 * Math.PI * r).toFixed(2)
  const offset = +(circ * (1 - score / 100)).toFixed(2)
  const { color, label } = nivelConfig(nivel)
  return (
    <svg width="164" height="164" viewBox="0 0 164 164"
      aria-label={`Pontuação ${score} de 100 — ${label}`}>
      <circle cx="82" cy="82" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="10" />
      <circle cx="82" cy="82" r={r} fill="none" stroke={color} strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
        transform="rotate(-90 82 82)" />
      <text x="82" y="74" textAnchor="middle" fill="white"
        fontSize="36" fontWeight="900" fontFamily="Arial, sans-serif">{score}</text>
      <text x="82" y="89" textAnchor="middle" fill="rgba(255,255,255,0.3)"
        fontSize="10" fontFamily="Arial, sans-serif">de 100</text>
      <text x="82" y="106" textAnchor="middle" fill={color}
        fontSize="9" fontWeight="800" fontFamily="Arial, sans-serif" letterSpacing="2">{label.toUpperCase()}</text>
    </svg>
  )
}

// ── Radar (light bg) — "Visão Geral" ───────────────
function RadarLight({ b1, b2, b3, b4 }: { b1: number; b2: number; b3: number; b4: number }) {
  const cx = 130, cy = 118, maxR = 80
  const n  = [b1 / 25, b2 / 25, b3 / 25, b4 / 25]
  const vx = [cx,                    cx + maxR * n[1], cx,                    cx - maxR * n[3]]
  const vy = [cy - maxR * n[0],      cy,               cy + maxR * n[2],      cy             ]
  const pt = (i: number) => `${vx[i].toFixed(1)},${vy[i].toFixed(1)}`
  const dataPath = `M ${pt(0)} L ${pt(1)} L ${pt(2)} L ${pt(3)} Z`
  const grid = (s: number) => `M ${cx},${(cy - maxR * s).toFixed(1)} L ${(cx + maxR * s).toFixed(1)},${cy} L ${cx},${(cy + maxR * s).toFixed(1)} L ${(cx - maxR * s).toFixed(1)},${cy} Z`
  const col = [scoreColor(b1 / 25 * 100), scoreColor(b2 / 25 * 100), scoreColor(b3 / 25 * 100), scoreColor(b4 / 25 * 100)]

  return (
    <svg viewBox="0 0 260 238" width="100%" style={{ maxWidth: 280, display: "block" }}
      aria-label="Radar de pontuação por dimensão gerencial">
      {[0.33, 0.66, 1].map((s, i) => (
        <path key={i} d={grid(s)} fill="none"
          stroke={s === 1 ? "rgba(13,39,68,0.12)" : "rgba(13,39,68,0.06)"}
          strokeWidth={s === 1 ? 1.5 : 1}
          strokeDasharray={s < 1 ? "3 4" : undefined} />
      ))}
      <line x1={cx} y1={cy} x2={cx} y2={cy - maxR} stroke="rgba(13,39,68,0.1)" strokeWidth="1" />
      <line x1={cx} y1={cy} x2={cx + maxR} y2={cy} stroke="rgba(13,39,68,0.1)" strokeWidth="1" />
      <line x1={cx} y1={cy} x2={cx} y2={cy + maxR} stroke="rgba(13,39,68,0.1)" strokeWidth="1" />
      <line x1={cx} y1={cy} x2={cx - maxR} y2={cy} stroke="rgba(13,39,68,0.1)" strokeWidth="1" />
      <path d={dataPath} fill="rgba(13,39,68,0.07)" stroke="#c9a227" strokeWidth="2.5" strokeLinejoin="round" />
      {[0, 1, 2, 3].map(i => (
        <circle key={i} cx={vx[i]} cy={vy[i]} r="6" fill={col[i]} stroke="white" strokeWidth="1.5" />
      ))}
      {/* Topo — Operação */}
      <text x={cx} y={cy - maxR - 17} textAnchor="middle" fill="rgba(13,39,68,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.4">OPERAÇÃO</text>
      <text x={cx} y={cy - maxR - 5}  textAnchor="middle" fill={col[0]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">
        {b1}<tspan fill="rgba(13,39,68,0.3)" fontSize="10">/25</tspan>
      </text>
      {/* Direita — Custos */}
      <text x={cx + maxR + 9} y={cy - 5} textAnchor="start" fill="rgba(13,39,68,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.4">CUSTOS</text>
      <text x={cx + maxR + 9} y={cy + 9} textAnchor="start" fill={col[1]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">
        {b2}<tspan fill="rgba(13,39,68,0.3)" fontSize="10">/25</tspan>
      </text>
      {/* Baixo — Financeiro */}
      <text x={cx} y={cy + maxR + 16} textAnchor="middle" fill="rgba(13,39,68,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.4">FINANCEIRO</text>
      <text x={cx} y={cy + maxR + 28} textAnchor="middle" fill={col[2]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">
        {b3}<tspan fill="rgba(13,39,68,0.3)" fontSize="10">/25</tspan>
      </text>
      {/* Esquerda — Gestão */}
      <text x={cx - maxR - 9} y={cy - 5} textAnchor="end" fill="rgba(13,39,68,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.4">GESTÃO</text>
      <text x={cx - maxR - 9} y={cy + 9} textAnchor="end" fill={col[3]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">
        {b4}<tspan fill="rgba(13,39,68,0.3)" fontSize="10">/25</tspan>
      </text>
    </svg>
  )
}

// ── B1 Chart: Produção vs Benchmark ─────────────────
function B1Chart({ form, score }: { form: FormSnapshot; score: number }) {
  const prod = parseFloat(form.producaoMedia as string)
  const ativ = form.atividade ?? ""
  const col  = scoreColor(score / 25 * 100)

  type Cfg = { bm: number; max: number; unit: string; note: string }
  const cfgMap: Record<string, Cfg> = {
    soja:    { bm: 62,  max: 92,  unit: "sc/ha",  note: "Referência Centro-Oeste: 58–65 sc/ha" },
    milho:   { bm: 120, max: 180, unit: "sc/ha",  note: "Referência safrinha: 110–125 sc/ha"   },
    algodao: { bm: 280, max: 420, unit: "@/ha",   note: "Referência cerrado: 260–310 @/ha"     },
    cana:    { bm: 85,  max: 130, unit: "TCH/ha", note: "Referência São Paulo: 80–90 TCH/ha"   },
  }
  const c = cfgMap[ativ]
  if (!c || isNaN(prod)) return null

  const userPct = Math.min(98, Math.max(3, prod / c.max * 100))
  const bmPct   = Math.min(98, Math.max(3, c.bm  / c.max * 100))
  const delta   = prod - c.bm
  const deltaStr = (delta >= 0 ? "+" : "") + delta.toFixed(1) + " " + c.unit + " em relação ao benchmark"

  return (
    <div style={{ background: "#f8f9fb", borderRadius: 10, padding: "14px 16px", marginBottom: 20, border: "1px solid rgba(13,39,68,0.06)" }}>
      <p style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 14, fontFamily: "Arial, sans-serif" }}>
        Produção média — comparativo
      </p>
      {/* Sua operação */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5 }}>
          <span style={{ fontSize: 12, color: "rgba(13,39,68,0.65)" }}>Sua operação</span>
          <span style={{ fontSize: 13, fontWeight: 900, color: col, fontFamily: "Arial, sans-serif" }}>{prod} {c.unit}</span>
        </div>
        <div style={{ height: 10, borderRadius: 5, background: "rgba(13,39,68,0.08)", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${userPct}%`, background: col, borderRadius: 5 }} />
        </div>
      </div>
      {/* Benchmark */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5 }}>
          <span style={{ fontSize: 12, color: "rgba(13,39,68,0.45)" }}>Benchmark regional</span>
          <span style={{ fontSize: 12, color: "rgba(13,39,68,0.45)", fontFamily: "Arial, sans-serif" }}>{c.bm} {c.unit}</span>
        </div>
        <div style={{ height: 10, borderRadius: 5, background: "rgba(13,39,68,0.08)", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${bmPct}%`, background: "rgba(13,39,68,0.18)", borderRadius: 5 }} />
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10 }}>
        <span style={{ fontSize: 10, color: "rgba(13,39,68,0.35)", fontStyle: "italic" }}>{c.note}</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: col }}>{deltaStr}</span>
      </div>
    </div>
  )
}

// ── B2 Chart: Posição de custo (segmentada) ──────────
function B2Chart({ form, score }: { form: FormSnapshot; score: number }) {
  const ativ = form.atividade ?? ""
  const key  = form.custoInsumos ?? ""
  const col  = scoreColor(score / 25 * 100)

  type Seg = { k: string; v: number; col: string }
  type RangeCfg = { segs: Seg[]; unit: string; bmRange: string }

  const segsGreen  = ["#15803d", "#22c55e"]
  const segsAmber  = ["#d97706", "#f59e0b"]
  const segsRed    = ["#ef4444", "#dc2626", "#b91c1c"]

  const cfgMap: Record<string, RangeCfg> = {
    soja: {
      unit: "sc soja/ha",
      bmRange: "≤ 27 sc/ha",
      segs: [
        { k: "lte26", v: 25, col: segsGreen[0] },
        { k: "27",    v: 27, col: segsGreen[1] },
        { k: "28",    v: 28, col: segsAmber[0] },
        { k: "29",    v: 29, col: segsAmber[1] },
        { k: "30",    v: 30, col: segsRed[0]   },
        { k: "31",    v: 31, col: segsRed[1]   },
        { k: "32",    v: 32, col: segsRed[1]   },
        { k: "gte32", v: 34, col: segsRed[2]   },
      ],
    },
    milho: {
      unit: "sc milho/ha",
      bmRange: "≤ 62 sc/ha",
      segs: [
        { k: "m_lte55", v: 52, col: segsGreen[0] },
        { k: "m_56_62", v: 59, col: segsGreen[1] },
        { k: "m_63_68", v: 65, col: segsAmber[0] },
        { k: "m_69_74", v: 71, col: segsAmber[1] },
        { k: "m_gte75", v: 78, col: segsRed[0]   },
      ],
    },
    algodao: {
      unit: "@pluma/ha",
      bmRange: "≤ 60 @/ha",
      segs: [
        { k: "lte50", v: 48, col: segsGreen[0] },
        { k: "55",    v: 55, col: segsGreen[1] },
        { k: "60",    v: 60, col: segsAmber[0] },
        { k: "65",    v: 65, col: segsAmber[1] },
        { k: "70",    v: 70, col: segsRed[0]   },
        { k: "75",    v: 75, col: segsRed[1]   },
        { k: "80",    v: 80, col: segsRed[1]   },
        { k: "gte80", v: 85, col: segsRed[2]   },
      ],
    },
  }
  const r = cfgMap[ativ]
  if (!r) return null

  const userIdx = r.segs.findIndex(s => s.k === key)
  if (userIdx < 0) return null
  const userSeg = r.segs[userIdx]

  return (
    <div style={{ background: "#f8f9fb", borderRadius: 10, padding: "14px 16px", marginBottom: 20, border: "1px solid rgba(13,39,68,0.06)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <p style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", fontFamily: "Arial, sans-serif" }}>
          Custo de insumos — posição
        </p>
        <span style={{ fontSize: 14, fontWeight: 900, color: col, fontFamily: "Arial, sans-serif" }}>
          {userSeg.v} {r.unit}
        </span>
      </div>

      {/* Barra segmentada */}
      <div style={{ display: "flex", gap: 3, height: 16, borderRadius: 8, overflow: "hidden", marginBottom: 10 }}>
        {r.segs.map((seg, i) => (
          <div key={seg.k} style={{
            flex: 1,
            background: seg.col,
            opacity: i === userIdx ? 1 : 0.18,
            borderRadius: i === 0 ? "8px 0 0 8px" : i === r.segs.length - 1 ? "0 8px 8px 0" : 0,
            position: "relative",
          }}>
            {/* Triângulo indicador */}
            {i === userIdx && (
              <div style={{
                position: "absolute", bottom: -8, left: "50%", transform: "translateX(-50%)",
                width: 0, height: 0,
                borderLeft: "5px solid transparent", borderRight: "5px solid transparent",
                borderTop: `6px solid ${seg.col}`,
              }} />
            )}
          </div>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "rgba(13,39,68,0.4)", marginTop: 14 }}>
        <span style={{ color: "#15803d", fontWeight: 700 }}>← Mais eficiente</span>
        <span>Benchmark: {r.bmRange}</span>
        <span style={{ color: "#dc2626", fontWeight: 700 }}>Mais elevado →</span>
      </div>
    </div>
  )
}

// ── B3 Chart: Indicadores financeiros (grid 2×2) ─────
function B3Chart({ form }: { form: FormSnapshot }) {
  const custeioMap: Record<string, [string, string]> = {
    "nao_utilizo": ["Não utiliza",  "#15803d"],
    "25":          ["Até 25%",      "#15803d"],
    "26_50":       ["26–50%",       "#d97706"],
    "51_75":       ["51–75%",       "#d97706"],
    "76_100":      ["76–100%",      "#dc2626"],
  }
  const frustMap = [
    ["Nunca",           "#15803d"],
    ["Raramente",       "#15803d"],
    ["Às vezes",        "#d97706"],
    ["Frequentemente",  "#dc2626"],
  ]

  const [custeioLabel, custeioCol] = custeioMap[form.percentualCusteio ?? ""] ?? ["—", "#aaa"]
  const [frustLabel, frustCol]     = frustMap[form.frustracaoSafraIdx ?? 0] ?? ["—", "#aaa"]

  const grid = [
    { label: "Trava comercialização", value: form.travaComercializacao == null ? "—" : form.travaComercializacao ? "Sim" : "Não",  col: form.travaComercializacao == null ? "#aaa" : form.travaComercializacao ? "#15803d" : "#dc2626" },
    { label: "Leitura de mercado",    value: form.boaLeituraMercado   == null ? "—" : form.boaLeituraMercado   ? "Sim" : "Não",  col: form.boaLeituraMercado   == null ? "#aaa" : form.boaLeituraMercado   ? "#15803d" : "#dc2626" },
    { label: "Custeio bancário",      value: custeioLabel, col: custeioCol },
    { label: "Frustração de safra",   value: frustLabel,   col: frustCol   },
  ]

  return (
    <div style={{ marginBottom: 20 }}>
      <p style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 12, fontFamily: "Arial, sans-serif" }}>
        Indicadores financeiros
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {grid.map(({ label, value, col }) => (
          <div key={label} style={{
            background: "#f8f9fb", borderRadius: 10, padding: "12px 14px",
            border: `1px solid ${col}30`,
          }}>
            <p style={{ fontSize: 10, color: "rgba(13,39,68,0.45)", marginBottom: 5, lineHeight: 1.3 }}>{label}</p>
            <p style={{ fontSize: 15, fontWeight: 900, color: col, fontFamily: "Arial, sans-serif" }}>{value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── B4 Chart: Práticas de gestão (barras) ───────────
function B4Chart({ form }: { form: FormSnapshot }) {
  const swMap: Record<string, [string, string, number]> = {
    "utilizo_confio":        ["Utiliza e confia",      "#15803d", 100],
    "utilizo_sem_seguranca": ["Utiliza com ressalvas",  "#d97706",  60],
    "so_escritorio":         ["Só no escritório",       "#d97706",  35],
    "nao_utilizo":           ["Não utiliza",            "#dc2626",  10],
  }
  const baseMap: Record<string, [string, string, number]> = {
    "dados":       ["Dados e relatórios",   "#15803d", 100],
    "misto":       ["Dados + experiência",  "#d97706",  65],
    "experiencia": ["Experiência",          "#dc2626",  30],
  }

  const [swLabel, swCol, swPct]     = swMap[form.usaSoftwareGestao ?? ""]   ?? ["—", "#aaa", 0]
  const [baseLabel, baseCol, basePct] = baseMap[form.baseDecisoes ?? ""]    ?? ["—", "#aaa", 0]

  const practices: Array<{ label: string; status: string; col: string; pct: number }> = [
    { label: "Software de gestão",    status: swLabel,                                          col: swCol,                                     pct: swPct   },
    { label: "Conhece custo/unidade", status: form.sabeCustoPorUnidade ? "Sim" : "Não",         col: form.sabeCustoPorUnidade ? "#15803d" : "#dc2626", pct: form.sabeCustoPorUnidade ? 100 : 0  },
    { label: "Clareza de despesas",   status: form.clarezaCustos       ? "Sim" : "Não",         col: form.clarezaCustos       ? "#15803d" : "#dc2626", pct: form.clarezaCustos       ? 100 : 0  },
    { label: "Base de decisão",       status: baseLabel,                                        col: baseCol,                                   pct: basePct },
    { label: "Reunião de fechamento", status: form.reuniaoFechamento   ? "Sim" : "Não",         col: form.reuniaoFechamento   ? "#15803d" : "#dc2626", pct: form.reuniaoFechamento   ? 100 : 0  },
  ]

  return (
    <div style={{ background: "#f8f9fb", borderRadius: 10, padding: "14px 16px", marginBottom: 20, border: "1px solid rgba(13,39,68,0.06)" }}>
      <p style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 14, fontFamily: "Arial, sans-serif" }}>
        Práticas de gestão gerencial
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {practices.map(({ label, status, col, pct }) => (
          <div key={label}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5 }}>
              <span style={{ fontSize: 12, color: "rgba(13,39,68,0.6)" }}>{label}</span>
              <span style={{ fontSize: 12, fontWeight: 900, color: col, fontFamily: "Arial, sans-serif" }}>{status}</span>
            </div>
            <div style={{ height: 7, borderRadius: 4, background: "rgba(13,39,68,0.07)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: col, borderRadius: 4 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── BlocoCard ────────────────────────────────────────
function BlocoCard({
  numero, titulo, score, texto, recomendacoes, chart,
}: {
  numero: number; titulo: string; score: number
  texto: string; recomendacoes: string[]
  chart?: React.ReactNode
}) {
  const pct = Math.round(score / 25 * 100)
  const col = scoreColor(pct)
  const lbl = scoreLabelShort(pct)
  const arcR = 13
  const arcCirc  = +(2 * Math.PI * arcR).toFixed(2)
  const arcOff   = +(arcCirc * (1 - pct / 100)).toFixed(2)

  return (
    <div style={{ borderRadius: 16, overflow: "hidden", border: "1px solid rgba(13,39,68,0.08)", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>
      {/* Header */}
      <div style={{ background: "#0d2744", padding: "16px 24px", display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{
          width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          background: `${col}20`, border: `1.5px solid ${col}60`, color: col,
          fontSize: 12, fontWeight: 900, fontFamily: "Arial, sans-serif",
        }}>
          {numero}
        </div>
        <span style={{ color: "white", fontWeight: 700, fontSize: 15, flex: 1, fontFamily: "Arial, sans-serif", lineHeight: 1.3 }}>
          {titulo}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
          <svg width="34" height="34" viewBox="0 0 34 34">
            <circle cx="17" cy="17" r={arcR} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3.5" />
            <circle cx="17" cy="17" r={arcR} fill="none" stroke={col} strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={arcCirc} strokeDashoffset={arcOff}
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
        <div style={{ height: 2, borderRadius: 2, marginBottom: 20, background: `linear-gradient(90deg, ${col} 0%, transparent 100%)`, opacity: 0.3 }} />

        {/* Chart */}
        {chart}

        <p style={{ fontSize: 14, color: "rgba(13,39,68,0.75)", lineHeight: 1.85, marginBottom: 20, maxWidth: "62ch", whiteSpace: "pre-line" }}>
          {texto.replace(/\\n/g, "\n")}
        </p>

        <div style={{ borderTop: "1px solid rgba(13,39,68,0.06)", paddingTop: 16 }}>
          <p style={{ fontSize: 9.5, fontWeight: 900, letterSpacing: "0.18em", textTransform: "uppercase", color: "#c9a227", marginBottom: 12, fontFamily: "Arial, sans-serif" }}>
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

// ── Page ─────────────────────────────────────────────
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

  const b1ana = analisarB1(form as FormSnapshot, scores.b1)
  const b2ana = analisarB2(form as FormSnapshot, scores.b2)
  const b3ana = analisarB3(form as FormSnapshot, scores.b3)
  const b4ana = analisarB4(form as FormSnapshot, scores.b4)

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
        <div style={{ marginLeft: "auto" }}>
          <PrintButton />
        </div>
      </div>

      {/* ── Hero ── */}
      <div style={{ background: "#0d2744" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "36px 20px 28px" }}>

          {/* Print logo */}
          <div className="hidden print:flex" style={{ alignItems: "center", marginBottom: 28 }}>
            <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={140} height={30} style={{ height: 28, width: "auto" }} />
            <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 12, marginLeft: "auto" }}>{dataCapt}</span>
          </div>

          {/* Two-column */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 28, alignItems: "center" }}>
            {/* Left */}
            <div style={{ flex: "1 1 260px", minWidth: 0 }}>
              <p style={{ color: "#c9a227", fontSize: 9.5, fontWeight: 900, letterSpacing: "0.22em", textTransform: "uppercase", fontFamily: "Arial, sans-serif", marginBottom: 10 }}>
                O Conselho Agro &nbsp;·&nbsp; Diagnóstico Gerencial
              </p>
              <h1 style={{ color: "white", fontWeight: 900, fontSize: 24, lineHeight: 1.3, fontFamily: "Arial, sans-serif", marginBottom: 6 }}>
                {nomeDisplay}, este é o diagnóstico da sua propriedade
              </h1>
              <p style={{ color: "rgba(255,255,255,0.38)", fontSize: 13, marginBottom: 20 }}>
                {atividadeLabel}{sistemaLabel ? ` · ${sistemaLabel}` : ""} · {dataCapt}
              </p>
              {/* Score bars inline */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 260 }}>
                {([
                  ["Operação",   scores.b1],
                  ["Custos",     scores.b2],
                  ["Financeiro", scores.b3],
                  ["Gestão",     scores.b4],
                ] as [string, number][]).map(([lbl, s]) => {
                  const pct = Math.round(s / 25 * 100)
                  const c   = scoreColor(pct)
                  return (
                    <div key={lbl} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ color: "rgba(255,255,255,0.38)", fontSize: 11, width: 68, flexShrink: 0 }}>{lbl}</span>
                      <div style={{ flex: 1, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: c, borderRadius: 2 }} />
                      </div>
                      <span style={{ color: c, fontSize: 11, fontWeight: 900, width: 20, textAlign: "right", flexShrink: 0 }}>{s}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Right — Gauge */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, flexShrink: 0 }}>
              <ScoreGauge score={scores.total} nivel={nivel} />
              <span style={{
                fontSize: 11, fontWeight: 900, letterSpacing: "0.15em", textTransform: "uppercase",
                padding: "6px 16px", borderRadius: 999,
                color: nc.color, background: nc.bg, border: `1px solid ${nc.border}`,
              }}>
                Nível {nc.label}
              </span>
            </div>
          </div>
        </div>

        {/* Divider dourado */}
        <div style={{ height: 3, background: "linear-gradient(90deg, transparent 0%, #c9a227 20%, #e8c84a 50%, #c9a227 80%, transparent 100%)" }} />
      </div>

      {/* ── Body ── */}
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 16px" }}>

        {/* CTA */}
        <div className="print:hidden" style={{ marginBottom: 24, borderRadius: 16, border: "1px solid rgba(201,162,39,0.2)", background: "rgba(255,255,255,0.85)", overflow: "hidden" }}>
          <div style={{ padding: "16px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <p style={{ fontSize: 9.5, fontWeight: 900, letterSpacing: "0.18em", textTransform: "uppercase", color: "#c9a227", marginBottom: 2, fontFamily: "Arial, sans-serif" }}>Próximo passo</p>
              <p style={{ fontSize: 14, color: "rgba(13,39,68,0.8)" }}>O Conselho Agro foi criado para endereçar exatamente os pontos deste diagnóstico.</p>
            </div>
            <Link href={`/inscricao/${id}`} style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "12px 24px", borderRadius: 999, background: "#c9a227", color: "#0d2744",
              fontWeight: 900, fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase", textDecoration: "none", flexShrink: 0,
            }}>
              Me inscrever
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </Link>
          </div>
        </div>

        {/* Intro + Radar lado a lado */}
        <div style={{
          background: "white", borderRadius: 16, padding: "24px 24px", marginBottom: 20,
          border: "1px solid rgba(13,39,68,0.06)", boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
          display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center",
        }}>
          {/* Texto intro */}
          <div style={{ flex: "1 1 240px", minWidth: 0 }}>
            <p style={{ fontSize: 14, color: "rgba(13,39,68,0.75)", lineHeight: 1.9 }}>
              {nomeDisplay}, esta análise avaliou sua operação em{" "}
              <strong style={{ color: "#0d2744" }}>quatro dimensões estratégicas</strong>:
              estrutura operacional, gestão de custos e comercialização, saúde financeira e maturidade gerencial.
              Seu resultado{" "}
              <strong style={{ color: nc.color }}>Nível {nc.label} ({scores.total}/100)</strong> indica{" "}
              {nivel === "BOM"
                ? "uma operação bem estruturada, com pontos de excelência que podem ser escalados com apoio especializado."
                : nivel === "MÉDIO"
                ? "uma operação com fundamentos sólidos, mas com gargalos que — uma vez endereçados — podem elevar significativamente sua margem e competitividade."
                : "oportunidades de melhoria estrutural relevantes em múltiplas frentes. Um conselho especializado pode acelerar essa transformação."}
            </p>
          </div>
          {/* Radar */}
          <div style={{ flexShrink: 0, width: "min(100%, 280px)" }}>
            <p style={{ fontSize: 9.5, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.35)", marginBottom: 6, textAlign: "center", fontFamily: "Arial, sans-serif" }}>Visão geral por dimensão</p>
            <RadarLight b1={scores.b1} b2={scores.b2} b3={scores.b3} b4={scores.b4} />
          </div>
        </div>

        {/* ── 4 BlocoCards ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <BlocoCard
            numero={1} titulo="Operação & Produção"
            score={scores.b1} texto={b1ana.texto} recomendacoes={b1ana.recomendacoes}
            chart={<B1Chart form={form as FormSnapshot} score={scores.b1} />}
          />
          <BlocoCard
            numero={2} titulo="Custos & Comercialização"
            score={scores.b2} texto={b2ana.texto} recomendacoes={b2ana.recomendacoes}
            chart={<B2Chart form={form as FormSnapshot} score={scores.b2} />}
          />
          <BlocoCard
            numero={3} titulo="Financeiro"
            score={scores.b3} texto={b3ana.texto} recomendacoes={b3ana.recomendacoes}
            chart={<B3Chart form={form as FormSnapshot} />}
          />
          <BlocoCard
            numero={4} titulo="Gestão"
            score={scores.b4} texto={b4ana.texto} recomendacoes={b4ana.recomendacoes}
            chart={<B4Chart form={form as FormSnapshot} />}
          />
        </div>

        {/* CTA rodapé */}
        <div className="print:hidden" style={{
          marginTop: 32, borderRadius: 16, background: "#0d2744",
          textAlign: "center", padding: "40px 32px",
        }}>
          <p style={{ color: "#c9a227", fontSize: 9.5, fontWeight: 900, letterSpacing: "0.22em", textTransform: "uppercase", marginBottom: 12, fontFamily: "Arial, sans-serif" }}>Próximo passo</p>
          <h2 style={{ color: "white", fontWeight: 900, fontSize: 22, marginBottom: 12, fontFamily: "Arial, sans-serif", lineHeight: 1.3 }}>
            O Conselho Agro foi criado para resolver exatamente isso
          </h2>
          <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 14, maxWidth: 420, margin: "0 auto 28px", lineHeight: 1.65 }}>
            Um conselho de especialistas dedicado ao seu negócio rural — financeiro, jurídico, comercial, sucessório e operacional.
          </p>
          <Link href={`/inscricao/${id}`} style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            padding: "16px 32px", borderRadius: 999, background: "#c9a227", color: "#0d2744",
            fontWeight: 900, fontSize: 14, letterSpacing: "0.06em", textTransform: "uppercase",
            textDecoration: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.25)",
          }}>
            Me inscrever no Conselho Agro
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </Link>
        </div>

        {/* Rodapé impressão */}
        <div className="hidden print:flex" style={{ alignItems: "center", justifyContent: "space-between", paddingTop: 28, borderTop: "1px solid rgba(13,39,68,0.1)", marginTop: 28 }}>
          <p style={{ color: "rgba(13,39,68,0.35)", fontSize: 12 }}>O Conselho Agro · Diagnóstico de Posicionamento Gerencial · {dataFormatada}</p>
          <p style={{ color: "rgba(13,39,68,0.35)", fontSize: 12 }}>oconselhoagro.com.br</p>
        </div>
      </div>
    </div>
  )
}
