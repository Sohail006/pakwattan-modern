'use client'

import { useEffect, useState } from 'react'
import {
  fetchMyAttendanceToday,
  invalidateMyAttendanceCache,
  peekMyAttendanceCache,
} from '@/lib/attendance/myAttendanceCache'

type EnrollmentState = {
  loading: boolean
  enrolled: boolean
  /** True when /me failed (network/API) — not the same as unassigned */
  error: boolean
}

/** Invalidate after admin roster changes or successful punch soft-refresh. */
export function invalidateAttendanceEnrollmentCache() {
  invalidateMyAttendanceCache()
}

/**
 * True when the signed-in user has an Active staff-attendance assignment.
 * Shares one in-flight /me request (and payload cache) across Sidebar, Header, and dashboards.
 */
export function useAttendanceEnrollment(): EnrollmentState {
  const cached = peekMyAttendanceCache()
  const [loading, setLoading] = useState(!cached)
  const [enrolled, setEnrolled] = useState(Boolean(cached?.assigned))
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const me = await fetchMyAttendanceToday()
        if (!cancelled) {
          setEnrolled(Boolean(me?.assigned))
          setError(false)
        }
      } catch {
        if (!cancelled) {
          setError(true)
          const fallback = peekMyAttendanceCache()
          if (!fallback) setEnrolled(false)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return { loading, enrolled, error }
}
