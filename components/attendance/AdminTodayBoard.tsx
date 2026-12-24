'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  Clock,
  Filter,
  Loader2,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  Settings2,
  Smartphone,
  Trash2,
  Users,
  UserCheck,
  UserX,
  Umbrella,
  X,
  XCircle,
  BarChart3,
  AlertTriangle,
} from 'lucide-react'
import {
  deleteAttendanceRecord,
  getAttendanceBoard,
  postAttendanceAdminAction,
} from '@/lib/api/attendance'
import { formatTime, statusClass, statusLabel } from './statusStyles'
import { canPerform } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'
import { karachiToday } from '@/lib/attendance/pakistanDate'
import { toWhatsAppHref } from '@/lib/contact-utils'
import type { StaffAssignment } from '@/lib/attendance/types'

type AdminTodayBoardProps = {
  /** When true, hide page chrome (used inside AttendanceHub tabs). */
  embedded?: boolean
}

type BoardRow = Awaited<ReturnType<typeof getAttendanceBoard>>['rows'][number]
type BoardSummary = NonNullable<Awaited<ReturnType<typeof getAttendanceBoard>>['summary']>

function rowCampusId(row: BoardRow) {
  return String(row.campus?.id ?? row.assignment.campusId ?? '')
}

function usedOtherDevice(row: BoardRow) {
  return Boolean(
    row.record?.otherDeviceUsed ||
      row.record?.checkInOtherDevice ||
      row.record?.checkOutOtherDevice
  )
}

function matchesQuickSearch(row: BoardRow, query: string) {
  if (!query) return true
  const haystack = [
    row.assignment.userName,
    row.assignment.loginUsername,
    row.assignment.whatsAppNumber,
    row.assignment.userEmail,
    row.campus?.name,
    row.group?.name,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  return haystack.includes(query)
}

function summarizeRows(rows: BoardRow[], source: BoardSummary): BoardSummary {
  const isWorkingDay = source.isWorkingDay !== false
  return {
    ...source,
    total: rows.length,
    present: rows.filter((row) => row.status === 'Present').length,
    late: rows.filter((row) => row.status === 'Late').length,
    absent: isWorkingDay ? rows.filter((row) => row.status === 'Absent').length : 0,
    off: isWorkingDay ? 0 : rows.filter((row) => row.status === 'Off').length,
    onLeave: rows.filter((row) => row.status === 'OnLeave').length,
    pending: rows.filter((row) => row.status === 'PendingVerification').length,
  }
}

function StaffIdentityLines({ assignment }: { assignment: StaffAssignment }) {
  const username = assignment.loginUsername?.trim()
  const wa = assignment.whatsAppNumber?.trim()
  const waHref = toWhatsAppHref(wa)
  return (
    <>
      {username ? (
        <p className="text-xs font-medium text-primary-700">@{username}</p>
      ) : null}
      {wa ? (
        waHref ? (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-emerald-700 hover:underline"
            title={`WhatsApp ${assignment.userName}`}
          >
            WA: {wa}
          </a>
        ) : (
          <p className="text-xs text-gray-500">WA: {wa}</p>
        )
      ) : null}
    </>
  )
}

/** `all` = no status filter; otherwise match `row.status`. */
type StatusFilter = 'all' | 'Present' | 'Late' | 'Absent' | 'Off' | 'OnLeave' | 'PendingVerification'

type SummaryCard = {
  key: StatusFilter
  label: string
  value: number
  hint: string
  icon: typeof Users
  tone: string
  toneActive: string
  ring: string
}

export default function AdminTodayBoard({ embedded = false }: AdminTodayBoardProps) {
  const [date, setDate] = useState(() => karachiToday())
  const [loading, setLoading] = useState(true)
  const [actingId, setActingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [board, setBoard] = useState<Awaited<ReturnType<typeof getAttendanceBoard>> | null>(
    null
  )
  const [note, setNote] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [campusId, setCampusId] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [otherDeviceOnly, setOtherDeviceOnly] = useState(false)
  const canApprove = canPerform(PERMISSIONS.ATTENDANCE_APPROVE)
  const canLeave = canPerform(PERMISSIONS.ATTENDANCE_LEAVE)
  const canAbsent = canPerform(PERMISSIONS.ATTENDANCE_ABSENT)
  const canReject = canPerform(PERMISSIONS.ATTENDANCE_REJECT)
  const canDelete = canPerform(PERMISSIONS.ATTENDANCE_DELETE)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setBoard(await getAttendanceBoard(date))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load board.')
    } finally {
      setLoading(false)
    }
  }, [date])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Changing date resets to the full roster so filters don't feel "stuck"
  useEffect(() => {
    setStatusFilter('all')
  }, [date])

  const act = async (
    action: 'Approve' | 'MarkAbsent' | 'ApproveLeave' | 'Reject',
    row: NonNullable<typeof board>['rows'][number]
  ) => {
    const key = row.record?.id || row.assignment.id
    setActingId(key)
    setError(null)
    try {
      await postAttendanceAdminAction({
        recordId: row.record?.id,
        assignmentId: row.assignment.id,
        date,
        action,
        note: note.trim() || undefined,
      })
      setNote('')
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed.')
    } finally {
      setActingId(null)
    }
  }

  const removeRecord = async (row: NonNullable<typeof board>['rows'][number]) => {
    if (!row.record?.id) return
    if (
      !window.confirm(
        `Delete attendance record for ${row.assignment.userName} on ${date}? This cannot be undone.`
      )
    ) {
      return
    }
    const key = row.record.id
    setActingId(key)
    setError(null)
    try {
      await deleteAttendanceRecord(row.record.id)
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed.')
    } finally {
      setActingId(null)
    }
  }

  const campusOptions = useMemo(() => {
    const seen = new Map<string, string>()
    for (const row of board?.rows ?? []) {
      const id = rowCampusId(row)
      const name = row.campus?.name?.trim()
      if (id && name && !seen.has(id)) seen.set(id, name)
    }
    return Array.from(seen.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [board?.rows])

  const scopedRows = useMemo(() => {
    const rows = board?.rows ?? []
    const query = searchQuery.trim().toLowerCase()
    return rows.filter((row) => {
      if (campusId && rowCampusId(row) !== campusId) return false
      if (otherDeviceOnly && !usedOtherDevice(row)) return false
      if (!matchesQuickSearch(row, query)) return false
      return true
    })
  }, [board?.rows, campusId, otherDeviceOnly, searchQuery])

  const summary = useMemo(() => {
    if (!board?.summary) return null
    return summarizeRows(scopedRows, board.summary)
  }, [board?.summary, scopedRows])

  const rosterTotal = board?.summary.total ?? 0
  const hasRosterFilters = Boolean(campusId || searchQuery.trim() || otherDeviceOnly)
  const hasAnyFilter = hasRosterFilters || statusFilter !== 'all'
  const selectedCampusName = campusOptions.find((campus) => campus.id === campusId)?.name

  const summaryCards = useMemo((): SummaryCard[] => {
    if (!summary) return []
    const absentOrOff: SummaryCard =
      summary.isWorkingDay === false
        ? {
            key: 'Off',
            label: 'Off',
            value: summary.off ?? 0,
            hint: 'Non-working day',
            icon: Moon,
            tone: 'bg-slate-50 text-slate-700 border-slate-200/80',
            toneActive: 'bg-slate-200 text-slate-900 border-slate-400',
            ring: 'ring-slate-400/50',
          }
        : {
            key: 'Absent',
            label: 'Absent',
            value: summary.absent,
            hint: 'No check-in yet',
            icon: UserX,
            tone: 'bg-rose-50 text-rose-800 border-rose-200/80',
            toneActive: 'bg-rose-100 text-rose-950 border-rose-400',
            ring: 'ring-rose-400/45',
          }

    return [
      {
        key: 'all',
        label: 'Staff',
        value: summary.total,
        hint: 'Full roster',
        icon: Users,
        tone: 'bg-slate-50 text-slate-800 border-slate-200/80',
        toneActive: 'bg-slate-200 text-slate-950 border-slate-400',
        ring: 'ring-slate-400/50',
      },
      {
        key: 'Present',
        label: 'Present',
        value: summary.present,
        hint: 'On time',
        icon: UserCheck,
        tone: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
        toneActive: 'bg-emerald-100 text-emerald-950 border-emerald-400',
        ring: 'ring-emerald-400/45',
      },
      {
        key: 'Late',
        label: 'Late',
        value: summary.late,
        hint: 'After grace',
        icon: Clock,
        tone: 'bg-amber-50 text-amber-900 border-amber-200/80',
        toneActive: 'bg-amber-100 text-amber-950 border-amber-400',
        ring: 'ring-amber-400/45',
      },
      absentOrOff,
      {
        key: 'OnLeave',
        label: 'Leave',
        value: summary.onLeave,
        hint: 'Approved leave',
        icon: Umbrella,
        tone: 'bg-sky-50 text-sky-800 border-sky-200/80',
        toneActive: 'bg-sky-100 text-sky-950 border-sky-400',
        ring: 'ring-sky-400/45',
      },
      {
        key: 'PendingVerification',
        label: 'Pending',
        value: summary.pending,
        hint: 'Needs review',
        icon: AlertTriangle,
        tone: 'bg-orange-50 text-orange-900 border-orange-200/80',
        toneActive: 'bg-orange-100 text-orange-950 border-orange-400',
        ring: 'ring-orange-400/45',
      },
    ]
  }, [summary])

  const filteredRows = useMemo(() => {
    if (statusFilter === 'all') return scopedRows
    return scopedRows.filter((row) => row.status === statusFilter)
  }, [scopedRows, statusFilter])

  const clearRosterFilters = () => {
    setCampusId('')
    setSearchQuery('')
    setOtherDeviceOnly(false)
    setStatusFilter('all')
  }

  const activeCard = summaryCards.find((c) => c.key === statusFilter) ?? summaryCards[0]

  const selectFilter = (key: StatusFilter) => {
    // Second click on the same status clears back to full roster
    if (key !== 'all' && statusFilter === key) {
      setStatusFilter('all')
      return
    }
    setStatusFilter(key)
  }

  return (
    <div className="space-y-5">
      {!embedded && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-josefin text-2xl font-bold text-gray-900 sm:text-3xl">
              Staff Attendance
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Live campus board — verify GPS / other-device check-ins, mark leave, or mark absent.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/attendance?tab=settings"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm"
            >
              <Settings2 className="h-4 w-4" />
              Settings
            </Link>
            <Link
              href="/dashboard/attendance?tab=reports"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm"
            >
              <BarChart3 className="h-4 w-4" />
              Reports
            </Link>
            <button
              type="button"
              onClick={refresh}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-700 px-3 py-2 text-sm font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>
      )}

      {embedded && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={refresh}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-700 px-3 py-2 text-sm font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh board
          </button>
        </div>
      )}

      <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-semibold text-gray-700">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-semibold text-gray-700">
            Campus
            <select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
            >
              <option value="">All campuses</option>
              {campusOptions.map((campus) => (
                <option key={campus.id} value={campus.id}>
                  {campus.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-gray-700 sm:col-span-2">
            Quick search
            <span className="relative mt-1 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name, username, WhatsApp, campus, or group"
                className="block w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3"
              />
            </span>
          </label>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm font-semibold text-gray-700">
            Admin note (optional)
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Reason for approve / leave / absent"
              className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
            />
          </label>
          <button
            type="button"
            onClick={() => setOtherDeviceOnly((current) => !current)}
            aria-pressed={otherDeviceOnly}
            className={[
              'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition',
              otherDeviceOnly
                ? 'border-violet-300 bg-violet-50 text-violet-900 shadow-sm'
                : 'border-gray-200 bg-white text-gray-800 hover:bg-gray-50',
            ].join(' ')}
          >
            <Smartphone className="h-4 w-4" />
            Other device
          </button>
        </div>
      </div>

      {summary && (
        <div className="space-y-3">
          {summary.isWorkingDay === false && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              Non-working day
              {summary.offReason ? ` — ${summary.offReason}` : ''}. Staff without a record show as Off.
            </div>
          )}

          <div
            className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-6"
            role="toolbar"
            aria-label="Filter attendance board by status"
          >
            {summaryCards.map((card) => {
              const selected = statusFilter === card.key
              const Icon = card.icon
              const needsAttention =
                card.key === 'PendingVerification' && card.value > 0 && !selected
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => selectFilter(card.key)}
                  aria-pressed={selected}
                  aria-label={`Filter by ${card.label}, ${card.value} staff`}
                  title={
                    selected && card.key !== 'all'
                      ? `Showing ${card.label} — click again to show all`
                      : `Show ${card.label.toLowerCase()} staff`
                  }
                  className={[
                    'group relative overflow-hidden rounded-2xl border px-3.5 py-3 text-left transition-all duration-200',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2',
                    'hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.98]',
                    selected
                      ? `${card.toneActive} shadow-md ring-2 ${card.ring}`
                      : `${card.tone} shadow-sm hover:border-black/10`,
                  ].join(' ')}
                >
                  {needsAttention && (
                    <span
                      className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-orange-500 shadow-[0_0_0_3px_rgba(249,115,22,0.25)]"
                      aria-hidden
                    />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                      {card.label}
                    </p>
                    <span
                      className={[
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-colors',
                        selected ? 'bg-black/10' : 'bg-white/70 group-hover:bg-white',
                      ].join(' ')}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                    </span>
                  </div>
                  <p className="mt-1.5 text-2xl font-bold tabular-nums tracking-tight">
                    {card.value}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium opacity-60">{card.hint}</p>
                  {selected && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-current opacity-40" />
                  )}
                </button>
              )
            })}
          </div>

          <div
            className={[
              'flex flex-col gap-2 rounded-xl border px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between',
              !hasAnyFilter
                ? 'border-slate-200/80 bg-slate-50/80 text-slate-600'
                : 'border-primary-200/70 bg-gradient-to-r from-primary-50/90 to-white text-primary-950',
            ].join(' ')}
          >
            <div className="flex items-center gap-2 text-sm">
              <Filter className="h-4 w-4 shrink-0 opacity-70" aria-hidden />
              {!hasAnyFilter ? (
                <p>
                  Showing <span className="font-semibold text-slate-800">all staff</span>
                  <span className="opacity-70"> · tap a status card to focus the list</span>
                </p>
              ) : (
                <p>
                  Showing{' '}
                  <span className="font-semibold">
                    {statusFilter === 'all'
                      ? 'matching staff'
                      : activeCard?.label ?? statusLabel(statusFilter)}
                  </span>
                  <span className="tabular-nums opacity-80">
                    {' '}
                    · {filteredRows.length} of {rosterTotal}
                  </span>
                  {selectedCampusName ? (
                    <span className="opacity-80"> · {selectedCampusName}</span>
                  ) : null}
                  {searchQuery.trim() ? (
                    <span className="opacity-80"> · “{searchQuery.trim()}”</span>
                  ) : null}
                  {otherDeviceOnly ? (
                    <span className="opacity-80"> · other device</span>
                  ) : null}
                </p>
              )}
            </div>
            {hasAnyFilter && (
              <button
                type="button"
                onClick={clearRosterFilters}
                className="inline-flex min-h-[36px] items-center justify-center gap-1.5 self-start rounded-lg border border-primary-200 bg-white px-3 text-xs font-semibold text-primary-800 shadow-sm transition hover:bg-primary-50 sm:self-auto"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
                Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {!loading && board && rosterTotal === 0 && (
        <div className="rounded-2xl border border-dashed border-emerald-300 bg-gradient-to-br from-emerald-50 to-white p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-gray-900">Set up attendance in 3 steps</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-gray-700">
            <li>Add each campus with GPS coordinates and a radius (e.g. 100–150m).</li>
            <li>Confirm staff groups and grace time (Teaching / Clerical / Managerial).</li>
            <li>Assign teachers and staff to a campus — only then will My Attendance appear for them.</li>
          </ol>
          <Link
            href="/dashboard/attendance?tab=settings"
            className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-primary-700 px-5 text-sm font-bold text-white"
          >
            Open attendance settings
          </Link>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border bg-white p-10 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary-700" />
        </div>
      ) : filteredRows.length === 0 && rosterTotal > 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-gradient-to-br from-slate-50 to-white px-6 py-12 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <Filter className="h-5 w-5" aria-hidden />
          </div>
          <h3 className="mt-4 text-base font-semibold text-gray-900">
            No matching staff
          </h3>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-gray-600">
            Nobody matches these filters for {date}. Change campus, search, other device, or status.
          </p>
          <button
            type="button"
            onClick={clearRosterFilters}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-700 px-4 text-sm font-semibold text-white"
          >
            <Users className="h-4 w-4" aria-hidden />
            Show all staff
          </button>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:block">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                <tr>
                  <th className="px-4 py-3">Staff</th>
                  <th className="px-4 py-3">Campus / Group</th>
                  <th className="px-4 py-3">In / Out</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRows.map((row) => (
                  <BoardDesktopRow
                    key={row.assignment.id}
                    row={row}
                    busy={actingId === (row.record?.id || row.assignment.id)}
                    onApprove={() => act('Approve', row)}
                    onLeave={() => act('ApproveLeave', row)}
                    onAbsent={() => act('MarkAbsent', row)}
                    onReject={() => act('Reject', row)}
                    onDelete={() => removeRecord(row)}
                    canApprove={canApprove}
                    canLeave={canLeave}
                    canAbsent={canAbsent}
                    canReject={canReject}
                    canDelete={canDelete}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 lg:hidden">
            {filteredRows.map((row) => (
              <BoardMobileCard
                key={row.assignment.id}
                row={row}
                busy={actingId === (row.record?.id || row.assignment.id)}
                onApprove={() => act('Approve', row)}
                onLeave={() => act('ApproveLeave', row)}
                onAbsent={() => act('MarkAbsent', row)}
                onReject={() => act('Reject', row)}
                onDelete={() => removeRecord(row)}
                canApprove={canApprove}
                canLeave={canLeave}
                canAbsent={canAbsent}
                canReject={canReject}
                canDelete={canDelete}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

type RowActions = {
  row: BoardRow
  busy: boolean
  onApprove: () => void
  onLeave: () => void
  onAbsent: () => void
  onReject: () => void
  onDelete: () => void
  canApprove: boolean
  canLeave: boolean
  canAbsent: boolean
  canReject: boolean
  canDelete: boolean
}

function BoardDesktopRow({
  row,
  busy,
  onApprove,
  onLeave,
  onAbsent,
  onReject,
  onDelete,
  canApprove,
  canLeave,
  canAbsent,
  canReject,
  canDelete,
}: RowActions) {
  return (
    <tr className="align-top transition-colors hover:bg-slate-50/70">
      <td className="px-4 py-3">
        <p className="font-semibold text-gray-900">{row.assignment.userName}</p>
        <StaffIdentityLines assignment={row.assignment} />
      </td>
      <td className="px-4 py-3 text-gray-700">
        <p>{row.campus?.name}</p>
        <p className="text-xs text-gray-500">{row.group?.name}</p>
        {typeof row.record?.checkInDistanceM === 'number' && (
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-orange-700">
            <MapPin className="h-3 w-3" />
            {row.record.checkInDistanceM}m from fence
          </p>
        )}
      </td>
      <td className="px-4 py-3 text-gray-700">
        <p>
          In {formatTime(row.record?.checkInAt)}
          {row.record?.checkInOtherDevice ? (
            <span className="ml-1 text-xs font-semibold text-violet-700">· other device</span>
          ) : null}
        </p>
        <p>
          Out {formatTime(row.record?.checkOutAt)}
          {row.record?.checkOutOtherDevice ? (
            <span className="ml-1 text-xs font-semibold text-violet-700">· other device</span>
          ) : null}
        </p>
        {row.record?.lateLabel && (
          <p className="mt-1 text-xs font-semibold text-amber-700">Late {row.record.lateLabel}</p>
        )}
        {row.record?.earlyLeaveLabel && (
          <p className="text-xs font-semibold text-rose-700">
            Early out {row.record.earlyLeaveLabel}
          </p>
        )}
      </td>
      <td className="px-4 py-3">
        <span
          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(row.status)}`}
        >
          {statusLabel(row.status)}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-1.5">
          {canApprove && (
          <button
            type="button"
            disabled={busy}
            onClick={onApprove}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approve
          </button>
          )}
          {canLeave && (
          <button
            type="button"
            disabled={busy}
            onClick={onLeave}
            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Umbrella className="h-3.5 w-3.5" />
            Leave
          </button>
          )}
          {canAbsent && (
          <button
            type="button"
            disabled={busy}
            onClick={onAbsent}
            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            <UserX className="h-3.5 w-3.5" />
            Absent
          </button>
          )}
          {canReject && row.status === 'PendingVerification' && (
            <button
              type="button"
              disabled={busy}
              onClick={onReject}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-semibold text-gray-700 disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              Reject
            </button>
          )}
          {canDelete && row.record?.id && (
            <button
              type="button"
              disabled={busy}
              onClick={onDelete}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

function BoardMobileCard({
  row,
  busy,
  onApprove,
  onLeave,
  onAbsent,
  onReject,
  onDelete,
  canApprove,
  canLeave,
  canAbsent,
  canReject,
  canDelete,
}: RowActions) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-gray-900">{row.assignment.userName}</p>
          <StaffIdentityLines assignment={row.assignment} />
          <p className="text-xs text-gray-500">
            {row.campus?.name} · {row.group?.name}
          </p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(row.status)}`}
        >
          {statusLabel(row.status)}
        </span>
      </div>
      <p className="mt-2 flex items-center gap-1 text-sm text-gray-600">
        <Clock className="h-3.5 w-3.5" />
        In {formatTime(row.record?.checkInAt)}
        {row.record?.checkInOtherDevice ? ' (other device)' : ''}
        {' · '}
        Out {formatTime(row.record?.checkOutAt)}
        {row.record?.checkOutOtherDevice ? ' (other device)' : ''}
      </p>
      {(row.record?.lateLabel || row.record?.earlyLeaveLabel) && (
        <p className="mt-1 text-xs font-medium text-amber-800">
          {row.record.lateLabel ? `Late ${row.record.lateLabel}` : ''}
          {row.record.lateLabel && row.record.earlyLeaveLabel ? ' · ' : ''}
          {row.record.earlyLeaveLabel ? `Early out ${row.record.earlyLeaveLabel}` : ''}
        </p>
      )}
      {typeof row.record?.checkInDistanceM === 'number' && (
        <p className="mt-1 text-xs text-orange-700">
          GPS {row.record.checkInDistanceM}m from campus fence
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {canApprove && (
        <button
          type="button"
          disabled={busy}
          onClick={onApprove}
          className="min-h-[44px] rounded-xl bg-emerald-600 text-sm font-semibold text-white disabled:opacity-50"
        >
          Approve
        </button>
        )}
        {canLeave && (
        <button
          type="button"
          disabled={busy}
          onClick={onLeave}
          className="min-h-[44px] rounded-xl bg-sky-600 text-sm font-semibold text-white disabled:opacity-50"
        >
          Leave
        </button>
        )}
        {canAbsent && (
        <button
          type="button"
          disabled={busy}
          onClick={onAbsent}
          className="min-h-[44px] rounded-xl bg-rose-600 text-sm font-semibold text-white disabled:opacity-50"
        >
          Absent
        </button>
        )}
        {canReject && row.status === 'PendingVerification' && (
          <button
            type="button"
            disabled={busy}
            onClick={onReject}
            className="min-h-[44px] rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 disabled:opacity-50"
          >
            Reject
          </button>
        )}
        {canDelete && row.record?.id && (
          <button
            type="button"
            disabled={busy}
            onClick={onDelete}
            className="col-span-2 min-h-[44px] rounded-xl border border-rose-200 bg-rose-50 text-sm font-semibold text-rose-700 disabled:opacity-50"
          >
            Delete record
          </button>
        )}
      </div>
    </div>
  )
}
