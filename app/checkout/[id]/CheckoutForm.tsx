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

// ── Logo Raccolto ─────────────────────────────────────────────────────────────
function RaccoltoLogo({ height = 20, className = "" }: { height?: number; className?: string }) {
  return (
    <Image
      src="/logos/logo-raccolto.svg"
      alt="Raccolto"
      width={Math.round(height * (200 / 48))}
      height={height}
      className={className}
    />
  )
}

// ── Header compartilhado ──────────────────────────────────────────────────────
function Header({ id }: { id: string }) {
  return (
    <div className="bg-navy px-6 py-4 border-b border-white/10">
      <div className="max-w-lg mx-auto flex items-center justify-between">
        <Link href="/">
          <Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={140} height={30} className="h-7 w-auto" />
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-white/25 text-[10px] hidden sm:inline">plataforma</span>
          <Link href="https://raccolto.com.br" target="_blank" rel="noopener" className="opacity-70 hover:opacity-100 transition-opacity">
            <RaccoltoLogo height={20} />
          </Link>
        </div>
      </div>
    </div>
  )
}

// ── Componente principal ───────────────────────────────────────────────────────
export function CheckoutForm({ id, nome, email, valorMensal, valorAnual }: Props) {
  const [step, setStep]       = useState<1 | 2>(1)
  const plano: Plano          = "anual"

  // Etapa 1
  const [cpf, setCpf]             = useState("")
  const [telefone, setTelefone]   = useState("")
  const [cep, setCep]             = useState("")
  const [rua, setRua]             = useState("")
  const [numero, setNumero]       = useState("")
  const [complemento, setCompl]   = useState("")
  const [bairro, setBairro]       = useState("")
  const [cidade, setCidade]       = useState("")
  const [estado, setEstado]       = useState("")
  const [loadingCep, setLCep]     = useState(false)
  const [erroE1, setErroE1]       = useState("")

  // Etapa 2
  const [cardNumber, setCardNum]  = useState("")
  const [cardHolder, setHolder]   = useState("")
  const [cardExpiry, setExpiry]   = useState("")
  const [cardCvv, setCvv]         = useState("")
  const [cupom, setCupom]         = useState("")
  const [cupomStatus, setCupomSt] = useState<"idle" | "loading" | "ok" | "erro">("idle")
  const [desconto, setDesconto]   = useState<Desconto | null>(null)
  const [cupomErro, setCupomErro] = useState("")
  const [loading, setLoading]     = useState(false)
  const [erro, setErro]           = useState("")
  const [sucesso, setSucesso]     = useState(false)

  const labelCls = "block text-xs font-heading font-semibold text-navy/60 uppercase tracking-wide mb-2"
  const inputCls = "w-full px-4 py-3 rounded-xl border border-navy/15 bg-white text-navy text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition"
  const inputROCls = "w-full px-4 py-3 rounded-xl border border-navy/10 bg-navy/[0.04] text-navy/50 text-sm select-none"

  const parcelaAnual = valorAnual / 12
  const economiaMensal = valorMensal - parcelaAnual

  const valorBase = plano === "anual" ? valorAnual : valorMensal
  const valorFinal = desconto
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
        body: JSON.stringify({ cupom: code, email, plano }),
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

  function handleEtapa1(e: React.FormEvent) {
    e.preventDefault()
    setErroE1("")
    if (cpf.replace(/\D/g, "").length !== 11) return setErroE1("CPF inválido — informe os 11 dígitos.")
    if (telefone.replace(/\D/g, "").length < 10) return setErroE1("Telefone inválido.")
    if (cep.replace(/\D/g, "").length !== 8) return setErroE1("CEP inválido — informe os 8 dígitos.")
    if (!numero.trim()) return setErroE1("Informe o número do endereço.")
    setStep(2)
    window.scrollTo(0, 0)
  }

  async function handleEtapa2(e: React.FormEvent) {
    e.preventDefault()
    setErro("")
    const [mm, yy] = cardExpiry.split("/")
    const expiryMonth = mm?.padStart(2, "0") ?? ""
    const expiryYear  = yy ? `20${yy}` : ""
    if (cardNumber.replace(/\D/g, "").length < 13) return setErro("Número de cartão inválido.")
    if (!cardHolder.trim()) return setErro("Informe o nome igual ao cartão.")
    if (expiryMonth.length !== 2 || expiryYear.length !== 4) return setErro("Validade inválida — use MM/AA.")
    if (cardCvv.length < 3) return setErro("CVV inválido.")

    setLoading(true)
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome, email, telefone,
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
      window.scrollTo(0, 0)
    } catch {
      setErro("Erro de conexão. Verifique sua internet e tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  // ── Tela de sucesso ────────────────────────────────────────────────────────
  if (sucesso) {
    return (
      <div className="min-h-screen bg-[#f5f7fa] flex flex-col">
        <Header id={id} />
        <div className="flex-1 flex items-center justify-center px-4 py-16">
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
    <div className="min-h-screen bg-[#f5f7fa]">

      <Header id={id} />

      <div className="max-w-lg mx-auto px-4 py-10">

        {/* Indicador de etapas */}
        <div className="flex items-center gap-3 mb-8">
          {([{ n: 1, label: "Dados pessoais" }, { n: 2, label: "Pagamento" }] as const).map(({ n, label }, i) => (
            <div key={n} className="flex items-center gap-3">
              {i > 0 && <div className="h-px w-6 bg-navy/15 shrink-0" />}
              <div className="flex items-center gap-2">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-heading font-black transition-colors ${step === n ? "bg-gold text-navy" : step > n ? "bg-emerald-500 text-white" : "bg-navy/10 text-navy/35"}`}>
                  {step > n
                    ? <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                    : n}
                </div>
                <span className={`text-xs font-heading font-semibold uppercase tracking-wide ${step === n ? "text-navy" : "text-navy/35"}`}>{label}</span>
              </div>
            </div>
          ))}
        </div>

        {/* ── Etapa 1 ── */}
        {step === 1 && (
          <>
            {/* Mensagem de boas-vindas */}
            <div className="mb-7 rounded-2xl border border-gold/25 bg-linear-to-br from-navy/3 to-gold/6 px-5 py-5">
              <p className="text-[10px] font-heading font-bold tracking-[0.2em] uppercase text-gold mb-2">Você tomou a decisão certa</p>
              <p className="text-navy/70 text-sm leading-relaxed">
                Produtores que operam com informação qualificada capturam oportunidades que outros deixam passar. Preencha seus dados para finalizar a inscrição.
              </p>
            </div>

            <form onSubmit={handleEtapa1} className="flex flex-col gap-5">

              {/* Dados confirmados */}
              <div className="rounded-2xl border border-navy/10 bg-white/70 px-5 py-4 flex flex-col gap-3">
                <p className="text-[9px] font-heading font-bold tracking-[0.15em] uppercase text-navy/40 mb-1">Dados confirmados</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Nome</label>
                    <div className={inputROCls}>{nome}</div>
                  </div>
                  <div>
                    <label className={labelCls}>E-mail</label>
                    <div className={inputROCls} style={{ fontSize: 13 }}>{email}</div>
                  </div>
                </div>
              </div>

              {/* CPF + Telefone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

              {/* CEP */}
              <div>
                <label className={labelCls}>CEP *</label>
                <div className="relative">
                  <input className={inputCls} type="text" inputMode="numeric"
                    placeholder="00000-000" value={cep}
                    onChange={e => setCep(maskCep(e.target.value))} required />
                  {loadingCep && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="w-4 h-4 rounded-full border-2 border-gold/40 border-t-gold animate-spin" />
                    </div>
                  )}
                </div>
              </div>

              {/* Rua + Número */}
              <div className="grid grid-cols-[1fr_100px] gap-3">
                <div>
                  <label className={labelCls}>Rua / Logradouro *</label>
                  <input className={inputCls} type="text" placeholder="Nome da rua"
                    value={rua} onChange={e => setRua(e.target.value)} required />
                </div>
                <div>
                  <label className={labelCls}>Número *</label>
                  <input className={inputCls} type="text" placeholder="Nº"
                    value={numero} onChange={e => setNumero(e.target.value)} required />
                </div>
              </div>

              {/* Complemento */}
              <div>
                <label className={labelCls}>Complemento <span className="normal-case font-normal text-navy/30">(opcional)</span></label>
                <input className={inputCls} type="text" placeholder="Apto, sala..."
                  value={complemento} onChange={e => setCompl(e.target.value)} />
              </div>

              {/* Bairro + Cidade + Estado */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Bairro</label>
                  <input className={inputCls} type="text" placeholder="Bairro"
                    value={bairro} onChange={e => setBairro(e.target.value)} />
                </div>
                <div>
                  <label className={labelCls}>Cidade *</label>
                  <input className={inputCls} type="text" placeholder="Cidade"
                    value={cidade} onChange={e => setCidade(e.target.value)} required />
                </div>
                <div>
                  <label className={labelCls}>Estado *</label>
                  <input className={inputCls} type="text" placeholder="UF" maxLength={2}
                    value={estado} onChange={e => setEstado(e.target.value.toUpperCase())} required />
                </div>
              </div>

              {erroE1 && (
                <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{erroE1}</div>
              )}

              <button type="submit"
                className="mt-2 inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 transition-colors shadow-lg shadow-black/10">
                Continuar para pagamento
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
              </button>
            </form>
          </>
        )}

        {/* ── Etapa 2 ── */}
        {step === 2 && (
          <>
            {/* Resumo dados pessoais */}
            <div className="rounded-2xl border border-navy/10 bg-white/60 px-5 py-3 mb-4 flex flex-wrap items-center gap-x-4 gap-y-1">
              <p className="text-[9px] font-heading font-bold tracking-[0.15em] uppercase text-navy/35 w-full mb-0.5">Dados pessoais confirmados</p>
              <span className="text-sm font-heading font-semibold text-navy">{nome}</span>
              <span className="text-navy/25 text-xs hidden sm:inline">·</span>
              <span className="text-xs text-navy/50">{email}</span>
              {telefone && (<><span className="text-navy/25 text-xs hidden sm:inline">·</span><span className="text-xs text-navy/50">{telefone}</span></>)}
              <button type="button" onClick={() => setStep(1)} className="ml-auto text-[10px] text-gold hover:text-yellow-600 font-heading font-bold transition-colors">
                Editar
              </button>
            </div>

            {/* Banner de incentivo */}
            <div className="mb-6 rounded-2xl overflow-hidden shadow-sm">
              <div className="bg-navy px-5 py-5">
                <p className="text-[10px] font-heading font-bold tracking-[0.2em] uppercase text-gold mb-2">
                  Obrigado, {nome.split(" ")[0]}
                </p>
                <p className="text-white/80 text-sm leading-relaxed">
                  Você está a um passo de ter os melhores especialistas do agronegócio brasileiro ao seu lado. Finalize agora e comece a tomar decisões com mais clareza e confiança.
                </p>
              </div>
              <div className="bg-navy/90 border-t border-white/8 px-5 py-3 flex flex-wrap gap-x-5 gap-y-1.5">
                {["Consultores especializados", "Inteligência de mercado", "Decisões mais rentáveis"].map(b => (
                  <span key={b} className="flex items-center gap-1.5 text-[11px] text-white/50">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#C9A227" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                    {b}
                  </span>
                ))}
              </div>
            </div>

            {/* Resumo do plano */}
            <div className="rounded-2xl border border-navy/10 bg-white px-5 py-4 mb-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-heading font-bold tracking-[0.15em] uppercase text-navy/40 mb-0.5">O Conselho Agro · Plano {plano === "anual" ? "Anual" : "Mensal"}</p>
                  <p className="text-sm font-heading font-bold text-navy">
                    {plano === "anual" ? `12x de R$ ${brl(parcelaFinal)}/mês` : `R$ ${brl(valorFinal)}/mês`}
                  </p>
                  {plano === "anual" && (
                    <p className="text-[11px] text-navy/40">Total R$ {brl(valorFinal)}/ano</p>
                  )}
                </div>
                {desconto ? (
                  <div className="text-right">
                    <p className="text-[11px] text-navy/35 line-through">R$ {brl(valorBase)}</p>
                    <p className="text-sm font-heading font-black text-emerald-600">{desconto.descricao}</p>
                  </div>
                ) : plano === "anual" && economiaMensal > 0 ? (
                  <div className="text-right">
                    <p className="text-[10px] text-emerald-600 font-heading font-bold leading-tight">
                      Melhor<br />custo-benefício
                    </p>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Cupom */}
            <div className="mb-5">
              <div className="flex gap-2">
                <input
                  className={`${inputCls} flex-1 uppercase`}
                  type="text"
                  placeholder="Código de cupom (opcional)"
                  value={cupom}
                  onChange={e => {
                    setCupom(e.target.value)
                    if (cupomStatus !== "idle") { setCupomSt("idle"); setDesconto(null); setCupomErro("") }
                  }}
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); aplicarCupom() } }}
                />
                <button type="button" onClick={aplicarCupom}
                  disabled={!cupom.trim() || cupomStatus === "loading"}
                  className="px-4 py-3 rounded-xl border border-navy/15 bg-white text-navy text-sm font-heading font-bold hover:bg-navy/5 disabled:opacity-40 transition-colors shrink-0">
                  {cupomStatus === "loading" ? "..." : "Aplicar"}
                </button>
              </div>
              {cupomStatus === "ok" && desconto && (
                <p className="mt-1.5 text-xs text-emerald-600 font-heading font-semibold flex items-center gap-1">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
                  {desconto.descricao} aplicado!
                </p>
              )}
              {cupomStatus === "erro" && (
                <p className="mt-1.5 text-xs text-red-500 font-heading font-semibold">{cupomErro}</p>
              )}
            </div>

            <form onSubmit={handleEtapa2} className="flex flex-col gap-5">

              {/* Número do cartão */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className={labelCls} style={{ marginBottom: 0 }}>Número do cartão *</label>
                  {brand && <span className="text-xs text-navy/50 font-heading font-semibold">{brand}</span>}
                </div>
                <input className={inputCls} type="text" inputMode="numeric"
                  placeholder="0000 0000 0000 0000" value={cardNumber}
                  onChange={e => setCardNum(maskCard(e.target.value))} required />
              </div>

              {/* Nome no cartão */}
              <div>
                <label className={labelCls}>Nome no cartão *</label>
                <input className={inputCls} type="text" placeholder="Igual ao impresso no cartão"
                  value={cardHolder}
                  onChange={e => setHolder(e.target.value.toUpperCase())} required />
              </div>

              {/* Validade + CVV */}
              <div className="grid grid-cols-2 gap-4">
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

              {erro && (
                <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{erro}</div>
              )}

              <button type="submit" disabled={loading}
                className="mt-2 inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 transition-colors disabled:opacity-60 shadow-lg shadow-black/10">
                {loading
                  ? <><div className="w-4 h-4 rounded-full border-2 border-navy/30 border-t-navy animate-spin" /> Processando...</>
                  : plano === "anual"
                    ? <>Confirmar 12x de R$ {brl(parcelaFinal)}</>
                    : <>Confirmar R$ {brl(valorFinal)}/mês</>}
              </button>

              <div className="flex items-center justify-center gap-2 text-navy/35 text-xs">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                Pagamento seguro via Asaas · Certificado SSL
              </div>

              <button type="button" onClick={() => setStep(1)}
                className="text-center text-navy/40 text-xs hover:text-navy/60 transition-colors underline underline-offset-2">
                ← Voltar e editar dados pessoais
              </button>
            </form>
          </>
        )}

        {/* Rodapé Raccolto */}
        <div className="mt-12 pt-6 border-t border-navy/10 flex items-center justify-center gap-2">
          <span className="text-[11px] text-navy/25">Plataforma</span>
          <RaccoltoLogo height={16} className="opacity-30" />
        </div>
      </div>
    </div>
  )
}
