'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Download, Loader2, Search, UserX } from 'lucide-react'
import { canPerform, getCurrentUser } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'
import DashboardHero from '@/components/dashboard/DashboardHero'
import {
  downloadNoAttendanceReport,
  getNoAttendanceReport,
  type NoAttendanceReportResponse,
} from '@/lib/api/noAttendanceReport'

function formatWhen(value?: string | null) {
  if (!value) return 'Never'
  const date = new Date(value.endsWith('Z') ? value : `${value}Z`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('en-PK', {
    timeZone: 'Asia/Karachi',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function NoAttendanceReportPage() {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [denied, setDenied] = useState(false)
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [status, setStatus] = useState('')
  const [login, setLogin] = useState<'all' | 'never' | 'logged'>('all')
  const [page, setPage] = useState(1)
  const [report, setReport] = useState<NoAttendanceReportResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!getCurrentUser()) {
      router.replace('/login')
      return
    }
    if (!canPerform(PERMISSIONS.REPORTS_NO_ATTENDANCE)) {
      setDenied(true)
    }
    setReady(true)
  }, [router])

  useEffect(() => {
    if (!ready || denied) return
    let cancelled = false
    ;(async () => {
      try {
        setLoading(true)
        setError('')
        const data = await getNoAttendanceReport({
          search: appliedSearch,
          verificationStatus: status,
          login,
          page,
          pageSize: 25,
        })
        if (!cancelled) setReport(data)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the report.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [ready, denied, appliedSearch, status, login, page])

  const totalPages = report ? Math.max(1, Math.ceil(report.total / report.pageSize)) : 1

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    )
  }

  if (denied) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-6 text-center text-gray-700">
        You do not have permission to view this report.
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <DashboardHero
        title="No attendance yet"
        subtitle="Staff who registered themselves and have not marked a single attendance. Includes when they registered and how many times they logged in successfully."
      >
        <button
          type="button"
          onClick={async () => {
            try {
              setExporting(true)
              setError('')
              await downloadNoAttendanceReport({
                search: appliedSearch,
                verificationStatus: status,
                login,
              })
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Could not export the report.')
            } finally {
              setExporting(false)
            }
          }}
          disabled={exporting}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-700 px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Export CSV
        </button>
      </DashboardHero>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['In this report', report?.total ?? 0],
          ['Never logged in', report?.neverLoggedIn ?? 0],
          ['Logged in, no attendance', report?.loggedIn ?? 0],
          ['Still pending verification', report?.pendingVerification ?? 0],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-600">{label}</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <form
          className="grid gap-3 md:grid-cols-[1fr_180px_180px_auto]"
          onSubmit={(event) => {
            event.preventDefault()
            setPage(1)
            setAppliedSearch(search.trim())
          }}
        >
          <label className="relative block">
            <span className="sr-only">Search</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, username, mobile, or WhatsApp"
              className="min-h-[44px] w-full rounded-xl border border-gray-300 pl-9 pr-3 text-sm"
            />
          </label>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
            className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-sm"
            aria-label="Verification status"
          >
            <option value="">All verification</option>
            <option value="Pending">Pending</option>
            <option value="Verified">Verified</option>
            <option value="Rejected">Rejected</option>
          </select>
          <select
            value={login}
            onChange={(event) => {
              setLogin(event.target.value as 'all' | 'never' | 'logged')
              setPage(1)
            }}
            className="min-h-[44px] rounded-xl border border-gray-300 px-3 text-sm"
            aria-label="Login status"
          >
            <option value="all">Any login</option>
            <option value="never">Never logged in</option>
            <option value="logged">Has logged in</option>
          </select>
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-primary-700 px-4 text-sm font-semibold text-white"
          >
            Search
          </button>
        </form>
      </section>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex min-h-[180px] items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-primary-600" />
          </div>
        ) : !report || report.items.length === 0 ? (
          <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 p-6 text-center text-sm text-gray-600">
            <UserX className="h-8 w-8 text-primary-700" />
            No self-registered staff are waiting without attendance.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Sr. No</th>
                  <th className="px-4 py-3 font-semibold">Staff</th>
                  <th className="px-4 py-3 font-semibold">Contact</th>
                  <th className="px-4 py-3 font-semibold">Registered</th>
                  <th className="px-4 py-3 font-semibold">Logins</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Attendance place</th>
                </tr>
              </thead>
              <tbody>
                {report.items.map((row, index) => (
                  <tr key={row.registrationId} className="border-t border-gray-100 align-top">
                    <td className="px-4 py-3 font-semibold text-gray-500">
                      {(report.page - 1) * report.pageSize + index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900">{row.name}</p>
                      <p className="text-gray-600">S/O {row.fatherName}</p>
                      <p className="text-gray-500">@{row.username}</p>
                      <p className="text-gray-500">
                        {row.staffCategory}
                        {row.roleType ? ` · ${row.roleType}` : row.assignedRole ? ` · ${row.assignedRole}` : ''}
                        {row.wing ? ` · ${row.wing}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      <p>{row.mobileNumber}</p>
                      <p>WhatsApp {row.whatsAppNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      <p>{formatWhen(row.registeredAt)}</p>
                      <p className="text-gray-500">
                        {row.daysSinceRegistration === 0 ? 'Today' : `${row.daysSinceRegistration} day${row.daysSinceRegistration === 1 ? '' : 's'} ago`}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      <p className="font-semibold text-gray-900">{row.successfulLoginCount}</p>
                      <p className="text-gray-500">Last: {formatWhen(row.lastLoginAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{row.verificationStatus}</p>
                      <p className={row.accountActive ? 'text-emerald-700' : 'text-amber-700'}>
                        {row.accountActive ? 'Account active' : 'Account inactive'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {row.attendanceAssigned ? (
                        <>
                          <p>{row.campusName || 'Campus assigned'}</p>
                          <p className="text-gray-500">{row.groupName}</p>
                        </>
                      ) : (
                        <p className="text-amber-700">Not assigned yet</p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {report && report.total > report.pageSize ? (
          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 text-sm">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="min-h-[40px] rounded-lg border border-gray-300 px-3 disabled:opacity-50"
            >
              Previous
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="min-h-[40px] rounded-lg border border-gray-300 px-3 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    </div>
  )
}
