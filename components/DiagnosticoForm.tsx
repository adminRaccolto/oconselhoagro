"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Loader2 } from "lucide-react"
import { encodeLead } from "@/lib/lead-codec"

type Atividade = "soja" | "milho" | "algodao" | "cana" | "gado" | "outro"
type SistemaGado = "pasto" | "semi" | "confinado"

interface FormState {
  nomeCompleto: string
  celular: string
  email: string
  atividade: Atividade | null
  sistemaGado: SistemaGado | null
}

function maskPhone(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 11)
  if (d.length <= 2)  return d.replace(/^(\d{0,2})/, "($1")
  if (d.length <= 7)  return d.replace(/^(\d{2})(\d{0,5})/, "($1) $2")
  return d.replace(/^(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3")
}

const ATIVIDADES = [
  { valor: "soja",    label: "Soja" },
  { valor: "milho",   label: "Milho" },
  { valor: "algodao", label: "Algodão" },
  { valor: "gado",    label: "Gado" },
  { valor: "cana",    label: "Cana" },
  { valor: "outro",   label: "Outro" },
]

const SISTEMAS_GADO = [
  { valor: "pasto",     label: "Boi a pasto" },
  { valor: "semi",      label: "Semi-confinado" },
  { valor: "confinado", label: "Confinamento" },
]

export function DiagnosticoForm({ dark = false }: { dark?: boolean }) {
  const router = useRouter()
  const [step, setStep] = useState<"identificacao" | "atividade">("identificacao")
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState("")

  const [form, setForm] = useState<FormState>({
    nomeCompleto: "", celular: "", email: "",
    atividade: null, sistemaGado: null,
  })

  function set<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm(f => ({ ...f, [field]: value }))
    setErro("")
  }

  const a = form.atividade
  const s = form.sistemaGado

  async function avancarParaAtividade() {
    if (!form.nomeCompleto || !form.celular || !form.email)
      return setErro("Preencha todos os campos obrigatórios.")
    setLoading(true)
    try {
      fetch("/api/diagnostico/sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ celular: form.celular, nomeCompleto: form.nomeCompleto, email: form.email }),
      }).catch(() => {})
      setStep("atividade")
    } finally {
      setLoading(false)
    }
  }

  async function avancarParaQuestionario() {
    if (!a) return setErro("Selecione a atividade principal.")
    if (a === "gado" && !s) return setErro("Selecione o sistema de produção.")
    setErro("")

    if (a === "outro") {
      fetch("/api/diagnostico/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: form.nomeCompleto, email: form.email, telefone: form.celular, atividade: "outro" }),
      }).catch(() => {})
      router.push(`/diagnostico/obrigado?email=${encodeURIComponent(form.email)}`)
      return
    }

    const token = encodeLead({
      nome: form.nomeCompleto, email: form.email,
      telefone: form.celular, atividade: a, sistemaGado: s ?? undefined,
    })
    router.push(`/questionario/${token}`)
  }

  // Styles — light (default) vs dark (glass card on dark bg)
  const labelCls = dark
    ? "block text-xs font-heading font-semibold text-white/55 uppercase tracking-wide mb-2"
    : "block text-xs font-heading font-semibold text-navy/60 uppercase tracking-wide mb-2"

  const inputCls = dark
    ? "w-full px-4 py-3.5 rounded-xl border border-white/20 bg-white/10 text-white placeholder:text-white/35 text-sm focus:outline-none focus:ring-2 focus:ring-gold/60 focus:border-gold/60 transition backdrop-blur-sm"
    : "w-full px-4 py-3 rounded-xl border border-navy/15 bg-white text-navy text-sm focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold transition"

  const choiceCls = (active: boolean) => dark
    ? `py-3 rounded-xl border text-sm font-heading font-bold transition-colors ${active ? "bg-gold text-navy border-gold" : "border-white/20 text-white/80 hover:border-white/40 hover:bg-white/5"}`
    : `py-3 rounded-xl border text-sm font-heading font-bold transition-colors ${active ? "bg-navy text-gold border-navy" : "border-navy/15 text-navy hover:border-navy/40"}`

  const radioItemCls = (active: boolean) => dark
    ? `text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${active ? "bg-gold/90 text-navy border-gold" : "border-white/20 text-white/80 hover:border-white/40 hover:bg-white/5"}`
    : `text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${active ? "bg-navy text-gold border-navy" : "border-navy/15 text-navy hover:border-navy/40"}`

  const erroCls = dark ? "text-red-300 text-xs text-center" : "text-red-600 text-xs text-center"
  const voltarCls = dark
    ? "text-white/30 text-xs text-center hover:text-white/50 transition-colors"
    : "text-navy/40 text-xs text-center hover:text-navy/60 transition-colors"

  return (
    <div className="w-full">

      {/* STEP 1 — Identificação */}
      {step === "identificacao" && (
        <div className="flex flex-col gap-4">
          <div>
            <label className={labelCls}>Nome Completo *</label>
            <input className={inputCls} placeholder="Seu nome completo"
              value={form.nomeCompleto} onChange={e => set("nomeCompleto", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Celular com DDD *</label>
            <input className={inputCls} placeholder="(00) 00000-0000" type="tel"
              value={form.celular} onChange={e => set("celular", maskPhone(e.target.value))} />
          </div>
          <div>
            <label className={labelCls}>E-mail *</label>
            <input className={inputCls} placeholder="seu@email.com.br" type="email"
              value={form.email} onChange={e => set("email", e.target.value)} />
          </div>
          {erro && <p className={erroCls}>{erro}</p>}
          <button onClick={avancarParaAtividade} disabled={loading}
            className="mt-1 inline-flex items-center justify-center gap-2 w-full py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 active:scale-[.98] transition-all disabled:opacity-60 shadow-lg shadow-gold/20">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Continuar <ArrowRight className="w-4 h-4" /></>}
          </button>
        </div>
      )}

      {/* STEP 2 — Atividade */}
      {step === "atividade" && (
        <div className="flex flex-col gap-5">
          <div>
            <label className={labelCls}>Qual sua atividade principal?</label>
            <div className="grid grid-cols-3 gap-2">
              {ATIVIDADES.map(op => (
                <button key={op.valor} type="button"
                  onClick={() => { set("atividade", op.valor as Atividade); set("sistemaGado", null) }}
                  className={choiceCls(form.atividade === op.valor)}>
                  {op.label}
                </button>
              ))}
            </div>
          </div>

          {a === "gado" && (
            <div>
              <label className={labelCls}>Sistema de produção</label>
              <div className="flex flex-col gap-2">
                {SISTEMAS_GADO.map(op => (
                  <button key={op.valor} type="button" onClick={() => set("sistemaGado", op.valor as SistemaGado)}
                    className={radioItemCls(s === op.valor)}>
                    {op.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {a === "outro" && (
            <div className={`rounded-xl px-5 py-4 ${dark ? "border border-white/15 bg-white/5" : "border border-navy/10 bg-navy/5"}`}>
              <p className={`text-sm leading-relaxed ${dark ? "text-white/60" : "text-navy/70"}`}>
                Os questionários específicos para outras atividades estão em desenvolvimento.
                Seus dados serão registrados e entraremos em contato em breve.
              </p>
            </div>
          )}

          {erro && <p className={erroCls}>{erro}</p>}
          <button onClick={avancarParaQuestionario}
            className="inline-flex items-center justify-center gap-2 w-full py-4 rounded-full bg-gold text-navy font-heading font-black text-sm tracking-wide uppercase hover:bg-yellow-400 active:scale-[.98] transition-all shadow-lg shadow-gold/20">
            {a === "outro" ? "Registrar interesse" : "Ir para o diagnóstico"} <ArrowRight className="w-4 h-4" />
          </button>

          <button onClick={() => { setStep("identificacao"); setErro("") }} className={voltarCls}>
            ← Voltar
          </button>
        </div>
      )}
    </div>
  )
}
