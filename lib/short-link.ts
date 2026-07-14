import { Redis } from "@upstash/redis"

const TTL = 60 * 60 * 24 * 730 // 2 anos

function getRedis(): Redis | null {
  const url   = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  return new Redis({ url, token })
}

export async function createShortLink(token: string): Promise<string | null> {
  const redis = getRedis()
  if (!redis) return null
  const id = Buffer.from(crypto.getRandomValues(new Uint8Array(6))).toString("base64url")
  await redis.set(`sl:${id}`, token, { ex: TTL })
  return id
}

export async function resolveShortLink(id: string): Promise<string | null> {
  const redis = getRedis()
  if (!redis) return null
  return redis.get<string>(`sl:${id}`)
}
