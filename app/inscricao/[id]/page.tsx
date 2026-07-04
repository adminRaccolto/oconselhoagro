import { notFound } from "next/navigation"
import { decodeRelatorio } from "@/lib/diagnostico-codec"
import { InscricaoForm } from "./InscricaoForm"

export const metadata = {
  title: "Inscrição — O Conselho Agro",
}

export default async function InscricaoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const form = decodeRelatorio(id)
  if (!form) notFound()

  // Extract what we know from the diagnostic token
  const nome = form.nome ?? ""
  const email = form.email ?? ""
  // telefone is not in FormSnapshot but may come from a future field
  const telefone = ""  // not stored in FormSnapshot; provided by CRM lookup

  return (
    <InscricaoForm
      id={id}
      nome={nome}
      email={email}
      telefone={telefone}
    />
  )
}
