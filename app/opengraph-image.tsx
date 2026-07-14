import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import { join } from "node:path"

export const alt = "O Conselho Agro — Diagnóstico de Posicionamento Gerencial"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function Image() {
  const logoData = await readFile(join(process.cwd(), "public/logos/oconselhoagro_br.png"))
  const logoSrc = `data:image/png;base64,${logoData.toString("base64")}`

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0d2744",
        }}
      >
        {/* Faixa dourada topo */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 6,
            backgroundImage: "linear-gradient(90deg, #c9a227, #e8c84a, #c9a227)",
          }}
        />

        {/* Logo branca */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={340} style={{ marginBottom: 36 }} alt="" />

        {/* Separador dourado */}
        <div
          style={{
            width: 56,
            height: 2,
            backgroundColor: "#c9a227",
            marginBottom: 28,
          }}
        />

        {/* Subtítulo */}
        <div
          style={{
            fontSize: 26,
            color: "#c9a227",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            fontFamily: "sans-serif",
            fontWeight: 700,
          }}
        >
          Diagnóstico de Posicionamento Gerencial
        </div>

        {/* Rodapé */}
        <div
          style={{
            position: "absolute",
            bottom: 32,
            fontSize: 17,
            color: "rgba(255,255,255,0.35)",
            fontFamily: "sans-serif",
            letterSpacing: "0.08em",
          }}
        >
          Uma iniciativa da Raccolto
        </div>

        {/* Faixa dourada rodapé */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 4,
            backgroundImage: "linear-gradient(90deg, #c9a227, #e8c84a, #c9a227)",
          }}
        />
      </div>
    ),
    size,
  )
}
