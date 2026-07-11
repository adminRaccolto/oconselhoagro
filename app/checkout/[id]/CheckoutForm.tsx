"use client"

import { useState, useEffect, useCallback } from "react"
import Image from "next/image"
import Link from "next/link"

interface Props {
  id: string
  nome: string
  email: string
  valorMensal: number
  valorAnual: number
}

type Plano = "mensal" | "anual"

interface Desconto {
  tipo: "percentual" | "fixo"
  valor: number
  descricao: string
}

// ── Máscaras ──────────────────────────────────────────────────────────────────
function maskCpf(v: string) {
  return v.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4")
}
function maskCep(v: string) {
  return v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2")
}
function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}
function maskCard(v: string) {
  return v.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ")
}
function maskExpiry(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 4)
  return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`
}
function maskCvv(v: string) {
  return v.replace(/\D/g, "").slice(0, 4)
}
function brl(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: v % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })
}
function cardBrand(n: string) {
  const d = n.replace(/\D/g, "")
  if (/^4/.test(d)) return "Visa"
  if (/^5[1-5]|^2[2-7]/.test(d)) return "Mastercard"
  if (/^3[47]/.test(d)) return "Amex"
  if (/^6(?:011|5)/.test(d)) return "Elo"
  return ""
}

function RaccoltoLogo({ height = 20, className = "" }: { height?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logos/logo-raccolto.svg"
      alt="Raccolto"
      width={Math.round(height * (200 / 48))}
      height={height}
      className={className}
      style={{ height, width: "auto" }}
    />
  )
}

export function CheckoutForm({ id, nome, email, valorMensal, valorAnual }: Props) {
  const plano: Plano = "anual"

  const [nomeVal, setNomeVal]   = useState(nome)
  const [emailVal, setEmailVal] = useState(email)
  const [cpf, setCpf]           = useState("")
  const [telefone, setTelefone] = useState("")
  const [cep, setCep]           = useState("")
  const [rua, setRua]           = useState("")
  const [numero, setNumero]     = useState("")
  const [complemento, setCompl] = useState("")
  const [bairro, setBairro]     = useState("")
  const [cidade, setCidade]     = useState("")
  const [estado, setEstado]     = useState("")
  const [loadingCep, setLCep]   = useState(false)

  const [cardNumber, setCardNum] = useState("")
  const [cardHolder, setHolder]  = useState("")
  const [cardExpiry, setExpiry]  = useState("")
  const [cardCvv, setCvv]        = useState("")

  const [cupom, setCupom]         = useState("")
  const [cupomStatus, setCupomSt] = useState<"idle" | "loading" | "ok" | "erro">("idle")
  const [desconto, setDesconto]   = useState<Desconto | null>(null)
  const [cupomErro, setCupomErro] = useState("")

  const [loading, setLoading] = useState(false)
  const [erro, setErro]       = useState("")
  const [sucesso, setSucesso] = useState(false)

  const labelCls = "block text-[10px] font-heading font-bold text-white/45 uppercase tracking-wide mb-0.5"
  const inputCls = "w-full px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/10 text-white text-[13px] placeholder:text-white/25 focus:outline-none focus:ring-1 focus:ring-gold/50 focus:border-gold/50 transition"
  const inputROCls = "w-full px-2.5 py-1.5 rounded-lg border border-white/8 bg-white/5 text-white/35 text-[13px] select-none truncate"

  const parcelaAnual    = valorAnual / 12
  const economiaMensal  = valorMensal - parcelaAnual
  const valorBase       = plano === "anual" ? valorAnual : valorMensal
  const valorFinal      = desconto
    ? desconto.tipo === "percentual"
      ? Math.round(valorBase * (1 - desconto.valor / 100) * 100) / 100
      : Math.max(0, valorBase - desconto.valor)
    : valorBase
  const parcelaFinal = plano === "anual" ? valorFinal / 12 : valorFinal

  const buscarCep = useCallback((clean: string) => {
    setLCep(true)
    fetch(`https://viacep.com.br/ws/${clean}/json/`)
      .then(r => r.json())
      .then((d: { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string }) => {
        if (!d.erro) {
          setRua(d.logradouro ?? "")
          setBairro(d.bairro ?? "")
          setCidade(d.localidade ?? "")
          setEstado(d.uf ?? "")
        }
      })
      .catch(() => undefined)
      .finally(() => setLCep(false))
  }, [])

  useEffect(() => {
    const clean = cep.replace(/\D/g, "")
    if (clean.length === 8) buscarCep(clean)
  }, [cep, buscarCep])

  async function aplicarCupom() {
    const code = cupom.trim().toUpperCase()
    if (!code) return
    setCupomSt("loading")
    setCupomErro("")
    setDesconto(null)
    try {
      const res = await fetch("/api/checkout/cupom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cupom: code, email: emailVal, plano }),
      })
      const data = await res.json()
      if (data.valido) {
        setDesconto(data)
        setCupomSt("ok")
      } else {
        setCupomErro(data.erro ?? "Cupom inválido ou expirado.")
        setCupomSt("erro")
      }
    } catch {
      setCupomErro("Erro ao validar cupom.")
      setCupomSt("erro")
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErro("")

    if (cpf.replace(/\D/g, "").length !== 11) return setErro("CPF inválido — informe os 11 dígitos.")
    if (telefone.replace(/\D/g, "").length < 10) return setErro("Telefone inválido.")
    if (cep.replace(/\D/g, "").length !== 8) return setErro("CEP inválido — informe os 8 dígitos.")
    if (!numero.trim()) return setErro("Informe o número do endereço.")
    if (cardNumber.replace(/\D/g, "").length < 13) return setErro("Número de cartão inválido.")
    if (!cardHolder.trim()) return setErro("Informe o nome igual ao cartão.")

    const [mm, yy] = cardExpiry.split("/")
    const expiryMonth = mm?.padStart(2, "0") ?? ""
    const expiryYear  = yy ? `20${yy}` : ""
    if (expiryMonth.length !== 2 || expiryYear.length !== 4) return setErro("Validade inválida — use MM/AA.")
    if (cardCvv.length < 3) return setErro("CVV inválido.")

    setLoading(true)
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: nomeVal, email: emailVal, telefone,
          cpf: cpf.replace(/\D/g, ""),
          cep: cep.replace(/\D/g, ""),
          rua, numero,
          complemento: complemento || undefined,
          bairro, cidade, estado,
          plano,
          cupom: desconto ? cupom.trim().toUpperCase() : undefined,
          descontoPct: desconto?.tipo === "percentual" ? desconto.valor : undefined,
          cardHolderName:  cardHolder.trim(),
          cardNumber:      cardNumber.replace(/\D/g, ""),
          cardExpiryMonth: expiryMonth,
          cardExpiryYear:  expiryYear,
          cardCvv,
        }),
      })
      const data = await res.json()
      if (!res.ok) return setErro(data.error ?? "Erro ao processar pagamento.")
      setSucesso(true)
    } catch {
      setErro("Erro de conexão. Verifique sua internet e tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  // ── Sucesso ────────────────────────────────────────────────────────────────
  if (sucesso) {
    return (
      <div className="flex h-screen overflow-hidden">
        <LeftPanel />
        <div className="w-full lg:w-[30%] h-screen overflow-y-auto bg-[#f5f7fa] flex items-center justify-center px-6">
          <div className="text-center max-w-sm">
            <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center mx-auto mb-6">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <p className="text-[10px] font-heading font-bold tracking-[0.2em] uppercase text-gold/80 mb-3">
              {plano === "anual" ? "Plano Anual ativado" : "Assinatura ativada"}
            </p>
            <h2 className="font-heading font-black text-navy text-2xl mb-3 leading-tight">
              Bem-vindo ao Conselho Agro!
            </h2>
            <p className="text-navy/55 text-sm leading-relaxed mb-8">
              {plano === "anual"
                ? `Seu plano anual foi confirmado. Você será cobrado em 12x de R$ ${brl(parcelaFinal)}/mês. Nossa equipe entrará em contato pelo WhatsApp em breve.`
                : `Sua assinatura mensal de R$ ${brl(valorFinal)}/mês foi confirmada. Nossa equipe entrará em contato pelo WhatsApp em breve.`}
            </p>
            <div className="flex items-center justify-center gap-1.5 text-navy/25">
              <span className="text-[11px]">Plataforma</span>
              <RaccoltoLogo height={16} className="opacity-50" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  const brand = cardBrand(cardNumber)

  return (
    <div className="flex h-screen overflow-hidden relative">

      {/* ── Imagem de fundo — cobre tela toda ──────────────────────────────── */}
      <Image
        src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1920&q=85"
        alt=""
        fill
        className="object-cover object-center"
        sizes="100vw"
        priority
      />
      {/* Overlay escuro + dourado */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: "linear-gradient(135deg, rgba(6,15,30,0.88) 0%, rgba(6,15,30,0.72) 40%, rgba(12,25,10,0.55) 100%)",
      }} />
      <div className="absolute inset-0 pointer-events-none" style={{
        background: "radial-gradient(ellipse at 50% 110%, rgba(180,130,0,0.40) 0%, rgba(120,80,0,0.18) 35%, transparent 60%)",
      }} />

      {/* ── Painel esquerdo ─────────────────────────────────────────────────── */}
      <LeftPanel />

      {/* ── Painel direito — vidro escuro ───────────────────────────────────── */}
      <div
        className="relative z-10 w-full lg:w-[30%] h-screen overflow-y-auto"
        style={{
          background: "rgba(6,14,8,0.62)",
          backdropFilter: "blur(26px)",
          WebkitBackdropFilter: "blur(26px)",
          borderLeft: "1px solid rgba(255,255,255,0.07)",
        }}
      >

        {/* Hero mobile (visível apenas em telas menores que lg) */}
        <div className="lg:hidden bg-[#0b1f3a]/90 px-5 py-5 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: "radial-gradient(ellipse at 10% 120%, rgba(201,162,39,0.12) 0%, transparent 60%)" }} />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <Link href="/">
                <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={130} height={30} className="h-7 w-auto" />
              </Link>
              <div className="flex items-center gap-1.5">
                <span className="text-white/25 text-[9px]">plataforma</span>
                <RaccoltoLogo height={13} className="opacity-35" />
              </div>
            </div>
            <h2 className="font-heading font-black text-white text-base leading-snug mb-1.5" style={{ textWrap: "balance" }}>
              Essa decisão mudará sua forma de ver e de gerir seu negócio
            </h2>
            <p className="text-gold font-heading font-black text-sm tracking-wide">Bem vindo ao Novo Agro</p>
          </div>
        </div>

        <div className="px-4 pt-4 pb-8">

          {/* Resumo do plano */}
          <div className="rounded-xl border border-white/10 bg-white/8 px-3 py-2.5 mb-3 flex items-center justify-between">
            <div>
              <p className="text-[9px] font-heading font-bold tracking-[0.12em] uppercase text-white/35 mb-0.5">
                O Conselho Agro · Plano {plano === "anual" ? "Anual" : "Mensal"}
              </p>
              <p className="text-sm font-heading font-bold text-white">
                {plano === "anual" ? `12x de R$ ${brl(parcelaFinal)}/mês` : `R$ ${brl(valorFinal)}/mês`}
              </p>
              {plano === "anual" && (
                <p className="text-[9px] text-white/30">Total R$ {brl(valorFinal)}/ano</p>
              )}
            </div>
            {desconto ? (
              <div className="text-right">
                <p className="text-[10px] text-white/30 line-through">R$ {brl(valorBase)}</p>
                <p className="text-[10px] font-heading font-black text-emerald-400">{desconto.descricao}</p>
              </div>
            ) : plano === "anual" && economiaMensal > 0 ? (
              <p className="text-[9px] text-emerald-400 font-heading font-bold leading-tight text-right">
                Melhor<br />custo-benefício
              </p>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">

            {/* ── Dados pessoais ── */}
            <div className="rounded-xl border border-white/8 bg-white/6 px-3 py-3 flex flex-col gap-2">
              <p className="text-[9px] font-heading font-bold tracking-[0.15em] uppercase text-white/30">Dados pessoais</p>

              <div>
                <label className={labelCls}>Nome *</label>
                {nome
                  ? <div className={inputROCls}>{nome}</div>
                  : <input className={inputCls} type="text" placeholder="Seu nome completo"
                      value={nomeVal} onChange={e => setNomeVal(e.target.value)} required />}
              </div>
              <div>
                <label className={labelCls}>E-mail *</label>
                {email
                  ? <div className={`${inputROCls} truncate`} title={email}>{email}</div>
                  : <input className={inputCls} type="email" placeholder="seu@email.com.br"
                      value={emailVal} onChange={e => setEmailVal(e.target.value)} required />}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>CPF *</label>
                  <input className={inputCls} type="text" inputMode="numeric"
                    placeholder="000.000.000-00" value={cpf}
                    onChange={e => setCpf(maskCpf(e.target.value))} required />
                </div>
                <div>
                  <label className={labelCls}>Telefone *</label>
                  <input className={inputCls} type="text" inputMode="tel"
                    placeholder="(00) 00000-0000" value={telefone}
                    onChange={e => setTelefone(maskPhone(e.target.value))} required />
                </div>
              </div>

              <div className="grid grid-cols-[1fr_56px] gap-2">
                <div>
                  <label className={labelCls}>CEP *</label>
                  <div className="relative">
                    <input className={inputCls} type="text" inputMode="numeric"
                      placeholder="00000-000" value={cep}
                      onChange={e => setCep(maskCep(e.target.value))} required />
                    {loadingCep && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <div className="w-3 h-3 rounded-full border-2 border-gold/40 border-t-gold animate-spin" />
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <label className={labelCls}>UF *</label>
                  <input className={inputCls} type="text" placeholder="UF" maxLength={2}
                    value={estado} onChange={e => setEstado(e.target.value.toUpperCase())} required />
                </div>
              </div>

              <div>
                <label className={labelCls}>Cidade *</label>
                <input className={inputCls} type="text" placeholder="Cidade"
                  value={cidade} onChange={e => setCidade(e.target.value)} required />
              </div>

              <div className="grid grid-cols-[1fr_72px] gap-2">
                <div>
                  <label className={labelCls}>Logradouro *</label>
                  <input className={inputCls} type="text" placeholder="Nome da rua"
                    value={rua} onChange={e => setRua(e.target.value)} required />
                </div>
                <div>
                  <label className={labelCls}>Nº *</label>
                  <input className={inputCls} type="text" placeholder="Nº"
                    value={numero} onChange={e => setNumero(e.target.value)} required />
                </div>
              </div>
            </div>

            {/* ── Pagamento ── */}
            <div className="rounded-xl border border-white/8 bg-white/6 px-3 py-3 flex flex-col gap-2">
              <p className="text-[9px] font-heading font-bold tracking-[0.15em] uppercase text-white/30">Dados de pagamento</p>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className={labelCls} style={{ marginBottom: 0 }}>Número do cartão *</label>
                  {brand && <span className="text-[11px] text-navy/45 font-heading font-semibold">{brand}</span>}
                </div>
                <input className={inputCls} type="text" inputMode="numeric"
                  placeholder="0000 0000 0000 0000" value={cardNumber}
                  onChange={e => setCardNum(maskCard(e.target.value))} required />
              </div>

              <div>
                <label className={labelCls}>Nome no cartão *</label>
                <input className={inputCls} type="text" placeholder="Igual ao impresso no cartão"
                  value={cardHolder} onChange={e => setHolder(e.target.value.toUpperCase())} required />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Validade *</label>
                  <input className={inputCls} type="text" inputMode="numeric"
                    placeholder="MM/AA" value={cardExpiry}
                    onChange={e => setExpiry(maskExpiry(e.target.value))} required />
                </div>
                <div>
                  <label className={labelCls}>CVV *</label>
                  <input className={inputCls} type="text" inputMode="numeric"
                    placeholder="000" value={cardCvv}
                    onChange={e => setCvv(maskCvv(e.target.value))} required />
                </div>
              </div>
            </div>

            {/* Cupom */}
            <div className="flex gap-1.5">
              <input
                className={`${inputCls} flex-1 uppercase`}
                type="text"
                placeholder="Cupom (opcional)"
                value={cupom}
                onChange={e => {
                  setCupom(e.target.value)
                  if (cupomStatus !== "idle") { setCupomSt("idle"); setDesconto(null); setCupomErro("") }
                }}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); aplicarCupom() } }}
              />
              <button type="button" onClick={aplicarCupom}
                disabled={!cupom.trim() || cupomStatus === "loading"}
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/10 text-white text-[13px] font-heading font-bold hover:bg-white/15 disabled:opacity-40 transition-colors shrink-0">
                {cupomStatus === "loading" ? "..." : "Aplicar"}
              </button>
            </div>
            {cupomStatus === "ok" && desconto && (
              <p className="text-[10px] text-emerald-400 font-heading font-semibold flex items-center gap-1">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                {desconto.descricao} aplicado!
              </p>
            )}
            {cupomStatus === "erro" && (
              <p className="text-[10px] text-red-500 font-heading font-semibold">{cupomErro}</p>
            )}

            {erro && (
              <div className="px-3 py-2 rounded-lg bg-red-50/80 border border-red-200 text-red-700 text-[11px]">{erro}</div>
            )}

            <button type="submit" disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gold text-navy font-heading font-black text-xs tracking-wide uppercase hover:bg-yellow-400 transition-colors disabled:opacity-60 shadow-lg shadow-black/10">
              {loading
                ? <><div className="w-3.5 h-3.5 rounded-full border-2 border-navy/30 border-t-navy animate-spin" /> Processando...</>
                : plano === "anual"
                  ? <>Confirmar 12x de R$ {brl(parcelaFinal)}</>
                  : <>Confirmar R$ {brl(valorFinal)}/mês</>}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-white/25 text-[11px]">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Pagamento seguro via Asaas · SSL
            </div>

          </form>

          <div className="mt-5 pt-4 border-t border-white/8 flex items-center justify-center gap-1.5">
            <span className="text-[10px] text-white/20">Plataforma</span>
            <Image src="/logos/Comp_Br.png" alt="Raccolto" width={130} height={26} className="h-6.5 w-auto opacity-25" />
          </div>

        </div>
      </div>
    </div>
  )
}

// ── Painel esquerdo ────────────────────────────────────────────────────────────
function LeftPanel() {
  return (
    <div className="hidden lg:flex lg:w-[70%] flex-col relative overflow-hidden">

      {/* Linha decorativa lateral direita */}
      <div className="absolute right-0 inset-y-0 w-px bg-linear-to-b from-transparent via-gold/30 to-transparent" />

      <div className="relative z-10 flex flex-col h-full px-14 xl:px-20 py-10">

        {/* Mensagem central — cromoterapia: escassez, pertencimento, transformação */}
        <div className="flex-1 flex flex-col justify-center">

          <div className="mb-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-gold/30 bg-gold/10 text-gold text-[9px] font-bold tracking-[0.25em] uppercase mb-8">
              Sua inscrição está reservada
            </span>

            <h2
              className="font-heading font-black text-white leading-[1.08] mb-6"
              style={{
                fontSize: "clamp(2rem, 3.2vw, 3.2rem)",
                textWrap: "balance",
                textShadow: "0 2px 30px rgba(0,0,0,0.5)",
              }}
            >
              Essa decisão mudará{" "}
              <span style={{ color: "#f0c840" }}>sua forma de ver</span>{" "}
              e de gerir seu negócio
            </h2>

            <div className="flex items-center gap-4 mb-8">
              <div className="h-px flex-1 bg-linear-to-r from-gold/60 to-transparent" />
              <p
                className="font-heading font-black tracking-wider whitespace-nowrap"
                style={{ color: "#f0c840", fontSize: "clamp(1rem, 1.5vw, 1.35rem)" }}
              >
                Bem vindo ao Novo Agro
              </p>
            </div>

            <p className="text-white/60 text-base leading-relaxed max-w-lg"
              style={{ textShadow: "0 1px 8px rgba(0,0,0,0.6)" }}>
              Produtores que operam com conselho especializado capturam oportunidades
              que os demais deixam passar — ano após ano.
            </p>
          </div>

          {/* Bullets */}
          <div className="flex flex-col gap-3.5">
            {[
              { texto: "Encontros mensais por 12 meses com especialistas do agronegócio", destaque: false },
              { texto: "Acesso à rede mais qualificada de produtores do Brasil", destaque: true },
              { texto: "Suporte em Fiscal, Finanças, Governança e Comercial", destaque: false },
            ].map(item => (
              <div key={item.texto} className="flex items-start gap-3">
                <div className="mt-1 w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: "rgba(201,162,39,0.2)", border: "1px solid rgba(201,162,39,0.45)" }}>
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#f0c840" strokeWidth="2.8">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <p className={`text-sm leading-relaxed ${item.destaque ? "text-white font-heading font-semibold" : "text-white/55"}`}
                  style={{ textShadow: "0 1px 6px rgba(0,0,0,0.5)" }}>
                  {item.texto}
                </p>
              </div>
            ))}
          </div>

          {/* Logo branca — abaixo dos bullets */}
          <div className="mt-10">
            <Image
              src="/logos/oconselhoagro_br.png"
              alt="O Conselho Agro"
              width={260}
              height={72}
              className="h-16 w-auto"
              style={{ filter: "drop-shadow(0 2px 12px rgba(0,0,0,0.6))" }}
            />
          </div>
        </div>

      </div>
    </div>
  )
}
