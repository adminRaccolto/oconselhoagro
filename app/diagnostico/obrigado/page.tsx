import Image from "next/image"
import Link from "next/link"

export const metadata = {
  title: "Diagnóstico enviado — O Conselho Agro",
}

export default async function DiagnosticoObrigadoPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>
}) {
  const { email } = await searchParams
  const emailDisplay = email ? decodeURIComponent(email) : null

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
      <div className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="text-center max-w-md w-full">

          {/* Ícone envelope */}
          <div className="w-20 h-20 rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center mx-auto mb-8">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#c9a227" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
          </div>

          {/* Título */}
          <p className="text-gold text-[10px] font-bold tracking-[0.2em] uppercase mb-3">
            Diagnóstico enviado
          </p>
          <h1 className="text-white text-2xl sm:text-3xl font-black leading-tight mb-5">
            Verifique seu e-mail
          </h1>

          {emailDisplay ? (
            <>
              <p className="text-white/50 text-sm leading-relaxed mb-1">
                Enviamos o link de acesso para
              </p>
              <p className="text-white font-semibold text-base mb-7 break-all">
                {emailDisplay}
              </p>
            </>
          ) : (
            <p className="text-white/50 text-sm leading-relaxed mb-7">
              Enviamos o link de acesso para o seu e-mail.
            </p>
          )}

          <p className="text-white/35 text-xs leading-relaxed mb-10">
            O link abre seu diagnóstico personalizado.<br />
            Verifique também a caixa de spam.
          </p>

          <div className="w-16 h-px bg-white/10 mx-auto mb-8" />

          <p className="text-white/20 text-xs tracking-wide">
            O Conselho Agro · Um produto Raccolto
          </p>

        </div>
      </div>
    </div>
  )
}
