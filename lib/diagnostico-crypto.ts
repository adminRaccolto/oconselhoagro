import { createCipheriv, createDecipheriv, randomBytes } from "crypto"
import type { FormSnapshot } from "./diagnostico-score"
import { decodeRelatorio } from "./diagnostico-codec"

// Byte 0x01 identifica tokens criptografados vs. tokens legacy (base64 puro)
const VERSION = 0x01

function getKey(): Buffer {
  const hex = process.env.SNAPSHOT_ENCRYPTION_KEY
  if (!hex || hex.length !== 64) {
    throw new Error(
      "SNAPSHOT_ENCRYPTION_KEY ausente ou inválida. " +
      "Defina 64 chars hex (32 bytes) no .env.local e nas variáveis Vercel."
    )
  }
  return Buffer.from(hex, "hex")
}

/** Gera um token criptografado (AES-256-GCM) para o snapshot do formulário. */
export function encryptSnapshot(form: FormSnapshot): string {
  const key = getKey()
  const iv  = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key, iv)
  const json = JSON.stringify(form)
  const encrypted = Buffer.concat([cipher.update(json, "utf8"), cipher.final()])
  const tag = cipher.getAuthTag() // 16 bytes — autenticação GCM

  // layout: version(1) + iv(12) + tag(16) + ciphertext
  const payload = Buffer.concat([Buffer.from([VERSION]), iv, tag, encrypted])
  return payload.toString("base64url")
}

/** Decripta um token gerado por encryptSnapshot. Retorna null em caso de falha. */
export function decryptSnapshot(token: string): FormSnapshot | null {
  try {
    const key     = getKey()
    const payload = Buffer.from(token, "base64url")
    if (payload.length < 30 || payload[0] !== VERSION) return null
    const iv         = payload.subarray(1, 13)
    const tag        = payload.subarray(13, 29)
    const ciphertext = payload.subarray(29)
    const decipher   = createDecipheriv("aes-256-gcm", key, iv)
    decipher.setAuthTag(tag)
    const json = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8")
    return JSON.parse(json) as FormSnapshot
  } catch {
    return null
  }
}

/**
 * Decodifica qualquer token — novo (criptografado) ou legado (base64).
 * Use esta função em todos os pontos de leitura para garantir
 * retrocompatibilidade com links já enviados por e-mail.
 */
export function decodeAny(token: string): FormSnapshot | null {
  return decryptSnapshot(token) ?? decodeRelatorio(token)
}
