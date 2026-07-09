import { notFound } from "next/navigation"
import { decodeRelatorio } from "@/lib/diagnostico-codec"
import { CheckoutForm } from "./CheckoutForm"

export const metadata = {
  title: "Pagamento — O Conselho Agro",
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const form = decodeRelatorio(id)
  if (!form) notFound()

  // Tenta buscar preço atual do MentoraSys; env vars como fallback
  let valorMensal = parseFloat(process.env.INSCRICAO_VALOR ?? "1500")
  let valorAnual  = parseFloat(process.env.INSCRICAO_VALOR_ANUAL ?? "5124")

  try {
    const baseUrl = process.env.MENTORASYS_BASE_URL ?? "https://app.raccolto.com.br"
    const res = await fetch(`${baseUrl}/api/produtos/conselho_agro`, {
      cache: "no-store",
    })
    if (res.ok) {
      const produto = await res.json()
      if (typeof produto.valor_anual === "number" && produto.valor_anual > 0) {
        valorAnual = produto.valor_anual
      }
      if (typeof produto.valor_mensal === "number" && produto.valor_mensal > 0) {
        valorMensal = produto.valor_mensal
      }
    }
  } catch {
    // fallback silencioso para env vars
  }

  return (
    <CheckoutForm
      id={id}
      nome={form.nome ?? ""}
      email={form.email ?? ""}
      valorMensal={valorMensal}
      valorAnual={valorAnual}
    />
  )
}
