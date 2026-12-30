'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getCurrentUser } from '@/lib/api/auth'
import { getCampuses, type Campus } from '@/lib/api/campuses'
import { getCurrentSession, getSessions, type Session } from '@/lib/api/sessions'
import { api, ApiError } from '@/lib/api/client'

type Envelope<T> = { success: boolean; data?: T; error?: string }

type DailySummary = {
  date: string
  totals: {
    total: number
    present: number
    absent: number
    late: number
    leave: number
    unmarked: number
  }
  classes: {
    gradeName: string
    sectionName: string
    total: number
    present: number
    absent: number
    late: number
    leave: number
    unmarked: number
    attendancePercentage: number
  }[]
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

export default function StudentAttendanceReportsPage() {
  const router = useRouter()
  const [campuses, setCampuses] = useState<Campus[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [campusId, setCampusId] = useState<number | ''>('')
  const [sessionId, setSessionId] = useState<number | ''>('')
  const [date, setDate] = useState(today())
  const [report, setReport] = useState<DailySummary | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!getCurrentUser()) {
      router.replace('/login')
      return
    }
    ;(async () => {
      const [c, s, current] = await Promise.all([
        getCampuses(true),
        getSessions(true),
        getCurrentSession().catch(() => null),
      ])
      setCampuses(c.filter((x) => x.isActive))
      setSessions(s.filter((x) => x.isActive))
      if (c[0]) setCampusId(c[0].id)
      const sid = current?.id ?? s.find((x) => x.isCurrent)?.id ?? s[0]?.id
      if (sid) setSessionId(sid)
    })()
  }, [router])

  const load = async () => {
    if (!campusId || !sessionId) return
    try {
      setLoading(true)
      setError('')
      const q = new URLSearchParams({
        campusId: String(campusId),
        sessionId: String(sessionId),
        date,
      })
      const res = await api.get<Envelope<DailySummary>>(
        `/api/student-attendance/reports/daily-summary?${q}`
      )
      if (!res.success || !res.data) throw new Error(res.error || 'Failed')
      setReport(res.data)
    } catch (e) {
      setError((e as ApiError).message || (e as Error).message)
      setReport(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Attendance daily summary</h1>
        <p className="text-sm text-gray-600">Class-wise Present / Absent / Late / Leave for a date.</p>
      </div>
      <div className="grid gap-3 rounded-2xl border bg-white p-4 shadow-sm sm:grid-cols-4">
        <select
          className="rounded-lg border px-3 py-2 text-sm"
          value={campusId}
          onChange={(e) => setCampusId(e.target.value ? Number(e.target.value) : '')}
        >
          {campuses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className="rounded-lg border px-3 py-2 text-sm"
          value={sessionId}
          onChange={(e) => setSessionId(e.target.value ? Number(e.target.value) : '')}
        >
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="rounded-lg border px-3 py-2 text-sm"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <button
          type="button"
          className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
          onClick={() => void load()}
        >
          Run report
        </button>
      </div>
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {loading && <p className="text-sm text-gray-500">Loading…</p>}
      {report && (
        <>
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-gray-100 px-3 py-1">Total {report.totals.total}</span>
            <span className="rounded-full bg-emerald-50 px-3 py-1">P {report.totals.present}</span>
            <span className="rounded-full bg-rose-50 px-3 py-1">A {report.totals.absent}</span>
            <span className="rounded-full bg-amber-50 px-3 py-1">L {report.totals.late}</span>
            <span className="rounded-full bg-sky-50 px-3 py-1">Leave {report.totals.leave}</span>
            <span className="rounded-full bg-gray-200 px-3 py-1">
              Unmarked {report.totals.unmarked}
            </span>
          </div>
          <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Sr. No</th>
                  <th className="px-3 py-2">Class</th>
                  <th className="px-3 py-2">Total</th>
                  <th className="px-3 py-2">P</th>
                  <th className="px-3 py-2">A</th>
                  <th className="px-3 py-2">Late</th>
                  <th className="px-3 py-2">Leave</th>
                  <th className="px-3 py-2">Unmarked</th>
                  <th className="px-3 py-2">%</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {report.classes.map((c, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 text-gray-500">{idx + 1}</td>
                    <td className="px-3 py-2">
                      {c.gradeName} / {c.sectionName}
                    </td>
                    <td className="px-3 py-2">{c.total}</td>
                    <td className="px-3 py-2">{c.present}</td>
                    <td className="px-3 py-2">{c.absent}</td>
                    <td className="px-3 py-2">{c.late}</td>
                    <td className="px-3 py-2">{c.leave}</td>
                    <td className="px-3 py-2">{c.unmarked}</td>
                    <td className="px-3 py-2">{c.attendancePercentage}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
