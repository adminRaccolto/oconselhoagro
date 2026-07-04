"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Loader2, CheckCircle2 } from "lucide-react"

interface Props {
  id: string
  nome: string
  email: string
  telefone: string
}

interface Endereco {
  logradouro: string
  bairro: string
  localidade: string
  uf: string
}

function maskCpf(v: string): string {
  return v
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, "$1.$2.$3-$4")
}

function maskCep(v: string): string {
  return v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2")
}

export function InscricaoForm({ id, nome, email, telefone }: Props) {
  const [cpf, setCpf] = useState("")
  const [cep, setCep] = useState("")
  const [rua, setRua] = useState("")
  const [numero, setNumero] = useState("")
  const [complemento, setComplemento] = useState("")
  const [bairro, setBairro] = useState("")
  const [cidade, setCidade] = useState("")
  const [estado, setEstado] = useState("")
  const [loadingCep, setLoadingCep] = useState(false)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState("")
  const [enviado, setEnviado] = useState(false)
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null)

  const labelCls = "block text-xs font-heading font-semibold text-navy/60 uppercase tracking-wide mb-2"
  const inputCls = "w-full px-4 py-3 rounded-xl border border-navy/15 bg-white text-navy text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition"
  const inputROCls = "w-full px-4 py-3 rounded-xl border border-navy/10 bg-navy/4 text-navy/50 text-sm cursor-default select-none"

  async function buscarCep(valor: string) {
    const clean = valor.replace(/\D/g, "")
    if (clean.length !== 8) return
    setLoadingCep(true)
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`)
      const data: Endereco & { erro?: boolean } = await res.json()
      if (!data.erro) {
        setRua(data.logradouro ?? "")
        setBairro(data.bairro ?? "")
        setCidade(data.localidade ?? "")
        setEstado(data.uf ?? "")
      }
    } catch { /* ignore */ }
    finally { setLoadingCep(false) }
  }

  useEffect(() => {
    const clean = cep.replace(/\D/g, "")
    if (clean.length === 8) buscarCep(clean)
  }, [cep])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErro("")

    const cpfClean = cpf.replace(/\D/g, "")
    if (cpfClean.length !== 11) return setErro("CPF inválido — informe os 11 dígitos.")
    const cepClean = cep.replace(/\D/g, "")
    if (cepClean.length !== 8) return setErro("CEP inválido — informe os 8 dígitos.")
    if (!numero) return setErro("Informe o número do endereço.")

    setLoading(true)
    try {
      const res = await fetch("/api/inscricao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          relatorioId: id,
          nome, email, telefone,
          cpf: cpfClean,
          cep: cepClean,
          rua, numero, complemento, bairro, cidade, estado,
        }),
      })

      const data = await res.json()
      if (!res.ok) return setErro(data.error ?? "Erro ao processar inscrição. Tente novamente.")

      setCheckoutUrl(data.checkoutUrl ?? null)
      setEnviado(true)
      if (data.checkoutUrl) {
        setTimeout(() => { window.location.href = data.checkoutUrl as string }, 1200)
      }
    } catch {
      setErro("Erro de conexão. Verifique sua internet e tente novamente.")
    } finally {
      setLoading(false)
    }
  }

  if (enviado) {
    return (
      <div className="min-h-screen bg-[#f5f7fa] flex flex-col">
        <div className="px-6 py-4 bg-navy border-b border-white/10">
          <Link href="/"><Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={140} height={30} className="h-7 w-auto" /></Link>
        </div>
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="text-center max-w-sm">
            <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>
            <h2 className="font-heading font-black text-navy text-xl mb-2">Inscrição confirmada!</h2>
            {checkoutUrl ? (
              <>
                <p className="text-navy/60 text-sm">Redirecionando para o pagamento...</p>
                <div className="mt-6 w-8 h-8 rounded-full border-2 border-gold/40 border-t-gold animate-spin mx-auto" />
              </>
            ) : (
              <p className="text-navy/60 text-sm leading-relaxed">
                Seu cadastro foi recebido.<br />
                Nossa equipe entrará em contato em breve.
              </p>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f5f7fa]">

      {/* Header */}
      <div className="bg-navy px-6 py-4 border-b border-white/10">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <Link href="/"><Image src="/logos/oconselhoagro_br.png" alt="O Conselho Agro" width={140} height={30} className="h-7 w-auto" /></Link>
          <Link href={`/relatorio/${id}`} className="text-white/40 text-xs hover:text-white/60 transition-colors">
            ← Voltar ao diagnóstico
          </Link>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-10">

        {/* Title */}
        <div className="mb-8">
          <p className="text-[10px] font-heading font-bold tracking-[0.2em] uppercase text-gold/80 mb-2">Inscrição</p>
          <h1 className="text-2xl font-heading font-black text-navy leading-tight mb-2">
            Bem-vindo ao Conselho Agro
          </h1>
          <p className="text-navy/55 text-sm leading-relaxed">
            Complete seu cadastro para finalizar a inscrição e acessar o pagamento.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">

          {/* Dados pré-preenchidos */}
          <div className="rounded-2xl border border-navy/10 bg-white/70 px-5 py-4 flex flex-col gap-3">
            <p className="text-[9px] font-heading font-bold tracking-[0.15em] uppercase text-navy/40 mb-1">
              Dados confirmados
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Nome</label>
                <div className={inputROCls}>{nome}</div>
              </div>
              <div>
                <label className={labelCls}>Telefone</label>
                <div className={inputROCls}>{telefone}</div>
              </div>
            </div>
            <div>
              <label className={labelCls}>E-mail</label>
              <div className={inputROCls}>{email}</div>
            </div>
          </div>

          {/* CPF */}
          <div>
            <label className={labelCls}>CPF *</label>
            <input
              className={inputCls}
              type="text"
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={cpf}
              onChange={e => setCpf(maskCpf(e.target.value))}
              required
            />
          </div>

          {/* CEP */}
          <div>
            <label className={labelCls}>CEP *</label>
            <div className="relative">
              <input
                className={inputCls}
                type="text"
                inputMode="numeric"
                placeholder="00000-000"
                value={cep}
                onChange={e => setCep(maskCep(e.target.value))}
                required
              />
              {loadingCep && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="w-4 h-4 text-gold animate-spin" />
                </div>
              )}
            </div>
          </div>

          {/* Rua + Número */}
          <div className="grid grid-cols-[1fr_100px] gap-3">
            <div>
              <label className={labelCls}>Rua / Logradouro *</label>
              <input className={inputCls} type="text" placeholder="Nome da rua" value={rua} onChange={e => setRua(e.target.value)} required />
            </div>
            <div>
              <label className={labelCls}>Número *</label>
              <input className={inputCls} type="text" placeholder="Nº" value={numero} onChange={e => setNumero(e.target.value)} required />
            </div>
          </div>

          {/* Complemento */}
          <div>
            <label className={labelCls}>Complemento <span className="text-navy/30 normal-case font-normal">(opcional)</span></label>
            <input className={inputCls} type="text" placeholder="Apto, sala, bloco..." value={complemento} onChange={e => setComplemento(e.target.value)} />
          </div>

          {/* Bairro + Cidade + Estado */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Bairro</label>
              <input className={inputCls} type="text" placeholder="Bairro" value={bairro} onChange={e => setBairro(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Cidade *</label>
              <input className={inputCls} type="text" placeholder="Cidade" value={cidade} onChange={e => setCidade(e.target.value)} required />
            </div>
            <div>
              <label className={labelCls}>Estado *</label>
              <input className={inputCls} type="text" placeholder="UF" maxLength={2} value={estado} onChange={e => setEstado(e.target.value.toUpperCase())} required />
            </div>
          </div>

          {erro && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {erro}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 transition-colors disabled:opacity-60 shadow-lg shadow-black/10"
          >
            {loading
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Processando...</>
              : <>Ir para o Pagamento <ArrowRight className="w-4 h-4" /></>
            }
          </button>

          <p className="text-center text-navy/35 text-xs font-heading tracking-wide">
            Ambiente seguro · Pagamento via Asaas
          </p>
        </form>
      </div>
    </div>
  )
}
