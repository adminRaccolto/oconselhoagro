import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Diagnóstico Gratuito | O Conselho Agro",
  description: "Em 3 minutos, descubra onde sua fazenda está e o que está freando o crescimento do seu negócio rural.",
}

const dimensoes = [
  {
    titulo: "Operação",
    descricao: "Eficiência dos processos produtivos e uso dos recursos da fazenda.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="12" stroke="#C9A227" strokeWidth="1.5" strokeOpacity="0.4"/>
        <path d="M8 14h12M14 8v12" stroke="#C9A227" strokeWidth="1.8" strokeLinecap="round"/>
        <circle cx="14" cy="14" r="2.5" fill="#C9A227"/>
      </svg>
    ),
  },
  {
    titulo: "Custos",
    descricao: "Estrutura de custos, controle de insumos e relação custo-benefício.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="12" stroke="#C9A227" strokeWidth="1.5" strokeOpacity="0.4"/>
        <path d="M9 19L13 13L17 16L21 9" stroke="#C9A227" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="9" cy="19" r="1.5" fill="#C9A227"/>
        <circle cx="21" cy="9" r="1.5" fill="#C9A227"/>
      </svg>
    ),
  },
  {
    titulo: "Saúde Financeira",
    descricao: "Fluxo de caixa, endividamento, margem e sustentabilidade do negócio.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="12" stroke="#C9A227" strokeWidth="1.5" strokeOpacity="0.4"/>
        <path d="M14 8v2M14 18v2M10 12h1.5a2.5 2.5 0 0 1 0 4H10M14 12h2.5" stroke="#C9A227" strokeWidth="1.8" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    titulo: "Maturidade Gerencial",
    descricao: "Planejamento, tomada de decisão e organização estratégica da fazenda.",
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="12" stroke="#C9A227" strokeWidth="1.5" strokeOpacity="0.4"/>
        <path d="M9 18L14 9l5 9" stroke="#C9A227" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M10.5 15.5h7" stroke="#C9A227" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
]

const recebe = [
  {
    titulo: "Relatório personalizado",
    descricao: "Uma análise completa da sua fazenda nas quatro dimensões, com pontuação e interpretação de cada resultado.",
  },
  {
    titulo: "Recomendações práticas",
    descricao: "Orientações específicas para o seu perfil — não genéricas — baseadas nas respostas que você forneceu.",
  },
  {
    titulo: "Link por e-mail",
    descricao: "O relatório fica salvo e acessível a qualquer momento. Você recebe o link no seu e-mail assim que terminar.",
  },
]

export default function DiagnosticoLandingPage() {
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden">

      {/* Background */}
      <div className="absolute inset-0 z-0">
        <Image
          src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1920&q=80"
          alt=""
          fill
          className="object-cover object-center"
          sizes="100vw"
          priority
        />
        <div className="absolute inset-0 bg-linear-to-b from-[#0a1f38]/92 via-[#0d2744]/88 to-[#060f1c]/97" />
        <div className="absolute inset-0"
          style={{ background: "radial-gradient(ellipse at center, transparent 30%, rgba(4,10,20,.5) 100%)" }} />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">

        {/* Header */}
        <header className="px-6 pt-8 pb-4 flex justify-center">
          <Image
            src="/logos/oconselhoagro_br.png"
            alt="O Conselho Agro"
            width={180}
            height={42}
            className="h-9 w-auto"
            priority
          />
        </header>

        {/* Hero */}
        <section className="flex-1 flex flex-col items-center justify-center text-center px-5 py-12">

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/25 text-gold text-[10px] font-bold tracking-[0.18em] uppercase mb-6">
            Gratuito · 3 minutos
          </span>

          <h1 className="font-heading font-black text-white text-3xl sm:text-4xl leading-tight max-w-xl mb-5" style={{ textWrap: "balance" }}>
            Descubra onde sua<br />
            <span className="text-gold">fazenda está</span><br />
            e onde ela pode chegar
          </h1>

          <p className="text-white/50 text-sm sm:text-base leading-relaxed max-w-sm mb-10">
            Responda algumas perguntas e receba um diagnóstico personalizado — gratuito — da sua fazenda.
          </p>

          <Link
            href="/diagnostico/form"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 transition-colors shadow-xl shadow-black/30 mb-16"
          >
            Quero meu diagnóstico gratuito
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </Link>

          {/* Selos de confiança */}
          <div className="flex items-center gap-5 text-white/25 text-xs tracking-wide">
            <span>100% gratuito</span>
            <span className="w-1 h-1 rounded-full bg-white/20" />
            <span>Sem spam</span>
            <span className="w-1 h-1 rounded-full bg-white/20" />
            <span>Dados protegidos</span>
          </div>
        </section>

        {/* O que será avaliado + O que você recebe — lado a lado */}
        <section className="px-5 pb-12 max-w-5xl mx-auto w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

            {/* O que será avaliado */}
            <div>
              <div className="mb-7 text-center">
                <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-gold/70 mb-2">O que será avaliado</p>
                <p className="text-white/40 text-sm">Quatro dimensões estratégicas da sua fazenda</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {dimensoes.map((d) => (
                  <div key={d.titulo}
                    className="rounded-2xl px-4 py-5 flex flex-col gap-3"
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.09)",
                      backdropFilter: "blur(12px)",
                    }}
                  >
                    {d.icon}
                    <div>
                      <p className="text-white font-heading font-bold text-sm mb-1">{d.titulo}</p>
                      <p className="text-white/40 text-xs leading-relaxed">{d.descricao}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* O que você recebe */}
            <div>
              <div className="mb-7 text-center">
                <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-gold/70 mb-2">O que você recebe</p>
                <p className="text-white/40 text-sm leading-relaxed max-w-sm mx-auto" style={{ textWrap: "balance" }}>
                  Você receberá uma avaliação da maturidade da gestão da sua fazenda nas áreas de operação, finanças, gestão e estratégia, com um direcionamento inicial para evolução.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                {recebe.map((r, i) => (
                  <div key={r.titulo}
                    className="rounded-2xl px-5 py-4 flex items-start gap-4"
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.09)",
                      backdropFilter: "blur(12px)",
                    }}
                  >
                    <div className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center mt-0.5"
                      style={{ background: "rgba(201,162,39,0.15)", border: "1px solid rgba(201,162,39,0.3)" }}>
                      <span className="text-gold text-[11px] font-black font-heading">{i + 1}</span>
                    </div>
                    <div>
                      <p className="text-white font-heading font-bold text-sm mb-1">{r.titulo}</p>
                      <p className="text-white/40 text-xs leading-relaxed">{r.descricao}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </section>

        {/* CTA final */}
        <section className="px-5 pb-14 flex flex-col items-center gap-4">
          <Link
            href="/diagnostico/form"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 transition-colors shadow-xl shadow-black/30"
          >
            Quero meu diagnóstico gratuito
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </Link>
          <p className="text-white/20 text-xs text-center">
            Um produto Raccolto · oconselhoagro.com.br
          </p>
          <p className="text-white/30 text-xs text-center leading-relaxed">
            Desenvolvido pela Raccolto com base na metodologia utilizada no Conselho Agro.
          </p>
        </section>

      </div>
    </div>
  )
}
