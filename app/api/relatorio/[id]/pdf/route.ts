import { NextRequest, NextResponse } from "next/server"
import chromium from "@sparticuz/chromium"
import puppeteer from "puppeteer-core"
import { decodeAny } from "@/lib/diagnostico-crypto"

export const dynamic = "force-dynamic"
export const maxDuration = 60

async function getExecutablePath(): Promise<string> {
  if (process.env.CHROMIUM_EXECUTABLE_PATH) return process.env.CHROMIUM_EXECUTABLE_PATH
  if (process.env.NODE_ENV === "production") return chromium.executablePath()
  // macOS — Chrome local para desenvolvimento
  return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const form = decodeAny(id)
  if (!form) return NextResponse.json({ error: "Token inválido" }, { status: 400 })

  const appBase = process.env.NEXT_PUBLIC_APP_URL ?? "https://oconselhoagro.com.br"
  const reportUrl = `${appBase}/relatorio/${id}`

  const executablePath = await getExecutablePath()

  console.log("[pdf] Iniciando geração | nome:", form.nome, "| url:", reportUrl)

  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | null = null
  try {
    browser = await puppeteer.launch({
      args: [
        ...chromium.args,
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
      ],
      defaultViewport: { width: 1280, height: 900 },
      executablePath,
      headless: true,
    })

    const page = await browser.newPage()

    // Emula mídia print para acionar as classes print:hidden/print:flex do Tailwind
    await page.emulateMediaType("print")
    await page.goto(reportUrl, { waitUntil: "networkidle2", timeout: 45_000 })

    // Aguarda o gráfico SVG renderizar
    await page.waitForSelector("svg", { timeout: 10_000 }).catch(() => null)

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    })

    const nomeCompleto = (form.nome ?? "produtor").trim()
    const nomeArquivo = `Diagnostico_${nomeCompleto.replace(/\s+/g, "_")}.pdf`

    console.log("[pdf] PDF gerado com sucesso | arquivo:", nomeArquivo)

    return new NextResponse(pdf as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${nomeArquivo}"`,
      },
    })
  } catch (err) {
    console.error("[pdf] Erro ao gerar PDF:", err)
    return NextResponse.json({ error: "Erro ao gerar PDF" }, { status: 500 })
  } finally {
    await browser?.close()
  }
}
