import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

export const metadata: Metadata = {
  title: "O Conselho Agro — Ecossistema de Inteligência Integrada",
  description: "Ecossistema de Inteligência Integrada e Crescimento no Agro — conheça o que é entregue e como funciona.",
}

export default async function ApresentacaoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <ApresentacaoContent id={id} />
}

const blocos = [
  { titulo: "Fiscal & Contábil",               descricao: "Estrutura tributária, contabilidade rural e proteção do que você construiu." },
  { titulo: "Governança & Sucessão",            descricao: "Profissionalização da gestão familiar e preparo da próxima geração." },
  { titulo: "Finanças & Estratégias de Caixa",  descricao: "Fluxo de caixa, endividamento consciente e rentabilidade real." },
  { titulo: "Comercialização & Custos",         descricao: "Estratégia de venda, hedge, timing e controle de custo por arroba/saca." },
]

const entregas = [
  {
    numero: "12",
    unidade: "encontros",
    descricao: "Um por mês, em ambiente digital, divididos nos 4 blocos estratégicos que impactam diretamente a vida do Empresário Rural.",
    destaque: true,
  },
  {
    numero: "2",
    unidade: "Masterclasses",
    descricao: "Sessões aprofundadas com a Raccolto e parceiros especializados, com foco em temas de alto impacto.",
    destaque: false,
  },
  {
    numero: "∞",
    unidade: "Informativos práticos",
    descricao: "Conteúdos úteis e diretos de todas as áreas. Aqui o foco é gestão prática. Sem mais do mesmo.",
    destaque: false,
  },
  {
    numero: "1",
    unidade: "Comunidade viva",
    descricao: "Ambiente interativo e cooperativo com produtores que jogam no mesmo nível — troca real, resultado real.",
    destaque: false,
  },
]

const bonus = [
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C9A227" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
    ),
    titulo: "Workshop de Estratégias Financeiras",
    descricao: "1 workshop exclusivo sobre estratégias financeiras aplicadas ao agronegócio, com metodologia Raccolto.",
  },
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#C9A227" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="3" width="20" height="14" rx="2"/><polyline points="8 21 12 17 16 21"/>
        <path d="M7 8h10M7 12h6"/>
      </svg>
    ),
    titulo: "Desconto exclusivo no ARATO",
    descricao: "Acesso privilegiado ao ARATO — software de gestão rural que nasce completo, atual e com inteligência artificial.",
  },
]

function ApresentacaoContent({ id }: { id: string }) {
  return (
    <div className="bg-[#060d1c] text-white min-h-screen">

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-50 px-6 py-4 flex items-center justify-between"
        style={{ background: "rgba(6,13,28,0.85)", backdropFilter: "blur(16px)", borderBottom: "1px solid rgba(201,162,39,0.1)" }}>
        <Link href="/">
          <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={160} height={38} className="h-8 w-auto" />
        </Link>
        <Link href={`/checkout/${id}`}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gold text-navy font-heading font-black text-xs tracking-wide uppercase hover:bg-yellow-400 transition-colors">
          Quero me inscrever
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </Link>
      </header>

      {/* ── Hero + Mandala ───────────────────────────────────────────────── */}
      <section className="relative pt-24 pb-10 px-5 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(201,162,39,0.12) 0%, transparent 65%)" }} />
        </div>

        <div className="relative max-w-5xl mx-auto flex flex-col items-center text-center gap-6 pt-8">

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-gold/30 bg-gold/10 text-gold text-[10px] font-bold tracking-[0.2em] uppercase">
            Ecossistema Integrado · Agronegócio
          </span>

          <h1 className="font-heading font-black text-3xl sm:text-5xl lg:text-6xl leading-tight tracking-wide uppercase"
            style={{ textWrap: "balance" }}>
            <span className="text-gold">Ecossistema</span> de<br />
            Inteligência Integrada<br />
            e Crescimento no Agro
          </h1>

          <p className="text-white/60 text-base sm:text-lg leading-relaxed max-w-2xl">
            Por muito tempo o agricultor esteve sozinho — ou com parceiros que não se falavam, sem sinergia e com focos isolados.
            <br className="hidden sm:block" />
            <span className="text-white/80"> Agora isso mudou.</span>
          </p>

          {/* Mandala */}
          <div className="relative w-full max-w-xl mt-4">
            <div className="absolute inset-0 rounded-full"
              style={{ background: "radial-gradient(ellipse at center, rgba(201,162,39,0.08) 0%, transparent 70%)" }} />
            <Image
              src="/logos/Mandala.png"
              alt="Ecossistema O Conselho Agro — Financeiro, Comunidade, Conselho, Gestão, Jurídico, Capital, Contabilidade, Especialistas"
              width={700}
              height={747}
              className="w-full h-auto relative z-10"
              priority
              sizes="(max-width: 640px) 100vw, 560px"
            />
          </div>
        </div>
      </section>

      {/* ── O que muda ───────────────────────────────────────────────────── */}
      <section className="py-20 px-5" style={{ background: "rgba(255,255,255,0.025)", borderTop: "1px solid rgba(201,162,39,0.1)", borderBottom: "1px solid rgba(201,162,39,0.1)" }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[10px] font-bold tracking-[0.25em] uppercase text-gold/70 mb-3">Transformação</p>
            <h2 className="font-heading font-black text-3xl sm:text-4xl text-white">O QUE MUDA</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { antes: "Produtor resolve tudo sozinho.", depois: "Você passa a contar com um conselho estratégico." },
              { antes: "Cada especialista fala uma língua.", depois: "Todos trabalham alinhados." },
              { antes: "Problemas aparecem quando já são grandes.", depois: "As decisões passam a ser preventivas." },
              { antes: "Gestão feita na memória e no caderno.", depois: "Controle financeiro profissional, em tempo real." },
              { antes: "Vende quando precisa, ao preço que aparece.", depois: "Estratégia de venda com hedge, timing e proteção de receita." },
              { antes: "Patrimônio rural desprotegido e mal estruturado.", depois: "Estrutura jurídica e tributária que protege o que você construiu." },
              { antes: "Filho entra na fazenda sem preparo nem protocolo.", depois: "Próxima geração capacitada para liderar e crescer." },
              { antes: "Foco no dia a dia — sem ver o futuro do negócio.", depois: "Visão estratégica de 3 a 5 anos, com metas e plano." },
            ].map((item) => (
              <div key={item.antes}
                className="rounded-2xl overflow-hidden flex flex-col"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}>
                {/* Antes */}
                <div className="px-5 py-5 flex flex-col gap-2">
                  <p className="text-[9px] font-heading font-bold tracking-[0.2em] uppercase text-white/35">Antes</p>
                  <p className="text-white/70 text-sm leading-snug">{item.antes}</p>
                </div>
                {/* Divider com seta */}
                <div className="flex flex-col items-center" style={{ borderTop: "1px solid rgba(201,162,39,0.2)", borderBottom: "1px solid rgba(201,162,39,0.2)", padding: "10px 0", background: "rgba(201,162,39,0.04)" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#C9A227" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>
                  </svg>
                </div>
                {/* Depois */}
                <div className="px-5 py-5 flex flex-col gap-2 flex-1">
                  <p className="text-[9px] font-heading font-bold tracking-[0.2em] uppercase text-gold/70">Depois</p>
                  <p className="text-white font-heading font-bold text-sm leading-snug">{item.depois}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── O que acontece (entregas) ─────────────────────────────────────── */}
      <section className="py-20 px-5">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[10px] font-bold tracking-[0.25em] uppercase text-gold/70 mb-3">O que acontece aqui</p>
            <h2 className="font-heading font-black text-2xl sm:text-3xl text-white">Você terá acesso a</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {entregas.map((e) => (
              <div key={e.unidade}
                className="rounded-2xl px-6 py-6 flex flex-col gap-3 relative overflow-hidden"
                style={{
                  background: e.destaque ? "rgba(201,162,39,0.08)" : "rgba(255,255,255,0.04)",
                  border: e.destaque ? "1px solid rgba(201,162,39,0.3)" : "1px solid rgba(255,255,255,0.08)",
                }}>
                {e.destaque && (
                  <div className="absolute top-0 right-0 bg-gold text-navy text-[9px] font-heading font-black px-3 py-1 rounded-bl-xl tracking-wide uppercase">
                    Principal
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <span className="font-heading font-black text-4xl text-gold leading-none">{e.numero}</span>
                  <span className="text-white/60 text-sm font-heading font-semibold pb-1">{e.unidade}</span>
                </div>
                <p className="text-white/55 text-sm leading-relaxed">{e.descricao}</p>
              </div>
            ))}
          </div>

          {/* 4 blocos dos encontros */}
          <div className="mt-6 rounded-2xl overflow-hidden border border-white/8">
            <div className="px-5 py-4 border-b border-white/8"
              style={{ background: "rgba(255,255,255,0.04)" }}>
              <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-gold/70">Os 4 blocos dos encontros mensais</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2">
              {blocos.map((b, i) => (
                <div key={b.titulo}
                  className="px-5 py-5 flex gap-4"
                  style={{
                    borderRight: i % 2 === 0 ? "1px solid rgba(255,255,255,0.08)" : "none",
                    borderBottom: i < 2 ? "1px solid rgba(255,255,255,0.08)" : "none",
                    background: "rgba(255,255,255,0.02)",
                  }}>
                  <div className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center mt-0.5"
                    style={{ background: "rgba(201,162,39,0.15)", border: "1px solid rgba(201,162,39,0.3)" }}>
                    <span className="text-gold text-[11px] font-black font-heading">{i + 1}</span>
                  </div>
                  <div>
                    <p className="text-white font-heading font-bold text-sm mb-1">{b.titulo}</p>
                    <p className="text-white/40 text-xs leading-relaxed">{b.descricao}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Bônus ────────────────────────────────────────────────────────── */}
      <section className="py-16 px-5" style={{ background: "rgba(201,162,39,0.04)", borderTop: "1px solid rgba(201,162,39,0.12)", borderBottom: "1px solid rgba(201,162,39,0.12)" }}>
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-[10px] font-bold tracking-[0.25em] uppercase text-gold/70 mb-3">Bônus exclusivos</p>
            <h2 className="font-heading font-black text-2xl sm:text-3xl text-white">Além de tudo isso, você recebe</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {bonus.map((b) => (
              <div key={b.titulo}
                className="rounded-2xl px-6 py-6 flex gap-5"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(201,162,39,0.2)" }}>
                <div className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(201,162,39,0.12)", border: "1px solid rgba(201,162,39,0.25)" }}>
                  {b.icon}
                </div>
                <div>
                  <p className="text-white font-heading font-bold text-sm mb-2">{b.titulo}</p>
                  <p className="text-white/45 text-xs leading-relaxed">{b.descricao}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Final ────────────────────────────────────────────────────── */}
      <section className="py-20 px-5">
        <div className="max-w-2xl mx-auto text-center flex flex-col items-center gap-6">

          <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={200} height={48} className="h-10 w-auto opacity-90" />

          <h2 className="font-heading font-black text-2xl sm:text-3xl text-white leading-tight" style={{ textWrap: "balance" }}>
            Pronto para fazer parte<br />
            <span className="text-gold">do Conselho Agro?</span>
          </h2>

          <p className="text-white/50 text-sm leading-relaxed max-w-md">
            Você já tem seu diagnóstico. Agora dê o próximo passo e tenha ao seu lado os melhores especialistas do agronegócio brasileiro.
          </p>

          <Link href={`/checkout/${id}`}
            className="inline-flex items-center gap-2 px-10 py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 transition-colors shadow-xl shadow-black/30 mt-2">
            Quero me inscrever agora
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </Link>

          <div className="flex items-center gap-2 pt-4">
            <span className="text-white/20 text-xs">Um produto</span>
            <Image src="/logos/logo-raccolto.svg" alt="Raccolto" width={70} height={17} className="opacity-30 h-4 w-auto" />
          </div>
        </div>
      </section>

    </div>
  )
}
