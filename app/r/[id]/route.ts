import { NextRequest, NextResponse } from "next/server"
import { resolveShortLink } from "@/lib/short-link"

const appBase = process.env.NEXT_PUBLIC_APP_URL ?? "https://oconselhoagro.com.br"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const token = await resolveShortLink(id)
  if (!token) return NextResponse.redirect(new URL("/", appBase), { status: 302 })
  return NextResponse.redirect(new URL(`/relatorio/${token}`, appBase), { status: 302 })
}
