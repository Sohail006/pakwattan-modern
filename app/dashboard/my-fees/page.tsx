'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getCurrentUser } from '@/lib/api/auth'
import { api, ApiError } from '@/lib/api/client'
import { FEE_STATUS, type FeeInvoice } from '@/lib/api/fees'

type Envelope<T> = { success: boolean; data?: T; error?: string }

type PortalItem = {
  studentId: number
  studentName: string
  summary: {
    totalDue: number
    totalPaid: number
    unpaidCount: number
    overdueCount: number
    recentInvoices: FeeInvoice[]
  }
}

function money(n: number) {
  return `Rs ${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}

export default function MyFeesPage() {
  const router = useRouter()
  const [items, setItems] = useState<PortalItem[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const user = getCurrentUser()
    if (!user) {
      router.replace('/login')
      return
    }
    ;(async () => {
      try {
        const res = await api.get<Envelope<PortalItem[]>>('/api/fees/portal/my')
        if (!res.success) throw new Error(res.error || 'Failed to load dues')
        setItems(res.data || [])
      } catch (e) {
        setError((e as ApiError).message || (e as Error).message)
      } finally {
        setLoading(false)
      }
    })()
  }, [router])

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My fees</h1>
        <p className="text-sm text-gray-600">Dues and challans for linked students.</p>
      </div>
      {loading && <p className="text-sm text-gray-500">Loading…</p>}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {!loading && items.length === 0 && !error && (
        <p className="text-sm text-gray-500">No linked student fee records found.</p>
      )}
      {items.map((item) => (
        <div key={item.studentId} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">{item.studentName}</h2>
          <div className="mt-2 flex flex-wrap gap-3 text-sm">
            <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-900">
              Due {money(item.summary.totalDue)}
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-900">
              Paid {money(item.summary.totalPaid)}
            </span>
            <span className="rounded-full bg-gray-100 px-3 py-1">
              Unpaid {item.summary.unpaidCount}
              {item.summary.overdueCount > 0 ? ` · Overdue ${item.summary.overdueCount}` : ''}
            </span>
          </div>
          <table className="mt-4 min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Invoice</th>
                <th className="px-3 py-2">Period</th>
                <th className="px-3 py-2">Balance</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {item.summary.recentInvoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-3 py-2 font-mono text-xs">{inv.invoiceNumber}</td>
                  <td className="px-3 py-2">{inv.periodNameSnapshot}</td>
                  <td className="px-3 py-2">{money(inv.balanceAmount)}</td>
                  <td className="px-3 py-2">{FEE_STATUS[inv.status]}</td>
                  <td className="px-3 py-2 text-right">
                    <Link
                      href={`/dashboard/payments/challan/${inv.id}`}
                      className="text-emerald-700 hover:underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}
