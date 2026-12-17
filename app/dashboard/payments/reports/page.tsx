'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getCurrentUser } from '@/lib/api/auth'
import { getCampuses, type Campus } from '@/lib/api/campuses'
import { getCurrentSession, getSessions, type Session } from '@/lib/api/sessions'
import { api, ApiError } from '@/lib/api/client'
import { FEE_STATUS, type FeeInvoice } from '@/lib/api/fees'

type Envelope<T> = { success: boolean; data?: T; error?: string }

function money(n: number) {
  return `Rs ${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}

export default function FeeReportsPage() {
  const router = useRouter()
  const [tab, setTab] = useState<'outstanding' | 'defaulters'>('outstanding')
  const [campuses, setCampuses] = useState<Campus[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [campusId, setCampusId] = useState<number | ''>('')
  const [sessionId, setSessionId] = useState<number | ''>('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [outstanding, setOutstanding] = useState<{
    totalInvoices: number
    totalOutstanding: number
    items: FeeInvoice[]
  } | null>(null)
  const [defaulters, setDefaulters] = useState<{
    defaulterCount: number
    totalOverdue: number
    items: {
      studentId: number
      studentName: string
      gradeName: string
      sectionName: string
      overdueInvoices: number
      overdueBalance: number
      oldestDueDate: string
    }[]
  } | null>(null)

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

  const run = async () => {
    if (!campusId) return
    try {
      setLoading(true)
      setError('')
      const q = new URLSearchParams({ campusId: String(campusId) })
      if (sessionId) q.set('sessionId', String(sessionId))
      if (tab === 'outstanding') {
        const res = await api.get<Envelope<typeof outstanding>>(
          `/api/fees/reports/outstanding?${q}`
        )
        if (!res.success) throw new Error(res.error || 'Failed')
        setOutstanding(res.data || null)
      } else {
        const res = await api.get<Envelope<typeof defaulters>>(
          `/api/fees/reports/defaulters?${q}`
        )
        if (!res.success) throw new Error(res.error || 'Failed')
        setDefaulters(res.data || null)
      }
    } catch (e) {
      setError((e as ApiError).message || (e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Fee reports</h1>
        <p className="text-sm text-gray-600">Outstanding balances and overdue defaulters by campus.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            tab === 'outstanding' ? 'bg-emerald-700 text-white' : 'bg-gray-100'
          }`}
          onClick={() => setTab('outstanding')}
        >
          Outstanding
        </button>
        <button
          type="button"
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            tab === 'defaulters' ? 'bg-emerald-700 text-white' : 'bg-gray-100'
          }`}
          onClick={() => setTab('defaulters')}
        >
          Defaulters
        </button>
      </div>
      <div className="grid gap-3 rounded-2xl border bg-white p-4 shadow-sm sm:grid-cols-3">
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
        <button
          type="button"
          className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
          onClick={() => void run()}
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

      {tab === 'outstanding' && outstanding && (
        <div className="space-y-3">
          <p className="text-sm">
            {outstanding.totalInvoices} invoices · {money(outstanding.totalOutstanding)} outstanding
          </p>
          <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Invoice</th>
                  <th className="px-3 py-2">Student</th>
                  <th className="px-3 py-2">Balance</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {outstanding.items.map((i) => (
                  <tr key={i.id}>
                    <td className="px-3 py-2 font-mono text-xs">
                      <a className="text-emerald-700 hover:underline" href={`/dashboard/payments/challan/${i.id}`}>
                        {i.invoiceNumber}
                      </a>
                    </td>
                    <td className="px-3 py-2">{i.studentNameSnapshot}</td>
                    <td className="px-3 py-2">{money(i.balanceAmount)}</td>
                    <td className="px-3 py-2">{FEE_STATUS[i.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'defaulters' && defaulters && (
        <div className="space-y-3">
          <p className="text-sm">
            {defaulters.defaulterCount} students · {money(defaulters.totalOverdue)} overdue
          </p>
          <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Student</th>
                  <th className="px-3 py-2">Class</th>
                  <th className="px-3 py-2">Overdue slips</th>
                  <th className="px-3 py-2">Balance</th>
                  <th className="px-3 py-2">Oldest due</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {defaulters.items.map((d) => (
                  <tr key={d.studentId}>
                    <td className="px-3 py-2">{d.studentName}</td>
                    <td className="px-3 py-2">
                      {d.gradeName} {d.sectionName}
                    </td>
                    <td className="px-3 py-2">{d.overdueInvoices}</td>
                    <td className="px-3 py-2">{money(d.overdueBalance)}</td>
                    <td className="px-3 py-2">{new Date(d.oldestDueDate).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
