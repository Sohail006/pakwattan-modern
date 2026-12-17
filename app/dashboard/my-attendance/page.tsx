'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getCurrentUser } from '@/lib/api/auth'
import { api, ApiError } from '@/lib/api/client'

type Envelope<T> = { success: boolean; data?: T; error?: string }

type DayRow = {
  date: string
  status: string
  statusValue?: number
  remarks?: string | null
}

type PortalItem = {
  studentId: number
  studentName: string
  year: number
  month: number
  summary: {
    totalDays: number
    present: number
    absent: number
    late: number
    leave: number
    attendancePercentage: number
  } | null
  days: DayRow[]
}

export default function MyAttendancePage() {
  const router = useRouter()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [items, setItems] = useState<PortalItem[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async (y: number, m: number) => {
    try {
      setLoading(true)
      setError('')
      const res = await api.get<Envelope<PortalItem[]>>(
        `/api/student-attendance/portal/my?year=${y}&month=${m}`
      )
      if (!res.success) throw new Error(res.error || 'Failed to load attendance')
      setItems(res.data || [])
    } catch (e) {
      setError((e as ApiError).message || (e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!getCurrentUser()) {
      router.replace('/login')
      return
    }
    void load(year, month)
  }, [router, year, month])

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My attendance</h1>
          <p className="text-sm text-gray-600">Monthly attendance for linked students.</p>
        </div>
        <div className="flex gap-2">
          <select
            className="rounded-lg border px-3 py-2 text-sm"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {new Date(2000, m - 1, 1).toLocaleString('en', { month: 'long' })}
              </option>
            ))}
          </select>
          <select
            className="rounded-lg border px-3 py-2 text-sm"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {[year - 1, year, year + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <p className="text-sm text-gray-500">Loading…</p>}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {items.map((item) => (
        <div key={item.studentId} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">{item.studentName}</h2>
          {item.summary && (
            <div className="mt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-900">
                Present {item.summary.present}
              </span>
              <span className="rounded-full bg-rose-50 px-3 py-1 text-rose-900">
                Absent {item.summary.absent}
              </span>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-900">
                Late {item.summary.late}
              </span>
              <span className="rounded-full bg-sky-50 px-3 py-1 text-sky-900">
                Leave {item.summary.leave}
              </span>
              <span className="rounded-full bg-gray-100 px-3 py-1">
                {item.summary.attendancePercentage}%
              </span>
            </div>
          )}
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {item.days.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-3 py-6 text-center text-gray-500">
                      No marks this month.
                    </td>
                  </tr>
                ) : (
                  item.days.map((d) => (
                    <tr key={d.date}>
                      <td className="px-3 py-2">{new Date(d.date).toLocaleDateString()}</td>
                      <td className="px-3 py-2">{d.status}</td>
                      <td className="px-3 py-2 text-gray-600">{d.remarks || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  )
}
