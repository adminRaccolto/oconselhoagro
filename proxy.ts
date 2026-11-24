import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Somente o funil do diagnóstico fica público.
// Qualquer outra página (home, /parceiros, /alunos, /inscricao, /resultado…) redireciona para /diagnostico.
const ROTAS_PUBLICAS = [
  "/diagnostico",
  "/questionario",
  "/relatorio",
  "/r",
  "/apresentacao",
  "/checkout",
]

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const liberada = ROTAS_PUBLICAS.some(
    (rota) => pathname === rota || pathname.startsWith(`${rota}/`),
  )
  if (liberada) return NextResponse.next()

  // Mantém a query string (UTMs de campanha, etc.)
  const destino = request.nextUrl.clone()
  destino.pathname = "/diagnostico"
  return NextResponse.redirect(destino, 307)
}

export const config = {
  matcher: [
    // Ignora APIs (webhook Asaas, envio do diagnóstico, PDF), arquivos do Next,
    // imagens OG e qualquer arquivo estático com extensão (logos, favicon…)
    "/((?!api|_next/static|_next/image|opengraph-image|.*\\.[a-zA-Z0-9]+$).*)",
  ],
}
