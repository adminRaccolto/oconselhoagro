import React from "react"
import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { decodeAny } from "@/lib/diagnostico-crypto"
import {
  computeScores,
  analisarB1, analisarB2, analisarB3, analisarB4, analisarB5,
  PROF_LABELS,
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
  if (nivel === "EXCELENTE") return { color: "#0369a1", bg: "#0369a118", border: "#0369a150", label: "Excelente" }
  if (nivel === "BOM")       return { color: "#15803d", bg: "#15803d18", border: "#15803d50", label: "Bom"       }
  if (nivel === "MÉDIO")     return { color: "#d97706", bg: "#d9770618", border: "#d9770650", label: "Médio"     }
  return                            { color: "#dc2626", bg: "#dc262618", border: "#dc262650", label: "Atenção"   }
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

// ── helpers ──────────────────────────────────────────────────────────────────
function custoMid(key: string): number {
  const m: Record<string, number> = {
    lte26: 24, "27": 27, "28": 28, "29": 29, "30": 30, "31": 31, "32": 32, gte32: 34,
    m_lte55: 52, m_56_62: 59, m_63_68: 65, m_69_74: 71, m_gte75: 78,
    lte50: 46, "55": 55, "60": 60, "65": 65, "70": 70, "75": 75, "80": 80, gte80: 85,
    lte15: 13, "16_20": 18, "21_25": 23, "26_30": 28, gte31: 33,
    lte1: 0.8, "1_15": 1.25, "15_2": 1.75, gte2: 2.3,
  }
  return m[key] ?? 0
}
function parseProd(f: FormSnapshot): number | null {
  const n = parseFloat(f.producaoMedia as string)
  return isNaN(n) ? null : n
}
function arrenSc(pct: number): number {
  return pct === 0 ? 0 : pct <= 15 ? 8 : pct <= 45 ? 12 : 15
}

// ── Tipos ─────────────────────────────────────────────────────────────────────
type Kpi = { label: string; value: string; sub: string; color: string }

// ── KPIs por bloco ───────────────────────────────────────────────────────────
function b1Kpis(f: FormSnapshot, score: number, isFree = false): Kpi[] {
  const prod  = parseProd(f)
  const arren = f.percentualArrendado ?? 0
  const ativ  = f.atividade ?? ""
  const pct   = Math.round(score / 25 * 100)
  const col   = scoreColor(pct)

  const bmMap: Record<string, { bm: number; unit: string }> = {
    soja:    { bm: 62,  unit: "sc/ha"  },
    milho:   { bm: 120, unit: "sc/ha"  },
    algodao: { bm: 280, unit: "@/ha"   },
    cana:    { bm: 80,  unit: "TCH/ha" },
  }
  const cfg = bmMap[ativ]

  const kpi1: Kpi = cfg && prod != null
    ? { label: "Produção média", value: `${prod} ${cfg.unit}`, sub: isFree ? scoreLabelShort(pct) : `Referência: ${cfg.bm} ${cfg.unit}`, color: col }
    : { label: "Produção média", value: "—", sub: "Dado não informado", color: "#aaa" }

  const delta = cfg && prod != null ? prod - cfg.bm : null
  const kpi2: Kpi = isFree
    ? { label: "Score Operação", value: `${pct}%`, sub: scoreLabelShort(pct), color: col }
    : delta != null
      ? { label: "vs Referência", value: (delta >= 0 ? "+" : "") + delta.toFixed(1) + ` ${cfg!.unit}`, sub: delta >= 0 ? "Acima da referência" : "Abaixo da referência", color: delta >= 0 ? "#15803d" : "#dc2626" }
      : { label: "vs Referência", value: "—", sub: "—", color: "#aaa" }

  const kpi3: Kpi = arren === 0
    ? { label: "Área arrendada", value: "0%", sub: "Terra 100% própria", color: "#15803d" }
    : { label: "Área arrendada", value: `${arren}%`, sub: `Custo ~${arrenSc(arren)} sc/ha`, color: arren <= 15 ? "#d97706" : "#dc2626" }

  return [kpi1, kpi2, kpi3]
}

function b2Kpis(f: FormSnapshot, score: number, isFree = false): Kpi[] {
  const ativ  = f.atividade ?? ""
  const ci    = custoMid(f.custoInsumos ?? "")
  const prod  = parseProd(f)
  const hpt   = f.hectaresPorTrabalhador ?? 200
  const pct   = Math.round(score / 25 * 100)
  const col   = scoreColor(pct)

  // Labour cost estimate
  const labourSc = hpt >= 400 ? 1.0 : hpt >= 300 ? 1.5 : hpt >= 200 ? 2.1 : hpt >= 150 ? 3.0 : 4.0

  // Total ops cost (excl. insumos)
  const arrenCost = arrenSc(f.percentualArrendado ?? 0)
  const fuelCost  = 1.8
  const storCost  = f.temEstruturaPropria ? 1.2 : 2.5
  const maintCost = 2.8
  const admCost   = 3.5
  const totalOps  = arrenCost + labourSc + fuelCost + storCost + maintCost + admCost
  const bmOps     = 14.1

  const unitMap: Record<string, string> = {
    soja: "sc/ha", milho: "sc/ha", algodao: "@/ha", cana: "TCH/ha", gado: "@/UA", outro: "un",
  }
  const unit = unitMap[ativ] ?? "un"
  const pctReceita = prod && prod > 0 ? `${(ci / prod * 100).toFixed(1)}% da receita bruta` : "—"
  const kpi1: Kpi = { label: "Insumos / Defensivos", value: `${ci.toFixed(1)} ${unit}`, sub: pctReceita, color: col }

  const opsDelta = totalOps - bmOps
  const kpi2: Kpi = { label: "Total Custos Op.", value: `${totalOps.toFixed(1)} ${unit}`, sub: isFree ? "Estrutura operacional" : `${opsDelta <= 0 ? "" : "+"}${opsDelta.toFixed(1)} vs referência`, color: opsDelta <= 0 ? "#15803d" : "#d97706" }

  const hptLabel = hpt >= 300 ? `≥ 300 ha/funcionário` : hpt >= 150 ? `${hpt} ha/funcionário` : `< 150 ha/funcionário`
  const kpi3: Kpi = { label: "Mão de obra", value: `${labourSc.toFixed(1)} ${unit}`, sub: hptLabel, color: hpt >= 250 ? "#15803d" : hpt >= 150 ? "#d97706" : "#dc2626" }

  return [kpi1, kpi2, kpi3]
}

function b3Kpis(f: FormSnapshot, score: number): Kpi[] {
  const pct  = Math.round(score / 25 * 100)
  const ativ = f.atividade ?? ""
  const prod = parseProd(f)

  // Recalculate costs (same logic as b2Kpis)
  const ci      = custoMid(f.custoInsumos ?? "")
  const hpt     = f.hectaresPorTrabalhador ?? 200
  const arren   = arrenSc(f.percentualArrendado ?? 0)
  const labour  = hpt >= 400 ? 1.0 : hpt >= 300 ? 1.5 : hpt >= 200 ? 2.1 : hpt >= 150 ? 3.0 : 4.0
  const fuel    = 1.8
  const stor    = f.temEstruturaPropria ? 1.2 : 2.5
  const maint   = 2.8
  const adm     = 3.5
  const totalOps  = arren + labour + fuel + stor + maint + adm
  const totalCusto = ci + totalOps

  const unitMap: Record<string, string> = {
    soja: "sc/ha", milho: "sc/ha", algodao: "@/ha", cana: "TCH/ha", gado: "@/UA",
  }
  const unit = unitMap[ativ] ?? "un"

  // Custo financeiro estimado (taxa Pronamp ~8,5% aa sobre % custeado)
  const custeioRateMap: Record<string, number> = {
    nao_utilizo: 0, "25": 0.25, "26_50": 0.375, "51_75": 0.625, "76_100": 0.875,
  }
  const custeioRate = custeioRateMap[f.percentualCusteio ?? ""] ?? 0
  const finCost = +(totalCusto * custeioRate * 0.085).toFixed(1)

  const hasFinancials = prod != null && ativ !== "outro" && unit !== "un"

  if (hasFinancials) {
    const lo = +(prod! - totalCusto).toFixed(1)
    const ll = +(prod! - totalCusto - finCost).toFixed(1)
    const loColor = lo >= 15 ? "#15803d" : lo >= 5 ? "#d97706" : "#dc2626"
    const llColor = ll >= 10 ? "#15803d" : ll >= 0 ? "#d97706" : "#dc2626"

    const kpi1: Kpi = {
      label: "Custo Total/ha",
      value: `${totalCusto.toFixed(1)} ${unit}`,
      sub: "Insumos + Operacional",
      color: scoreColor(pct),
    }
    const kpi2: Kpi = {
      label: "L.O. estimado",
      value: `${lo >= 0 ? "+" : ""}${lo.toFixed(1)} ${unit}`,
      sub: lo >= 0 ? "Margem operacional positiva" : "Margem operacional negativa",
      color: loColor,
    }
    const kpi3: Kpi = {
      label: "L.L. projetado",
      value: `${ll >= 0 ? "+" : ""}${ll.toFixed(1)} ${unit}`,
      sub: custeioRate > 0 ? `após custo fin. (~${finCost.toFixed(1)} ${unit})` : "sem custo financeiro",
      color: llColor,
    }
    return [kpi1, kpi2, kpi3]
  }

  // Fallback para atividades sem produção quantificada
  const custeioMap: Record<string, [string, string]> = {
    nao_utilizo: ["Não utiliza", "#15803d"],
    "25":        ["≤ 25%",       "#15803d"],
    "26_50":     ["26–50%",      "#d97706"],
    "51_75":     ["51–75%",      "#d97706"],
    "76_100":    ["76–100%",     "#dc2626"],
  }
  const [custeioVal, custeioCol] = custeioMap[f.percentualCusteio ?? ""] ?? ["—", "#aaa"]
  const frustMap = ["Nunca", "Raramente", "Às vezes", "Frequentemente"]
  const frustLabel = frustMap[f.frustracaoSafraIdx ?? 0] ?? "—"
  const frustCol = (f.frustracaoSafraIdx ?? 0) <= 1 ? "#15803d" : (f.frustracaoSafraIdx ?? 0) === 2 ? "#d97706" : "#dc2626"

  const kpi1: Kpi = {
    label: "Trava comercialização",
    value: f.travaComercializacao == null ? "—" : f.travaComercializacao ? "Sim" : "Não",
    sub: f.travaComercializacao ? "Margem protegida" : "Exposição ao preço",
    color: f.travaComercializacao == null ? "#aaa" : f.travaComercializacao ? "#15803d" : "#dc2626",
  }
  const kpi2: Kpi = { label: "Custeio bancário", value: custeioVal, sub: "Dependência de crédito", color: custeioCol }
  const kpi3: Kpi = { label: "Frustração de safra", value: frustLabel, sub: "Últimos 3 anos", color: frustCol }
  return [kpi1, kpi2, kpi3]
}

function sc10page(v: number | null | undefined): number {
  if (v === null || v === undefined) return 0
  if ((v as unknown) === true)  return 10
  if ((v as unknown) === false) return 0
  return v
}

function b4Kpis(f: FormSnapshot, score: number): Kpi[] {
  const pct = Math.round(score / 25 * 100)
  const col = scoreColor(pct)

  const swMap: Record<string, [string, string]> = {
    utilizo_confio:        ["Utiliza", "#15803d"],
    utilizo_sem_seguranca: ["Parcial",  "#d97706"],
    so_escritorio:         ["Limitado", "#d97706"],
    nao_utilizo:           ["Não usa",  "#dc2626"],
  }
  const [swVal, swCol] = swMap[f.usaSoftwareGestao ?? ""] ?? ["—", "#aaa"]

  const sabeCNota    = sc10page(f.sabeCustoPorUnidade)
  const clarezaCNota = sc10page(f.clarezaCustos)
  const kpiColor = (n: number) => n >= 7 ? "#15803d" : n >= 4 ? "#d97706" : "#dc2626"

  const kpi1: Kpi = { label: "Software de gestão", value: swVal, sub: "Controle operacional", color: swCol }
  const kpi2: Kpi = {
    label: "Custo/unidade dominado",
    value: `${sabeCNota}/10`,
    sub: sabeCNota >= 7 ? "Domínio sólido" : sabeCNota >= 4 ? "Domínio parcial" : "Não dominado",
    color: kpiColor(sabeCNota),
  }
  const kpi3: Kpi = {
    label: "Clareza de despesas",
    value: `${clarezaCNota}/10`,
    sub: clarezaCNota >= 7 ? "Visão completa" : clarezaCNota >= 4 ? "Clareza parcial" : "Sem clareza",
    color: kpiColor(clarezaCNota),
  }

  void col
  return [kpi1, kpi2, kpi3]
}

// ── Gauge circular ────────────────────────────────────────────────────────────
function ScoreGauge({ score, nivel }: { score: number; nivel: string }) {
  const r = 62
  const circ = +(2 * Math.PI * r).toFixed(2)
  const offset = +(circ * (1 - score / 100)).toFixed(2)
  const { color, label } = nivelConfig(nivel)
  return (
    <svg width="164" height="164" viewBox="0 0 164 164" aria-label={`Pontuação ${score} de 100 — ${label}`}>
      <circle cx="82" cy="82" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="10" />
      <circle cx="82" cy="82" r={r} fill="none" stroke={color} strokeWidth="10"
        strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
        transform="rotate(-90 82 82)" />
      <text x="82" y="74" textAnchor="middle" fill="white" fontSize="36" fontWeight="900" fontFamily="Arial, sans-serif">{score}</text>
      <text x="82" y="89" textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="10" fontFamily="Arial, sans-serif">de 100</text>
      <text x="82" y="106" textAnchor="middle" fill={color} fontSize="9" fontWeight="800" fontFamily="Arial, sans-serif" letterSpacing="2">{label.toUpperCase()}</text>
    </svg>
  )
}

// ── Radar (light bg) ──────────────────────────────────────────────────────────
function RadarLight({ b1, b2, b3, b4 }: { b1: number; b2: number; b3: number; b4: number }) {
  const cx = 130, cy = 118, maxR = 80
  const n  = [b1 / 25, b2 / 25, b3 / 25, b4 / 25]
  const vx = [cx,               cx + maxR * n[1], cx,               cx - maxR * n[3]]
  const vy = [cy - maxR * n[0], cy,               cy + maxR * n[2], cy             ]
  const pt = (i: number) => `${vx[i].toFixed(1)},${vy[i].toFixed(1)}`
  const dataPath = `M ${pt(0)} L ${pt(1)} L ${pt(2)} L ${pt(3)} Z`
  const grid = (s: number) => `M ${cx},${(cy - maxR * s).toFixed(1)} L ${(cx + maxR * s).toFixed(1)},${cy} L ${cx},${(cy + maxR * s).toFixed(1)} L ${(cx - maxR * s).toFixed(1)},${cy} Z`
  const col = [scoreColor(b1 / 25 * 100), scoreColor(b2 / 25 * 100), scoreColor(b3 / 25 * 100), scoreColor(b4 / 25 * 100)]
  return (
    <svg viewBox="0 0 260 238" width="100%" style={{ maxWidth: 280, display: "block" }}>
      {[0.33, 0.66, 1].map((s, i) => (
        <path key={i} d={grid(s)} fill="none"
          stroke={s === 1 ? "rgba(13,39,68,0.12)" : "rgba(13,39,68,0.06)"}
          strokeWidth={s === 1 ? 1.5 : 1} strokeDasharray={s < 1 ? "3 4" : undefined} />
      ))}
      <line x1={cx} y1={cy} x2={cx} y2={cy - maxR} stroke="rgba(13,39,68,0.1)" strokeWidth="1" />
      <line x1={cx} y1={cy} x2={cx + maxR} y2={cy} stroke="rgba(13,39,68,0.1)" strokeWidth="1" />
      <line x1={cx} y1={cy} x2={cx} y2={cy + maxR} stroke="rgba(13,39,68,0.1)" strokeWidth="1" />
      <line x1={cx} y1={cy} x2={cx - maxR} y2={cy} stroke="rgba(13,39,68,0.1)" strokeWidth="1" />
      <path d={dataPath} fill="rgba(13,39,68,0.07)" stroke="#c9a227" strokeWidth="2.5" strokeLinejoin="round" />
      {[0, 1, 2, 3].map(i => (
        <circle key={i} cx={vx[i]} cy={vy[i]} r="6" fill={col[i]} stroke="white" strokeWidth="1.5" />
      ))}
      <text x={cx} y={cy - maxR - 17} textAnchor="middle" fill="rgba(13,39,68,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.4">OPERAÇÃO</text>
      <text x={cx} y={cy - maxR - 5}  textAnchor="middle" fill={col[0]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">{b1}<tspan fill="rgba(13,39,68,0.3)" fontSize="10">/25</tspan></text>
      <text x={cx + maxR + 9} y={cy - 5} textAnchor="start" fill="rgba(13,39,68,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.4">CUSTOS</text>
      <text x={cx + maxR + 9} y={cy + 9} textAnchor="start" fill={col[1]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">{b2}<tspan fill="rgba(13,39,68,0.3)" fontSize="10">/25</tspan></text>
      <text x={cx} y={cy + maxR + 16} textAnchor="middle" fill="rgba(13,39,68,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.4">FINANCEIRO</text>
      <text x={cx} y={cy + maxR + 28} textAnchor="middle" fill={col[2]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">{b3}<tspan fill="rgba(13,39,68,0.3)" fontSize="10">/25</tspan></text>
      <text x={cx - maxR - 9} y={cy - 5} textAnchor="end" fill="rgba(13,39,68,0.4)" fontSize="8.5" fontFamily="Arial, sans-serif" letterSpacing="1.4">GESTÃO</text>
      <text x={cx - maxR - 9} y={cy + 9} textAnchor="end" fill={col[3]} fontSize="13" fontWeight="900" fontFamily="Arial, sans-serif">{b4}<tspan fill="rgba(13,39,68,0.3)" fontSize="10">/25</tspan></text>
    </svg>
  )
}

// ── B1 Chart: Produção ────────────────────────────────────────────────────────
function B1Chart({ form, score, isFree = false }: { form: FormSnapshot; score: number; isFree?: boolean }) {
  const prod = parseProd(form)
  const ativ = form.atividade ?? ""
  const col  = scoreColor(score / 25 * 100)

  const cfgMap: Record<string, { bm: number; max: number; unit: string; bmLabel: string }> = {
    soja:    { bm: 62,  max: 95,  unit: "sc/ha",  bmLabel: "Referência: 58–65 sc/ha"  },
    milho:   { bm: 120, max: 185, unit: "sc/ha",  bmLabel: "Referência: 110–125 sc/ha" },
    algodao: { bm: 280, max: 420, unit: "@/ha",   bmLabel: "Referência: 260–310 @/ha"  },
    cana:    { bm: 80,  max: 130, unit: "TCH/ha", bmLabel: "Referência: 75–85 TCH/ha"  },
  }
  const c = cfgMap[ativ]
  if (!c || prod == null) return null

  const userPct = Math.min(97, Math.max(4, prod / c.max * 100))
  const bmPct   = Math.min(97, Math.max(4, c.bm  / c.max * 100))

  return (
    <div>
      <p style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 14, fontFamily: "Arial, sans-serif" }}>
        Produção ({c.unit})
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
            <span style={{ fontSize: 12, color: "rgba(13,39,68,0.65)" }}>Sua operação</span>
            <span style={{ fontSize: 14, fontWeight: 900, color: col, fontFamily: "Arial, sans-serif" }}>{prod}</span>
          </div>
          <div style={{ height: 12, borderRadius: 6, background: "rgba(13,39,68,0.07)", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${userPct}%`, background: col, borderRadius: 6 }} />
          </div>
        </div>
        {!isFree && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: "rgba(13,39,68,0.4)" }}>Referência</span>
              <span style={{ fontSize: 12, color: "rgba(13,39,68,0.4)", fontFamily: "Arial, sans-serif" }}>{c.bm}</span>
            </div>
            <div style={{ height: 12, borderRadius: 6, background: "rgba(13,39,68,0.07)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${bmPct}%`, background: "rgba(13,39,68,0.15)", borderRadius: 6 }} />
            </div>
          </div>
        )}
      </div>
      {!isFree && (
        <p style={{ fontSize: 10, color: "rgba(13,39,68,0.35)", marginTop: 10, fontStyle: "italic" }}>{c.bmLabel}</p>
      )}
    </div>
  )
}

// ── B2 Chart: Composição de custos (horizontal bars) ─────────────────────────
function B2CostChart({ form }: { form: FormSnapshot }) {
  const ativ    = form.atividade ?? ""
  const ci      = custoMid(form.custoInsumos ?? "")
  const hpt     = form.hectaresPorTrabalhador ?? 200
  const arren   = arrenSc(form.percentualArrendado ?? 0)
  const labour  = hpt >= 400 ? 1.0 : hpt >= 300 ? 1.5 : hpt >= 200 ? 2.1 : hpt >= 150 ? 3.0 : 4.0
  const fuel    = 1.8
  const storage = form.temEstruturaPropria ? 1.2 : 2.5
  const maint   = 2.8
  const adm     = 3.5

  const unitMap: Record<string, string> = { soja: "sc/ha", milho: "sc/ha", algodao: "@/ha", cana: "TCH/ha", gado: "@/UA" }
  const unit = unitMap[ativ] ?? "un"

  const rows: Array<{ label: string; value: number; highlight: boolean }> = [
    { label: "Insumos",      value: ci,      highlight: true  },
    { label: "Arrendamento", value: arren,   highlight: false },
    { label: "Mão de Obra",  value: labour,  highlight: false },
    { label: "Combustível",  value: fuel,    highlight: false },
    { label: "Armazenagem",  value: storage, highlight: false },
    { label: "Manutenção",   value: maint,   highlight: false },
    { label: "Adm+Fretes",   value: adm,     highlight: false },
  ]
  const maxVal = Math.max(...rows.map(r => r.value), 1)

  return (
    <div>
      <p style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 14, fontFamily: "Arial, sans-serif" }}>
        Composição de custos ({unit})
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {rows.map(({ label, value, highlight }) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, color: "rgba(13,39,68,0.55)", width: 88, flexShrink: 0, textAlign: "right" }}>{label}</span>
            <div style={{ flex: 1, position: "relative", height: 18, borderRadius: 4, background: "rgba(13,39,68,0.06)", overflow: "hidden" }}>
              <div style={{
                position: "absolute", inset: "0 auto 0 0",
                width: `${Math.max(value / maxVal * 100, 2)}%`,
                background: highlight ? "#0d2744" : "#c9a227",
                borderRadius: 4,
              }} />
            </div>
            <span style={{ fontSize: 12, fontWeight: 900, color: highlight ? "#0d2744" : "rgba(13,39,68,0.65)", fontFamily: "Arial, sans-serif", width: 34, textAlign: "right" }}>
              {value.toFixed(1)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── B3 Chart: Indicadores financeiros ────────────────────────────────────────
function B3Chart({ form }: { form: FormSnapshot }) {
  const custeioMap: Record<string, [string, string]> = {
    nao_utilizo: ["Não utiliza", "#15803d"],
    "25":        ["Até 25%",     "#15803d"],
    "26_50":     ["26–50%",      "#d97706"],
    "51_75":     ["51–75%",      "#d97706"],
    "76_100":    ["76–100%",     "#dc2626"],
  }
  const frustMap: [string, string][] = [
    ["Nunca",          "#15803d"],
    ["Raramente",      "#15803d"],
    ["Às vezes",       "#d97706"],
    ["Frequentemente", "#dc2626"],
  ]
  const [custeioLabel, custeioCol] = custeioMap[form.percentualCusteio ?? ""] ?? ["—", "#aaa"]
  const [frustLabel, frustCol]     = frustMap[form.frustracaoSafraIdx ?? 0] ?? ["—", "#aaa"]

  const grid = [
    { label: "Trava comercialização", value: form.travaComercializacao == null ? "—" : form.travaComercializacao ? "Sim" : "Não", col: form.travaComercializacao == null ? "#aaa" : form.travaComercializacao ? "#15803d" : "#dc2626" },
    { label: "Leitura de mercado",    value: form.boaLeituraMercado   == null ? "—" : form.boaLeituraMercado   ? "Sim" : "Não", col: form.boaLeituraMercado   == null ? "#aaa" : form.boaLeituraMercado   ? "#15803d" : "#dc2626" },
    { label: "Custeio bancário",      value: custeioLabel, col: custeioCol },
    { label: "Frustração de safra",   value: frustLabel,   col: frustCol   },
  ]

  return (
    <div>
      <p style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 12, fontFamily: "Arial, sans-serif" }}>
        Indicadores financeiros
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {grid.map(({ label, value, col }) => (
          <div key={label} style={{ background: "rgba(13,39,68,0.03)", borderRadius: 8, padding: "10px 12px", border: `1px solid ${col}28` }}>
            <p style={{ fontSize: 10, color: "rgba(13,39,68,0.45)", marginBottom: 4, lineHeight: 1.3 }}>{label}</p>
            <p style={{ fontSize: 16, fontWeight: 900, color: col, fontFamily: "Arial, sans-serif" }}>{value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── B4 Chart: Práticas de gestão ──────────────────────────────────────────────
function B4Chart({ form }: { form: FormSnapshot }) {
  const swMap: Record<string, [string, string, number]> = {
    utilizo_confio:        ["Utiliza e confia",     "#15803d", 100],
    utilizo_sem_seguranca: ["Utiliza com ressalvas", "#d97706",  60],
    so_escritorio:         ["Só no escritório",      "#d97706",  35],
    nao_utilizo:           ["Não utiliza",           "#dc2626",  10],
  }
  const baseMap: Record<string, [string, string, number]> = {
    dados:       ["Dados e relatórios",  "#15803d", 100],
    misto:       ["Dados + experiência", "#d97706",  65],
    experiencia: ["Experiência",         "#dc2626",  30],
  }
  const [swLabel, swCol, swPct]       = swMap[form.usaSoftwareGestao ?? ""]   ?? ["—", "#aaa", 0]
  const [baseLabel, baseCol, basePct] = baseMap[form.baseDecisoes ?? ""]      ?? ["—", "#aaa", 0]

  const practices = [
    { label: "Software de gestão",    status: swLabel,   col: swCol,   pct: swPct   },
    { label: "Conhece custo/unidade", status: form.sabeCustoPorUnidade ? "Sim" : "Não", col: form.sabeCustoPorUnidade ? "#15803d" : "#dc2626", pct: form.sabeCustoPorUnidade ? 100 : 0 },
    { label: "Clareza de despesas",   status: form.clarezaCustos ? "Sim" : "Não",       col: form.clarezaCustos ? "#15803d" : "#dc2626",       pct: form.clarezaCustos ? 100 : 0       },
    { label: "Base de decisão",       status: baseLabel, col: baseCol, pct: basePct },
    { label: "Reunião de fechamento", status: form.reuniaoFechamento ? "Sim" : "Não",   col: form.reuniaoFechamento ? "#15803d" : "#dc2626",   pct: form.reuniaoFechamento ? 100 : 0   },
  ]

  return (
    <div>
      <p style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 14, fontFamily: "Arial, sans-serif" }}>
        Práticas gerenciais
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
        {practices.map(({ label, status, col, pct }) => (
          <div key={label}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 5 }}>
              <span style={{ fontSize: 11, color: "rgba(13,39,68,0.55)" }}>{label}</span>
              <span style={{ fontSize: 12, fontWeight: 900, color: col, fontFamily: "Arial, sans-serif" }}>{status}</span>
            </div>
            <div style={{ height: 6, borderRadius: 3, background: "rgba(13,39,68,0.07)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: col, borderRadius: 3 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── helpers ───────────────────────────────────────────────────────────────────
function primeiroParagrafo(texto: string): string {
  const i = texto.indexOf('\n\n')
  if (i !== -1 && i < 350) return texto.slice(0, i)
  const sentences = texto.split(/(?<=\.)\s+/)
  return sentences.slice(0, 2).join(' ')
}

// ── BlocoCard (KPI row + 2-col body) ──────────────────────────────────────────
function BlocoCard({
  numero, titulo, score, texto, recomendacoes, chart, kpis, free = false,
}: {
  numero: number; titulo: string; score: number
  texto: string; recomendacoes: string[]
  chart?: React.ReactNode
  kpis: Kpi[]
  free?: boolean
}) {
  const pct = Math.round(score / 25 * 100)
  const col = scoreColor(pct)
  const lbl = scoreLabelShort(pct)
  const arcR    = 13
  const arcCirc = +(2 * Math.PI * arcR).toFixed(2)
  const arcOff  = +(arcCirc * (1 - pct / 100)).toFixed(2)

  return (
    <div style={{ borderRadius: 16, overflow: "hidden", border: "1px solid rgba(13,39,68,0.08)", boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}>

      {/* ── Header ── */}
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
              strokeLinecap="round" strokeDasharray={arcCirc} strokeDashoffset={arcOff}
              transform="rotate(-90 17 17)" />
            <text x="17" y="21" textAnchor="middle" fill="white" fontSize="9.5" fontWeight="900" fontFamily="Arial, sans-serif">{score}</text>
          </svg>
          <span style={{
            fontSize: 10, fontWeight: 900, letterSpacing: "0.08em", textTransform: "uppercase",
            padding: "3px 10px", borderRadius: 999,
            color: col, background: `${col}18`, border: `1px solid ${col}40`,
          }}>{lbl}</span>
        </div>
      </div>

      {/* ── KPI row ── */}
      <div style={{
        background: "#f4f6fa", padding: "16px 24px",
        display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16,
        borderBottom: "1px solid rgba(13,39,68,0.07)",
      }}>
        {kpis.map(kpi => (
          <div key={kpi.label}>
            <p style={{ fontSize: 9, fontWeight: 900, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 3, fontFamily: "Arial, sans-serif" }}>
              {kpi.label}
            </p>
            <p style={{ fontSize: 22, fontWeight: 900, color: kpi.color, fontFamily: "Arial, sans-serif", lineHeight: 1.1, marginBottom: 3 }}>
              {kpi.value}
            </p>
            <p style={{ fontSize: 11, color: "rgba(13,39,68,0.48)", lineHeight: 1.3 }}>
              {kpi.sub}
            </p>
          </div>
        ))}
      </div>

      {/* ── 2-col body ── */}
      <div style={{ background: "white", display: "flex", flexWrap: "wrap", gap: 0 }}>

        {/* Left — chart */}
        <div style={{
          flex: "0 0 260px", minWidth: 0,
          padding: "20px 20px 20px 24px",
          borderRight: "1px solid rgba(13,39,68,0.06)",
        }}>
          {chart}
        </div>

        {/* Right — analysis + recs */}
        <div style={{ flex: "1 1 260px", minWidth: 0, padding: "20px 24px" }}>
          <div style={{ height: 2, borderRadius: 2, marginBottom: 16, background: `linear-gradient(90deg, ${col} 0%, transparent 100%)`, opacity: 0.3 }} />

          {free ? (
            <>
              <p style={{ fontSize: 13.5, color: "rgba(13,39,68,0.75)", lineHeight: 1.85, marginBottom: 20, whiteSpace: "pre-line" }}>
                {texto.replace(/\\n/g, "\n")}
              </p>
              <div style={{
                borderRadius: 12, border: "1.5px dashed rgba(201,162,39,0.45)",
                padding: "18px 20px", background: "rgba(201,162,39,0.05)",
                display: "flex", alignItems: "center", gap: 14,
              }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#c9a227" strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0 }}>
                  <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
                <p style={{ fontSize: 13, color: "rgba(13,39,68,0.6)", margin: 0, lineHeight: 1.5 }}>
                  <strong style={{ color: "rgba(13,39,68,0.8)" }}>{recomendacoes.length} recomendações prioritárias</strong> disponíveis no relatório completo
                </p>
              </div>
            </>
          ) : (
            <>
              <p style={{ fontSize: 13.5, color: "rgba(13,39,68,0.75)", lineHeight: 1.85, marginBottom: 20, whiteSpace: "pre-line" }}>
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
                      <p style={{ fontSize: 13, color: "rgba(13,39,68,0.8)", lineHeight: 1.55 }}>{rec}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Ecossistema Card (B5) ─────────────────────────────────────────────────────
function EcossistemaCard({
  form, score, texto, recomendacoes, free = false,
}: {
  form: FormSnapshot
  score: number
  texto: string
  recomendacoes: string[]
  free?: boolean
}) {
  const profs  = form.profissionais ?? []
  const sat    = form.satisfacaoProfissionais ?? {}
  const b5Pct  = Math.round(score / 25 * 100)
  const col    = scoreColor(b5Pct)
  const lbl    = scoreLabelShort(b5Pct)

  return (
    <div style={{ borderRadius: 16, overflow: "hidden", border: "1px solid rgba(13,39,68,0.08)", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
      {/* Header */}
      <div style={{ background: "#0d2744", padding: "18px 24px", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 9, fontWeight: 900, letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(255,255,255,0.35)", marginBottom: 4, fontFamily: "Arial, sans-serif" }}>
            Bloco 5
          </p>
          <h3 style={{ color: "white", fontWeight: 900, fontSize: 18, fontFamily: "Arial, sans-serif", margin: 0 }}>
            Ecossistema de Assessoria
          </h3>
        </div>
        <div style={{ textAlign: "center", flexShrink: 0 }}>
          <p style={{ fontSize: 30, fontWeight: 900, color: col, fontFamily: "Arial, sans-serif", lineHeight: 1, marginBottom: 2 }}>{score}</p>
          <p style={{ fontSize: 9, color: "rgba(255,255,255,0.35)", fontFamily: "Arial, sans-serif", letterSpacing: "0.1em" }}>de 25 · {lbl}</p>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ background: "rgba(13,39,68,0.04)", padding: "16px 24px", display: "flex", gap: 24, flexWrap: "wrap", borderBottom: "1px solid rgba(13,39,68,0.06)" }}>
        <div>
          <p style={{ fontSize: 9, fontWeight: 900, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 3, fontFamily: "Arial, sans-serif" }}>Profissionais</p>
          <p style={{ fontSize: 22, fontWeight: 900, color: profs.length >= 4 ? "#15803d" : profs.length >= 2 ? "#d97706" : "#dc2626", fontFamily: "Arial, sans-serif", lineHeight: 1.1, marginBottom: 3 }}>{profs.length}</p>
          <p style={{ fontSize: 11, color: "rgba(13,39,68,0.48)" }}>de 7 possíveis</p>
        </div>
        {profs.length > 0 && (
          <div>
            <p style={{ fontSize: 9, fontWeight: 900, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 3, fontFamily: "Arial, sans-serif" }}>Satisfação média</p>
            <p style={{ fontSize: 22, fontWeight: 900, fontFamily: "Arial, sans-serif", lineHeight: 1.1, marginBottom: 3,
              color: (profs.reduce((sum, p) => sum + (sat[p] ?? 5), 0) / profs.length) >= 7 ? "#15803d" : (profs.reduce((sum, p) => sum + (sat[p] ?? 5), 0) / profs.length) >= 5 ? "#d97706" : "#dc2626"
            }}>
              {(profs.reduce((sum, p) => sum + (sat[p] ?? 5), 0) / profs.length).toFixed(1)}
            </p>
            <p style={{ fontSize: 11, color: "rgba(13,39,68,0.48)" }}>de 10</p>
          </div>
        )}
        <div>
          <p style={{ fontSize: 9, fontWeight: 900, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 3, fontFamily: "Arial, sans-serif" }}>Já alinharam</p>
          <p style={{ fontSize: 22, fontWeight: 900, fontFamily: "Arial, sans-serif", lineHeight: 1.1, marginBottom: 3,
            color: form.profissionaisAlinhados ? "#15803d" : form.profissionaisAlinhados === false ? "#dc2626" : "#aaa"
          }}>
            {form.profissionaisAlinhados == null ? "—" : form.profissionaisAlinhados ? "Sim" : "Não"}
          </p>
          <p style={{ fontSize: 11, color: "rgba(13,39,68,0.48)" }}>juntos</p>
        </div>
      </div>

      {/* Body */}
      {free ? (
        <div style={{ background: "white", display: "flex", flexWrap: "wrap", gap: 0 }}>
          {/* Left — professional map (igual ao completo) */}
          <div style={{ flex: "0 0 260px", minWidth: 0, padding: "20px 20px 20px 24px", borderRight: "1px solid rgba(13,39,68,0.06)" }}>
            <p style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 14, fontFamily: "Arial, sans-serif" }}>
              Profissionais contratados
            </p>
            {profs.length === 0 ? (
              <p style={{ fontSize: 13, color: "rgba(13,39,68,0.4)", lineHeight: 1.6, fontStyle: "italic" }}>Nenhum profissional informado.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {profs.map(id => {
                  const s = sat[id] ?? 5
                  const barColor = s >= 7 ? "#15803d" : s >= 5 ? "#d97706" : "#dc2626"
                  return (
                    <div key={id}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: "rgba(13,39,68,0.7)" }}>{PROF_LABELS[id]}</span>
                        <span style={{ fontSize: 11, fontWeight: 900, color: barColor, fontFamily: "Arial, sans-serif" }}>{s}/10</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 3, background: "rgba(13,39,68,0.07)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${s * 10}%`, background: barColor, borderRadius: 3 }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
          {/* Right — análise completa + recs bloqueadas */}
          <div style={{ flex: "1 1 260px", minWidth: 0, padding: "20px 24px" }}>
            <div style={{ height: 2, borderRadius: 2, marginBottom: 16, background: `linear-gradient(90deg, ${col} 0%, transparent 100%)`, opacity: 0.3 }} />
            <p style={{ fontSize: 13.5, color: "rgba(13,39,68,0.75)", lineHeight: 1.85, marginBottom: 20, whiteSpace: "pre-line" }}>
              {texto.replace(/\\n/g, "\n")}
            </p>
            <div style={{
              borderRadius: 12, border: "1.5px dashed rgba(201,162,39,0.45)",
              padding: "18px 20px", background: "rgba(201,162,39,0.05)",
              display: "flex", alignItems: "center", gap: 14,
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#c9a227" strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0 }}>
                <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <p style={{ fontSize: 13, color: "rgba(13,39,68,0.6)", margin: 0, lineHeight: 1.5 }}>
                <strong style={{ color: "rgba(13,39,68,0.8)" }}>{recomendacoes.length} recomendações prioritárias</strong> disponíveis no relatório completo
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ background: "white", display: "flex", flexWrap: "wrap", gap: 0 }}>
          {/* Left — professional map */}
          <div style={{ flex: "0 0 260px", minWidth: 0, padding: "20px 20px 20px 24px", borderRight: "1px solid rgba(13,39,68,0.06)" }}>
            <p style={{ fontSize: 10, fontWeight: 900, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(13,39,68,0.38)", marginBottom: 14, fontFamily: "Arial, sans-serif" }}>
              Profissionais contratados
            </p>
            {profs.length === 0 ? (
              <p style={{ fontSize: 13, color: "rgba(13,39,68,0.4)", lineHeight: 1.6, fontStyle: "italic" }}>Nenhum profissional informado.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {profs.map(id => {
                  const s = sat[id] ?? 5
                  const barColor = s >= 7 ? "#15803d" : s >= 5 ? "#d97706" : "#dc2626"
                  return (
                    <div key={id}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ fontSize: 11, color: "rgba(13,39,68,0.7)" }}>{PROF_LABELS[id]}</span>
                        <span style={{ fontSize: 11, fontWeight: 900, color: barColor, fontFamily: "Arial, sans-serif" }}>{s}/10</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 3, background: "rgba(13,39,68,0.07)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${s * 10}%`, background: barColor, borderRadius: 3 }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Right — analysis + recs */}
          <div style={{ flex: "1 1 260px", minWidth: 0, padding: "20px 24px" }}>
            <div style={{ height: 2, borderRadius: 2, marginBottom: 16, background: `linear-gradient(90deg, ${col} 0%, transparent 100%)`, opacity: 0.3 }} />
            <p style={{ fontSize: 13.5, color: "rgba(13,39,68,0.75)", lineHeight: 1.85, marginBottom: 20, whiteSpace: "pre-line" }}>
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
                    <p style={{ fontSize: 13, color: "rgba(13,39,68,0.8)", lineHeight: 1.55 }}>{rec}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default async function RelatorioPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { id } = await params
  const sp = await searchParams
  const isFree = sp.free === "1"

  const form = decodeAny(id)
  if (!form) notFound()

  const scores = computeScores(form as FormSnapshot)
  const { nivel } = scores
  const nc = nivelConfig(nivel)

  const b1ana = analisarB1(form as FormSnapshot, scores.b1)
  const b2ana = analisarB2(form as FormSnapshot, scores.b2)
  const b3ana = analisarB3(form as FormSnapshot, scores.b3)
  const b4ana = analisarB4(form as FormSnapshot, scores.b4)
  const b5ana = analisarB5(form as FormSnapshot, scores)

  const k1 = b1Kpis(form as FormSnapshot, scores.b1, isFree)
  const k2 = b2Kpis(form as FormSnapshot, scores.b2, isFree)
  const k3 = b3Kpis(form as FormSnapshot, scores.b3)
  const k4 = b4Kpis(form as FormSnapshot, scores.b4)

  const nomeDisplay    = form.nome?.split(" ")[0] ?? "Produtor"
  const atividadeLabel = ATIVIDADE_LABEL[form.atividade ?? ""] ?? form.atividade
  const sistemaLabel   = form.sistemaGado ? SISTEMA_LABEL[form.sistemaGado] : null
  const dataFormatada  = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
  const dataCapt       = dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1)

  return (
    <div style={{ minHeight: "100vh", background: "#eef2f7" }}>

      {/* ── Cabeçalho impressão ── */}
      <div className="hidden print:flex" style={{
        background: "#0d2744",
        WebkitPrintColorAdjust: "exact",
        printColorAdjust: "exact",
        padding: "14px 28px",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
      }}>
        <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={160} height={36} style={{ height: 36, width: "auto" }} />
        <div style={{ textAlign: "right" }}>
          <p style={{ color: "rgba(255,255,255,0.9)", fontSize: 12, fontFamily: "Arial, sans-serif" }}>WhatsApp: (65) 99649-3240</p>
          <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 11, fontFamily: "Arial, sans-serif" }}>oconselhoagro.com.br</p>
        </div>
      </div>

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
          <PrintButton id={id} />
        </div>
      </div>

      {/* ── Hero ── */}
      <div style={{ background: "#0d2744", WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" } as React.CSSProperties}>
        <div style={{ maxWidth: 900, margin: "0 auto", padding: "36px 20px 28px" }}>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 28, alignItems: "center" }}>
            <div style={{ flex: "1 1 260px", minWidth: 0 }}>
              <p style={{ color: "#c9a227", fontSize: 9.5, fontWeight: 900, letterSpacing: "0.22em", textTransform: "uppercase", fontFamily: "Arial, sans-serif", marginBottom: 10 }}>
                O Conselho Agro &nbsp;·&nbsp; Diagnóstico Gerencial
              </p>
              <h1 style={{ color: "white", fontWeight: 900, fontSize: 24, lineHeight: 1.3, fontFamily: "Arial, sans-serif", marginBottom: 6 }}>
                {nomeDisplay}, este é o diagnóstico da sua fazenda
              </h1>
              <p style={{ color: "rgba(255,255,255,0.38)", fontSize: 13, marginBottom: 20 }}>
                {atividadeLabel}{sistemaLabel ? ` · ${sistemaLabel}` : ""} · {dataCapt}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 260 }}>
                {([
                  ["Operação",   scores.b1],
                  ["Custos",     scores.b2],
                  ["Financeiro", scores.b3],
                  ["Gestão",     scores.b4],
                ] as [string, number][]).map(([lbl, s]) => {
                  const p = Math.round(s / 25 * 100)
                  const c = scoreColor(p)
                  return (
                    <div key={lbl} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ color: "rgba(255,255,255,0.38)", fontSize: 11, width: 68, flexShrink: 0 }}>{lbl}</span>
                      <div style={{ flex: 1, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${p}%`, background: c, borderRadius: 2 }} />
                      </div>
                      <span style={{ color: c, fontSize: 11, fontWeight: 900, width: 20, textAlign: "right", flexShrink: 0 }}>{s}</span>
                    </div>
                  )
                })}
              </div>
            </div>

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
        <div style={{ height: 3, background: "linear-gradient(90deg, transparent 0%, #c9a227 20%, #e8c84a 50%, #c9a227 80%, transparent 100%)" }} />
      </div>

      {/* ── Body ── */}
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 16px" }}>

        {/* Banner: versão gratuita ou CTA topo */}
        {isFree ? (
          <div className="print:hidden" style={{
            marginBottom: 24, borderRadius: 16,
            background: "linear-gradient(135deg, #0d2744 0%, #0f3550 100%)",
            border: "1px solid rgba(201,162,39,0.3)", overflow: "hidden",
          }}>
            <div style={{ padding: "18px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <p style={{ fontSize: 9.5, fontWeight: 900, letterSpacing: "0.18em", textTransform: "uppercase", color: "#c9a227", marginBottom: 4, fontFamily: "Arial, sans-serif" }}>
                  Versão gratuita
                </p>
                <p style={{ fontSize: 14, fontWeight: 700, color: "white", marginBottom: 4 }}>
                  Você está vendo uma prévia do diagnóstico
                </p>
                <p style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", lineHeight: 1.5, margin: 0 }}>
                  O relatório completo inclui análise textual por bloco · {(b1ana.recomendacoes.length + b2ana.recomendacoes.length + b3ana.recomendacoes.length + b4ana.recomendacoes.length + b5ana.recomendacoes.length)}+ recomendações personalizadas · mapeamento do ecossistema de assessoria
                </p>
              </div>
              <Link href={`/relatorio/${id}`} style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "12px 24px", borderRadius: 999, background: "#c9a227", color: "#0d2744",
                fontWeight: 900, fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase",
                textDecoration: "none", flexShrink: 0, whiteSpace: "nowrap",
              }}>
                Ver relatório completo
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </Link>
            </div>
          </div>
        ) : (
          <div className="print:hidden" style={{ marginBottom: 24, borderRadius: 16, border: "1px solid rgba(201,162,39,0.2)", background: "rgba(255,255,255,0.85)", overflow: "hidden" }}>
            <div style={{ padding: "16px 24px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <p style={{ fontSize: 9.5, fontWeight: 900, letterSpacing: "0.18em", textTransform: "uppercase", color: "#c9a227", marginBottom: 2, fontFamily: "Arial, sans-serif" }}>Próximo passo</p>
                <p style={{ fontSize: 14, color: "rgba(13,39,68,0.8)" }}>O Conselho Agro foi criado para endereçar exatamente os pontos deste diagnóstico.</p>
              </div>
              <Link href={`/apresentacao/${id}`} style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "12px 24px", borderRadius: 999, background: "#c9a227", color: "#0d2744",
                fontWeight: 900, fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase", textDecoration: "none", flexShrink: 0,
              }}>
                Me inscrever
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </Link>
            </div>
          </div>
        )}

        {/* Intro + Radar */}
        <div style={{
          background: "white", borderRadius: 16, padding: "24px", marginBottom: 20,
          border: "1px solid rgba(13,39,68,0.06)", boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
          display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center",
        }}>
          <div style={{ flex: "1 1 240px", minWidth: 0 }}>
            <p style={{ fontSize: 14, color: "rgba(13,39,68,0.75)", lineHeight: 1.9 }}>
              {nomeDisplay}, esta análise avaliou sua operação em{" "}
              <strong style={{ color: "#0d2744" }}>quatro dimensões estratégicas</strong>:
              estrutura operacional, gestão de custos e comercialização, saúde financeira e maturidade gerencial.
              Seu resultado{" "}
              <strong style={{ color: nc.color }}>Nível {nc.label} ({scores.total}/100)</strong> indica{" "}
              {nivel === "EXCELENTE"
                ? "uma operação no topo da maturidade gerencial do agronegócio brasileiro. O próximo nível é escalar resultados com inteligência coletiva e visão estratégica de longo prazo."
                : nivel === "BOM"
                ? "uma operação bem estruturada, com pontos de excelência que podem ser escalados com apoio especializado."
                : nivel === "MÉDIO"
                ? "uma operação com fundamentos sólidos, mas com gargalos que — uma vez endereçados — podem elevar significativamente sua margem e competitividade."
                : "oportunidades de melhoria estrutural relevantes em múltiplas frentes. Um conselho especializado pode acelerar essa transformação."}
            </p>
          </div>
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
            kpis={k1} free={isFree}
            chart={<B1Chart form={form as FormSnapshot} score={scores.b1} isFree={isFree} />}
          />
          <BlocoCard
            numero={2} titulo="Custos & Comercialização"
            score={scores.b2} texto={b2ana.texto} recomendacoes={b2ana.recomendacoes}
            kpis={k2} free={isFree}
            chart={<B2CostChart form={form as FormSnapshot} />}
          />
          <BlocoCard
            numero={3} titulo="Saúde Financeira"
            score={scores.b3} texto={b3ana.texto} recomendacoes={b3ana.recomendacoes}
            kpis={k3} free={isFree}
            chart={<B3Chart form={form as FormSnapshot} />}
          />
          <BlocoCard
            numero={4} titulo="Maturidade Gerencial"
            score={scores.b4} texto={b4ana.texto} recomendacoes={b4ana.recomendacoes}
            kpis={k4} free={isFree}
            chart={<B4Chart form={form as FormSnapshot} />}
          />
          <EcossistemaCard
            form={form as FormSnapshot}
            score={scores.b5}
            texto={b5ana.texto}
            recomendacoes={b5ana.recomendacoes}
            free={isFree}
          />
        </div>

        {/* CTA rodapé */}
        <div className="print:hidden" style={{
          marginTop: 32, borderRadius: 16, background: "#0d2744",
          textAlign: "center", padding: "40px 32px",
        }}>
          {isFree ? (
            <>
              <p style={{ color: "#c9a227", fontSize: 9.5, fontWeight: 900, letterSpacing: "0.22em", textTransform: "uppercase", marginBottom: 12, fontFamily: "Arial, sans-serif" }}>Relatório completo</p>
              <h2 style={{ color: "white", fontWeight: 900, fontSize: 22, marginBottom: 12, fontFamily: "Arial, sans-serif", lineHeight: 1.3 }}>
                Você viu os números. Agora veja o que fazer com eles.
              </h2>
              <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 14, maxWidth: 440, margin: "0 auto 28px", lineHeight: 1.65 }}>
                O relatório completo inclui a análise textual de cada bloco, {b1ana.recomendacoes.length + b2ana.recomendacoes.length + b3ana.recomendacoes.length + b4ana.recomendacoes.length}+ recomendações prioritárias e o mapeamento do seu ecossistema de assessoria — com cruzamento entre seus profissionais e seus pontos fracos.
              </p>
              <Link href={`/relatorio/${id}`} style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "16px 32px", borderRadius: 999, background: "#c9a227", color: "#0d2744",
                fontWeight: 900, fontSize: 14, letterSpacing: "0.06em", textTransform: "uppercase",
                textDecoration: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.25)",
              }}>
                Ver relatório completo
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </Link>
            </>
          ) : (
            <>
              <p style={{ color: "#c9a227", fontSize: 9.5, fontWeight: 900, letterSpacing: "0.22em", textTransform: "uppercase", marginBottom: 12, fontFamily: "Arial, sans-serif" }}>Próximo passo</p>
              <h2 style={{ color: "white", fontWeight: 900, fontSize: 22, marginBottom: 12, fontFamily: "Arial, sans-serif", lineHeight: 1.3 }}>
                O Conselho Agro foi criado para resolver exatamente isso
              </h2>
              <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 14, maxWidth: 420, margin: "0 auto 28px", lineHeight: 1.65 }}>
                Um conselho de especialistas dedicado ao seu negócio rural — financeiro, jurídico, comercial, sucessório e operacional.
              </p>
              <Link href={`/apresentacao/${id}`} style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "16px 32px", borderRadius: 999, background: "#c9a227", color: "#0d2744",
                fontWeight: 900, fontSize: 14, letterSpacing: "0.06em", textTransform: "uppercase",
                textDecoration: "none", boxShadow: "0 4px 20px rgba(0,0,0,0.25)",
              }}>
                Me inscrever no Conselho Agro
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </Link>
            </>
          )}
        </div>

        {/* Rodapé impressão */}
        <div className="hidden print:flex" style={{ alignItems: "center", justifyContent: "space-between", gap: 16, paddingTop: 20, borderTop: "1px solid rgba(13,39,68,0.1)", marginTop: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Image src="/logos/logo-raccolto.svg" alt="Raccolto" width={80} height={24} style={{ height: 24, width: "auto", opacity: 0.7 }} />
            <div style={{ width: 1, height: 28, background: "rgba(13,39,68,0.12)" }} />
            <div>
              <p style={{ color: "rgba(13,39,68,0.5)", fontSize: 11, fontFamily: "Arial, sans-serif" }}>@raccolto_gestao</p>
              <p style={{ color: "rgba(13,39,68,0.5)", fontSize: 11, fontFamily: "Arial, sans-serif" }}>contato@raccolto.com.br</p>
            </div>
          </div>
          <p style={{ color: "rgba(13,39,68,0.3)", fontSize: 11, textAlign: "right", fontFamily: "Arial, sans-serif" }}>
            O Conselho Agro · Diagnóstico Gerencial · {dataFormatada}
          </p>
        </div>
      </div>
    </div>
  )
}
