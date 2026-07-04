export interface LeadData {
  nome: string
  email: string
  telefone: string
  cpf?: string
  atividade: string
  sistemaGado?: string
}

// encodeLead runs in the browser — uses only web-standard APIs (no Buffer)
export function encodeLead(data: LeadData): string {
  const json = JSON.stringify(data)
  const bytes = new TextEncoder().encode(json)
  let binary = ""
  bytes.forEach(b => { binary += String.fromCharCode(b) })
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "")
}

// decodeLead runs only in Server Components — Buffer is safe here
export function decodeLead(token: string): LeadData | null {
  try {
    const parsed = JSON.parse(Buffer.from(token, "base64url").toString("utf-8"))
    if (!parsed.nome || !parsed.email || !parsed.atividade) return null
    return parsed as LeadData
  } catch {
    return null
  }
}
