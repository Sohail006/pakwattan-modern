'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getCurrentUser } from '@/lib/api/auth'
import { api, ApiError } from '@/lib/api/client'
import { FEE_STATUS, type FeeInvoice } from '@/lib/api/fees'

type Envelope<T> = { success: boolean; data?: T; error?: string }

function money(n: number) {
  return `Rs ${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}

export default function ChallanPrintPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [inv, setInv] = useState<FeeInvoice | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!getCurrentUser()) {
      router.replace('/login')
      return
    }
    ;(async () => {
      try {
        const res = await api.get<Envelope<FeeInvoice>>(`/api/fees/challans/${id}`)
        if (!res.success || !res.data) throw new Error(res.error || 'Not found')
        setInv(res.data)
      } catch (e) {
        setError((e as ApiError).message || (e as Error).message)
      }
    })()
  }, [id, router])

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-sm text-rose-700">{error}</div>
    )
  }
  if (!inv) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-sm text-gray-500">Loading challan…</div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex justify-end gap-2 print:hidden">
        <button
          type="button"
          className="rounded-lg border px-3 py-1.5 text-sm"
          onClick={() => router.back()}
        >
          Back
        </button>
        <button
          type="button"
          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-semibold text-white"
          onClick={async () => {
            window.print()
            try {
              await api.post(`/api/fees/challans/${id}/mark-printed`)
              setInv((prev) =>
                prev ? { ...prev, printedAt: new Date().toISOString() } : prev
              )
            } catch {
              // Print still succeeds even if mark-printed fails (e.g. parent role).
            }
          }}
        >
          Print
        </button>
      </div>
      <div className="rounded-2xl border border-gray-300 bg-white p-6 shadow-sm print:border-0 print:shadow-none">
        <div className="text-center">
          <h1 className="text-xl font-bold">Pak Wattan School & College</h1>
          <p className="text-sm text-gray-600">Fee Challan</p>
        </div>
        <div className="mt-6 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <div className="text-gray-500">Invoice</div>
            <div className="font-mono font-semibold">{inv.invoiceNumber}</div>
          </div>
          <div>
            <div className="text-gray-500">Status</div>
            <div className="font-semibold">{FEE_STATUS[inv.status]}</div>
          </div>
          <div>
            <div className="text-gray-500">Student</div>
            <div className="font-semibold">{inv.studentNameSnapshot}</div>
            <div className="text-gray-600">{inv.fatherNameSnapshot}</div>
          </div>
          <div>
            <div className="text-gray-500">Class</div>
            <div>
              {inv.campusNameSnapshot} · {inv.gradeNameSnapshot} {inv.sectionNameSnapshot}
            </div>
            <div className="text-gray-600">{inv.periodNameSnapshot}</div>
          </div>
          <div>
            <div className="text-gray-500">Due date</div>
            <div>{new Date(inv.dueDate).toLocaleDateString()}</div>
          </div>
        </div>
        <table className="mt-6 w-full text-sm">
          <thead className="border-b text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="py-2">Description</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {inv.lines.map((l) => (
              <tr key={l.id}>
                <td className="py-2">{l.description}</td>
                <td className="py-2 text-right">{money(l.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t font-semibold">
              <td className="py-2">Total</td>
              <td className="py-2 text-right">{money(inv.totalAmount)}</td>
            </tr>
            <tr>
              <td className="py-1">Paid</td>
              <td className="py-1 text-right">{money(inv.paidAmount)}</td>
            </tr>
            <tr className="font-semibold">
              <td className="py-1">Balance</td>
              <td className="py-1 text-right">{money(inv.balanceAmount)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
