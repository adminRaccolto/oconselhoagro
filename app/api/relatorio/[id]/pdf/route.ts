import { NextRequest, NextResponse } from "next/server"
import { renderToBuffer } from "@react-pdf/renderer"
import { decodeRelatorio } from "@/lib/diagnostico-codec"
import {
  computeScores,
  analisarB1, analisarB2, analisarB3, analisarB4,
} from "@/lib/diagnostico-score"
import { RelatorioPDF } from "@/lib/relatorio-pdf"

export const dynamic = "force-dynamic"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const form = decodeRelatorio(id)
  if (!form) return NextResponse.json({ error: "Token inválido" }, { status: 400 })

  const scores = computeScores(form)
  const b1 = analisarB1(form, scores.b1)
  const b2 = analisarB2(form, scores.b2)
  const b3 = analisarB3(form, scores.b3)
  const b4 = analisarB4(form, scores.b4)

  const buffer = await renderToBuffer(
    RelatorioPDF({ form, scores, b1, b2, b3, b4 })
  )

  const nome = form.nome?.split(" ")[0] ?? "produtor"
  const slug = nome.toLowerCase().replace(/\s+/g, "-")

  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="diagnostico-${slug}.pdf"`,
    },
  })
}
