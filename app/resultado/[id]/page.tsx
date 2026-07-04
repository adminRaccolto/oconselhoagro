import { notFound } from "next/navigation"
import { decodeRelatorio } from "@/lib/diagnostico-codec"
import { VideoGate } from "./VideoGate"

export default async function ResultadoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const form = decodeRelatorio(id)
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
