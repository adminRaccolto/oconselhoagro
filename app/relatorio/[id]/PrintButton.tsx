"use client"

import { useState } from "react"

interface Props { id: string }

export function PrintButton({ id }: Props) {
  const [downloading, setDownloading] = useState(false)

  async function handleDownload() {
    setDownloading(true)
    try {
      const res = await fetch(`/api/relatorio/${id}/pdf`)
      if (!res.ok) throw new Error("Falha ao gerar PDF")
      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement("a")
      a.href     = url
      a.download = "diagnostico-conselho-agro.pdf"
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch {
      // fallback para impressão nativa caso a API falhe
      window.print()
    } finally {
      setDownloading(false)
    }
  }

  return (
    <button
      onClick={handleDownload}
      disabled={downloading}
      className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gold text-navy font-heading font-black text-xs tracking-wide uppercase hover:bg-yellow-400 transition-colors disabled:opacity-60"
    >
      {downloading ? (
        <>
          <div className="w-3.5 h-3.5 rounded-full border-2 border-navy/30 border-t-navy animate-spin" />
          Gerando…
        </>
      ) : (
        <>
          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Baixar PDF
        </>
      )}
    </button>
  )
}
