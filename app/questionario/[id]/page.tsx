import { notFound } from "next/navigation"
import { decodeLead } from "@/lib/lead-codec"
import { QuestionarioForm } from "./QuestionarioForm"

export const metadata = {
  title: "Questionário — O Conselho Agro",
}

export default async function QuestionarioPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const lead = decodeLead(id)
  if (!lead) notFound()

  return <QuestionarioForm leadId={id} lead={lead} />
}
