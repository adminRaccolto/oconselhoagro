import React from "react"
import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer"
import type { FormSnapshot, Scores } from "./diagnostico-score"

const NAVY   = "#0d2744"
const GOLD   = "#c9a227"
const WHITE  = "#ffffff"
const LIGHT  = "#f5f7fa"
const MUTED  = "#8a99a8"
const GREEN  = "#15803d"
const AMBER  = "#d97706"
const RED    = "#dc2626"

const ATIVIDADE: Record<string, string> = {
  soja: "Soja", milho: "Milho", algodao: "Algodão",
  cana: "Cana-de-Açúcar", gado: "Pecuária", outro: "Outra",
}

const BLOCOS = [
  { key: "b1", titulo: "Operação & Estrutura",   max: 25 },
  { key: "b2", titulo: "Custos & Comercialização", max: 25 },
  { key: "b3", titulo: "Saúde Financeira",          max: 25 },
  { key: "b4", titulo: "Maturidade Gerencial",       max: 25 },
]

function nivelColor(nivel: string) {
  if (nivel === "EXCELENTE") return "#0369a1"
  if (nivel === "BOM")       return GREEN
  if (nivel === "MÉDIO")     return AMBER
  return RED
}
function nivelLabel(nivel: string) {
  if (nivel === "EXCELENTE") return "Excelente"
  if (nivel === "BOM")       return "Bom"
  if (nivel === "MÉDIO")     return "Atenção"
  return "Crítico"
}
function scoreColor(pct: number) {
  if (pct >= 75) return GREEN
  if (pct >= 50) return AMBER
  return RED
}

const s = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    backgroundColor: WHITE,
    paddingTop: 0,
    paddingBottom: 32,
    paddingHorizontal: 0,
  },

  // ── Header ──────────────────────────────────────────────────────────────
  header: {
    backgroundColor: NAVY,
    paddingHorizontal: 36,
    paddingTop: 28,
    paddingBottom: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  headerTitle: {
    color: WHITE,
    fontSize: 20,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.5,
  },
  headerSub: {
    color: GOLD,
    fontSize: 8,
    letterSpacing: 1.5,
    marginBottom: 2,
    fontFamily: "Helvetica",
  },
  headerDate: {
    color: "#8a9ab0",
    fontSize: 8,
    textAlign: "right",
  },

  // ── Body ─────────────────────────────────────────────────────────────────
  body: {
    paddingHorizontal: 36,
    paddingTop: 20,
  },

  // ── Produtor card ────────────────────────────────────────────────────────
  prodCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: LIGHT,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginBottom: 20,
  },
  prodName: {
    color: NAVY,
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
  },
  prodSub: {
    color: MUTED,
    fontSize: 9,
    marginTop: 2,
  },
  nivelBadge: {
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignItems: "center",
  },
  nivelLabel: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: WHITE,
  },
  nivelSub: {
    fontSize: 7,
    color: "rgba(255,255,255,0.7)",
    marginTop: 1,
  },

  // ── Scores grid ──────────────────────────────────────────────────────────
  scoresRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 24,
  },
  scoreCard: {
    flex: 1,
    backgroundColor: LIGHT,
    borderRadius: 8,
    padding: 12,
  },
  scoreLabel: {
    fontSize: 7,
    color: MUTED,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  scoreNum: {
    fontSize: 22,
    fontFamily: "Helvetica-Bold",
    marginBottom: 4,
  },
  barTrack: {
    height: 4,
    backgroundColor: "#dde3ea",
    borderRadius: 2,
    marginBottom: 4,
  },
  barFill: {
    height: 4,
    borderRadius: 2,
  },
  scoreOf: {
    fontSize: 7,
    color: MUTED,
  },

  // ── Section header ───────────────────────────────────────────────────────
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    marginTop: 4,
  },
  sectionAccent: {
    width: 3,
    height: 14,
    backgroundColor: GOLD,
    borderRadius: 2,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: NAVY,
    flex: 1,
  },
  sectionScore: {
    fontSize: 9,
    color: MUTED,
  },

  // ── Analysis text ────────────────────────────────────────────────────────
  analiseBox: {
    backgroundColor: LIGHT,
    borderRadius: 6,
    padding: 12,
    marginBottom: 10,
  },
  analiseText: {
    fontSize: 8.5,
    color: "#3a4a5a",
    lineHeight: 1.55,
  },

  // ── Recommendations ──────────────────────────────────────────────────────
  recsTitle: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: GOLD,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  recRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 5,
  },
  recDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: `${GOLD}22`,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
    marginTop: 0.5,
    flexShrink: 0,
  },
  recDotNum: {
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    color: GOLD,
  },
  recText: {
    fontSize: 8.5,
    color: "#3a4a5a",
    lineHeight: 1.5,
    flex: 1,
  },

  divider: {
    height: 1,
    backgroundColor: "#e8ecf0",
    marginVertical: 16,
  },

  // ── Footer ───────────────────────────────────────────────────────────────
  footer: {
    position: "absolute",
    bottom: 16,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerText: {
    fontSize: 7,
    color: MUTED,
  },
  footerBrand: {
    fontSize: 7,
    color: GOLD,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.5,
  },

  pageBreakBefore: {
    marginTop: 0,
  },
})

interface Props {
  form: FormSnapshot
  scores: Scores
  b1: { texto: string; recomendacoes: string[] }
  b2: { texto: string; recomendacoes: string[] }
  b3: { texto: string; recomendacoes: string[] }
  b4: { texto: string; recomendacoes: string[] }
}

function ScoreCard({ titulo, score, max }: { titulo: string; score: number; max: number }) {
  const pct = Math.round((score / max) * 100)
  const color = scoreColor(pct)
  return (
    <View style={s.scoreCard}>
      <Text style={s.scoreLabel}>{titulo}</Text>
      <Text style={[s.scoreNum, { color }]}>{score}</Text>
      <View style={s.barTrack}>
        <View style={[s.barFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={s.scoreOf}>{pct}% de 25 pts</Text>
    </View>
  )
}

function BlocoAnalise({
  titulo, score, max, texto, recomendacoes,
}: {
  titulo: string; score: number; max: number
  texto: string; recomendacoes: string[]
}) {
  const pct = Math.round((score / max) * 100)
  return (
    <View>
      <View style={s.sectionHeader}>
        <View style={s.sectionAccent} />
        <Text style={s.sectionTitle}>{titulo}</Text>
        <Text style={s.sectionScore}>{score}/{max} pts · {pct}%</Text>
      </View>

      <View style={s.analiseBox}>
        <Text style={s.analiseText}>
          {texto.replace(/\n\n/g, " ").slice(0, 500)}
          {texto.length > 500 ? "…" : ""}
        </Text>
      </View>

      <Text style={s.recsTitle}>Recomendações</Text>
      {recomendacoes.slice(0, 3).map((rec, i) => (
        <View key={i} style={s.recRow}>
          <View style={s.recDot}>
            <Text style={s.recDotNum}>{i + 1}</Text>
          </View>
          <Text style={s.recText}>{rec}</Text>
        </View>
      ))}
    </View>
  )
}

export function RelatorioPDF({ form, scores, b1, b2, b3, b4 }: Props) {
  const data = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })
  const atividade = ATIVIDADE[form.atividade] ?? form.atividade
  const nc = nivelColor(scores.nivel)
  const blocoAnalises = [
    { ...BLOCOS[0], score: scores.b1, analise: b1 },
    { ...BLOCOS[1], score: scores.b2, analise: b2 },
    { ...BLOCOS[2], score: scores.b3, analise: b3 },
    { ...BLOCOS[3], score: scores.b4, analise: b4 },
  ]

  return (
    <Document
      title={`Diagnóstico — ${form.nome}`}
      author="O Conselho Agro"
      subject="Diagnóstico de Posicionamento Gerencial"
      creator="oconselhoagro.com.br"
    >
      {/* ── Página 1: resumo + scores + blocos 1 e 2 ── */}
      <Page size="A4" style={s.page}>

        {/* Header */}
        <View style={s.header}>
          <View>
            <Text style={s.headerSub}>O CONSELHO AGRO</Text>
            <Text style={s.headerTitle}>Diagnóstico de Posicionamento Gerencial</Text>
          </View>
          <Text style={s.headerDate}>{data}</Text>
        </View>

        <View style={s.body}>

          {/* Produtor card */}
          <View style={s.prodCard}>
            <View>
              <Text style={s.prodName}>{form.nome}</Text>
              <Text style={s.prodSub}>Atividade: {atividade}</Text>
            </View>
            <View style={[s.nivelBadge, { backgroundColor: nc }]}>
              <Text style={s.nivelLabel}>{nivelLabel(scores.nivel)}</Text>
              <Text style={s.nivelSub}>Score total: {scores.total}/100</Text>
            </View>
          </View>

          {/* Scores grid */}
          <View style={s.scoresRow}>
            {blocoAnalises.map(b => (
              <ScoreCard key={b.key} titulo={b.titulo} score={b.score} max={b.max} />
            ))}
          </View>

          <View style={s.divider} />

          {/* Blocos 1 e 2 */}
          <BlocoAnalise titulo={blocoAnalises[0].titulo} score={blocoAnalises[0].score} max={blocoAnalises[0].max}
            texto={b1.texto} recomendacoes={b1.recomendacoes} />

          <View style={s.divider} />

          <BlocoAnalise titulo={blocoAnalises[1].titulo} score={blocoAnalises[1].score} max={blocoAnalises[1].max}
            texto={b2.texto} recomendacoes={b2.recomendacoes} />

        </View>

        <View style={s.footer} fixed>
          <Text style={s.footerText}>Confidencial · {form.nome} · oconselhoagro.com.br</Text>
          <Text style={s.footerBrand}>O CONSELHO AGRO</Text>
        </View>
      </Page>

      {/* ── Página 2: blocos 3 e 4 ── */}
      <Page size="A4" style={s.page}>

        <View style={s.header}>
          <View>
            <Text style={s.headerSub}>O CONSELHO AGRO</Text>
            <Text style={s.headerTitle}>Diagnóstico de Posicionamento Gerencial</Text>
          </View>
          <Text style={s.headerDate}>{data}</Text>
        </View>

        <View style={s.body}>

          <BlocoAnalise titulo={blocoAnalises[2].titulo} score={blocoAnalises[2].score} max={blocoAnalises[2].max}
            texto={b3.texto} recomendacoes={b3.recomendacoes} />

          <View style={s.divider} />

          <BlocoAnalise titulo={blocoAnalises[3].titulo} score={blocoAnalises[3].score} max={blocoAnalises[3].max}
            texto={b4.texto} recomendacoes={b4.recomendacoes} />

          <View style={s.divider} />

          {/* Rodapé de encerramento */}
          <View style={{ backgroundColor: NAVY, borderRadius: 8, padding: 18, marginTop: 8 }}>
            <Text style={{ color: GOLD, fontSize: 8, fontFamily: "Helvetica-Bold", letterSpacing: 1.2, marginBottom: 6 }}>
              PRÓXIMO PASSO
            </Text>
            <Text style={{ color: WHITE, fontSize: 10, fontFamily: "Helvetica-Bold", marginBottom: 6, lineHeight: 1.4 }}>
              Este diagnóstico é a porta de entrada para O Conselho Agro — um ecossistema de inteligência integrada para o Empresário Rural.
            </Text>
            <Text style={{ color: "#8a9ab0", fontSize: 8, lineHeight: 1.5 }}>
              Acesse oconselhoagro.com.br para conhecer como o conselho pode transformar a gestão da sua fazenda.
            </Text>
          </View>

        </View>

        <View style={s.footer} fixed>
          <Text style={s.footerText}>Confidencial · {form.nome} · oconselhoagro.com.br</Text>
          <Text style={s.footerBrand}>O CONSELHO AGRO</Text>
        </View>
      </Page>
    </Document>
  )
}
