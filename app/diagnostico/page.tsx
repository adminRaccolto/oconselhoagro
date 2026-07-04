import type { Metadata } from "next"
import Image from "next/image"
import { DiagnosticoForm } from "@/components/DiagnosticoForm"

export const metadata: Metadata = {
  title: "Diagnóstico Gratuito | O Conselho Agro",
  description: "Receba um diagnóstico personalizado da sua propriedade e descubra o que está freando o crescimento do seu negócio rural.",
}

export default function DiagnosticoPage() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-12 overflow-hidden">

      {/* ── Background — foto de campo com gradiente ── */}
      <div className="absolute inset-0 z-0">
        <Image
          src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1920&q=80"
          alt=""
          fill
          className="object-cover object-center"
          sizes="100vw"
          priority
        />
        {/* Gradiente escuro para contraste */}
        <div className="absolute inset-0 bg-linear-to-b from-[#0a1f38]/90 via-[#0d2744]/80 to-[#0a1f38]/95" />
        {/* Vinheta nas bordas */}
        <div className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse at center, transparent 40%, rgba(5,14,27,.6) 100%)" }} />
      </div>

      {/* ── Conteúdo central ── */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-8">

        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <Image
            src="/logos/oconselhoagro_br.png"
            alt="O Conselho Agro"
            width={220}
            height={52}
            className="h-11 w-auto"
            priority
          />
          <div className="h-px w-12 bg-gold/40" />
          <p className="text-gold/70 text-[10px] font-bold tracking-[0.25em] uppercase">
            Um produto Raccolto
          </p>
        </div>

        {/* Headline */}
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/25 text-gold text-[10px] font-bold tracking-[0.18em] uppercase mb-4">
            Gratuito e sem compromisso
          </span>
          <h1 className="font-heading font-black text-white text-2xl sm:text-3xl leading-tight">
            Somente podemos traçar um caminho<br />
            <span className="text-gold">a partir do momento que</span><br />
            sabemos onde estamos
          </h1>
          <p className="text-white/50 text-sm mt-3 leading-relaxed">
            Responda algumas perguntas e receba um diagnóstico<br className="hidden sm:block" />
            personalizado — direto no seu e-mail.
          </p>
        </div>

        {/* Glass card com o formulário */}
        <div
          className="w-full rounded-2xl p-7"
          style={{
            background: "rgba(255, 255, 255, 0.07)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            border: "1px solid rgba(255, 255, 255, 0.13)",
            boxShadow: "0 24px 64px rgba(0, 0, 0, 0.40), inset 0 1px 0 rgba(255,255,255,0.10)",
          }}
        >
          <DiagnosticoForm dark />
        </div>

        {/* Rodapé discreto */}
        <p className="text-white/20 text-xs tracking-wide text-center">
          100% gratuito · Sem spam · Dados protegidos
        </p>
      </div>
    </div>
  )
}
