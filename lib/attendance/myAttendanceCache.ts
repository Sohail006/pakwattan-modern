import { getMyAttendanceToday } from '@/lib/api/attendance'

export type MyAttendanceToday = Awaited<ReturnType<typeof getMyAttendanceToday>>

type CacheEntry = {
  data: MyAttendanceToday
  at: number
}

const CACHE_TTL_MS = 60_000
let memoryCache: CacheEntry | null = null
let inflight: Promise<MyAttendanceToday> | null = null

export function peekMyAttendanceCache(): MyAttendanceToday | null {
  if (!memoryCache) return null
  if (Date.now() - memoryCache.at >= CACHE_TTL_MS) return null
  return memoryCache.data
}

export function setMyAttendanceCache(data: MyAttendanceToday) {
  memoryCache = { data, at: Date.now() }
}

export function invalidateMyAttendanceCache() {
  memoryCache = null
  inflight = null
}

/**
 * Shared /me fetch used by enrollment gates and CheckInPanel.
 * Dedupes in-flight requests and keeps a short TTL cache.
 */
export async function fetchMyAttendanceToday(options?: {
  force?: boolean
}): Promise<MyAttendanceToday> {
  const force = Boolean(options?.force)
  if (!force && memoryCache && Date.now() - memoryCache.at < CACHE_TTL_MS) {
    return memoryCache.data
  }

  if (!force && inflight) return inflight

  const request = getMyAttendanceToday()
    .then((data) => {
      memoryCache = { data, at: Date.now() }
      return data
    })
    .finally(() => {
      if (inflight === request) inflight = null
    })

  if (!force) inflight = request
  return request
}
