"use client"

export function PrintButton() {
  function handlePrint() {
    window.print()
  }

  return (
    <button
      onClick={handlePrint}
      className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gold text-navy font-heading font-black text-xs tracking-wide uppercase hover:bg-yellow-400 transition-colors"
    >
      <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
        <path d="M6 9V2h12v7" /><rect x="6" y="14" width="12" height="8" rx="1" />
        <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      </svg>
      Baixar PDF
    </button>
  )
}
