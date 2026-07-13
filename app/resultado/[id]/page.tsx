import { notFound } from "next/navigation"
import { decodeAny } from "@/lib/diagnostico-crypto"
import { VideoGate } from "./VideoGate"

export default async function ResultadoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const form = decodeAny(id)
  if (!form) notFound()

  const nomeDisplay = form.nome?.split(" ")[0] ?? "Produtor"
  const videoId = process.env.NEXT_PUBLIC_YOUTUBE_VIDEO_ID ?? ""

  return (
    <VideoGate
      videoId={videoId}
      relatorioId={id}
      nomeDisplay={nomeDisplay}
    />
  )
}
