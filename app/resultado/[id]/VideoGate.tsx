"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"

declare global {
  interface Window {
    YT: {
      Player: new (
        elementId: string,
        options: {
          videoId: string
          playerVars?: Record<string, number | string>
          events?: {
            onReady?: (e: { target: { playVideo: () => void } }) => void
            onStateChange?: (e: { data: number }) => void
          }
        }
      ) => void
      PlayerState: { ENDED: number; PLAYING: number; PAUSED: number }
    }
    onYouTubeIframeAPIReady: () => void
  }
}

export function VideoGate({
  videoId,
  relatorioId,
  nomeDisplay,
}: {
  videoId: string
  relatorioId: string
  nomeDisplay: string
}) {
  const router = useRouter()
  const [unlocked, setUnlocked] = useState(false)
  const [apiReady, setApiReady] = useState(false)
  const playerRef = useRef<boolean>(false)

  const initPlayer = useCallback(() => {
    if (playerRef.current) return
    playerRef.current = true
    new window.YT.Player("yt-player", {
      videoId,
      playerVars: { rel: 0, modestbranding: 1, controls: 1 },
      events: {
        onStateChange: (e) => {
          if (e.data === 0) setUnlocked(true) // 0 = ENDED
        },
      },
    })
  }, [videoId])

  useEffect(() => {
    if (!videoId) { setUnlocked(true); return }

    if (window.YT && window.YT.Player) {
      setApiReady(true)
      initPlayer()
      return
    }

    const existing = document.getElementById("yt-api-script")
    if (!existing) {
      const tag = document.createElement("script")
      tag.id = "yt-api-script"
      tag.src = "https://www.youtube.com/iframe_api"
      document.head.appendChild(tag)
    }

    window.onYouTubeIframeAPIReady = () => {
      setApiReady(true)
      initPlayer()
    }

    return () => {
      // Keep the callback on unmount — player may not have initialized yet
    }
  }, [videoId, initPlayer])

  function handleVerResultado() {
    router.push(`/relatorio/${relatorioId}`)
  }

  return (
    <div className="min-h-screen bg-[#0d2744] flex flex-col">

      {/* Header */}
      <div className="px-6 py-4 border-b border-white/10">
        <Link href="/">
          <Image
            src="/logos/oconselhoagro_br.png"
            alt="O Conselho Agro"
            width={140}
            height={30}
            className="h-7 w-auto"
          />
        </Link>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl">

          {/* Heading */}
          <div className="text-center mb-8">
            <p className="text-gold text-[10px] font-heading font-bold tracking-[0.2em] uppercase mb-3">
              Seu diagnóstico está pronto
            </p>
            <h1 className="text-white font-heading font-black text-2xl sm:text-3xl leading-tight mb-3">
              {nomeDisplay}, assista antes<br className="hidden sm:block" /> de ver os resultados
            </h1>
            <p className="text-white/45 text-sm max-w-sm mx-auto leading-relaxed">
              Preparamos um vídeo especial para contextualizar o seu diagnóstico.
              O botão de acesso é liberado ao final.
            </p>
          </div>

          {/* Video container */}
          <div className="relative w-full rounded-2xl overflow-hidden shadow-2xl shadow-black/40 border border-white/10 bg-black mb-6">
            {videoId ? (
              <div className="relative pb-[56.25%] h-0">
                <div
                  id="yt-player"
                  className="absolute inset-0 w-full h-full"
                />
                {!apiReady && (
                  <div className="absolute inset-0 flex items-center justify-center bg-navy/80">
                    <div className="w-10 h-10 rounded-full border-2 border-gold/40 border-t-gold animate-spin" />
                  </div>
                )}
              </div>
            ) : (
              /* Placeholder quando vídeo não configurado */
              <div className="pb-[56.25%] relative bg-navy/60">
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                  <div className="w-16 h-16 rounded-full bg-gold/20 border border-gold/40 flex items-center justify-center">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="text-gold ml-1">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                  <p className="text-white/40 text-xs">Vídeo em breve</p>
                </div>
              </div>
            )}
          </div>

          {/* Button area */}
          <div className="text-center">
            {unlocked ? (
              <div className="flex flex-col items-center gap-3">
                <p className="text-emerald-400 text-xs font-heading font-bold tracking-widest uppercase flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-400/20 border border-emerald-400/50 flex items-center justify-center">
                    <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  Vídeo concluído — resultado liberado
                </p>
                <button
                  onClick={handleVerResultado}
                  className="inline-flex items-center gap-3 px-10 py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 active:scale-95 transition-all shadow-lg shadow-black/30 animate-pulse"
                  style={{ animationDuration: "2s" }}
                >
                  Ver Meu Diagnóstico
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <p className="text-white/30 text-xs font-heading font-semibold tracking-wide flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="opacity-60">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  Assista o vídeo completo para liberar
                </p>
                <button
                  disabled
                  className="inline-flex items-center gap-3 px-10 py-4 rounded-full bg-white/10 text-white/25 font-heading font-black text-sm tracking-wide uppercase cursor-not-allowed border border-white/10"
                >
                  Ver Meu Diagnóstico
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-white/10 text-center">
        <p className="text-white/20 text-xs font-heading tracking-wide">
          O Conselho Agro · Um produto Raccolto
        </p>
      </div>
    </div>
  )
}
