export interface LeadData {
  nome: string
  email: string
  telefone: string
  cpf?: string
  atividade: string
  sistemaGado?: string
}

export function encodeLead(data: LeadData): string {
  return Buffer.from(JSON.stringify(data)).toString("base64url")
}

export function decodeLead(token: string): LeadData | null {
  try {
    const parsed = JSON.parse(Buffer.from(token, "base64url").toString("utf-8"))
    if (!parsed.nome || !parsed.email || !parsed.atividade) return null
    return parsed as LeadData
  } catch {
    return null
  }
}
