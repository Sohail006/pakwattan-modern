'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Download, Loader2 } from 'lucide-react'
import { canPerform, getCurrentUser } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'
import DashboardHero from '@/components/dashboard/DashboardHero'
import {
  getAttendanceRegister,
  type AttendanceRegisterDay,
  type AttendanceRegisterReport,
  type AttendanceRegisterRow,
} from '@/lib/api/attendanceRegister'
import { karachiToday } from '@/lib/attendance/pakistanDate'
import { toWhatsAppHref } from '@/lib/contact-utils'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function monthStart(ymd: string) {
  return `${ymd.slice(0, 8)}01`
}

function formatDayHeader(ymd: string) {
  const [year, month, day] = ymd.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
}

function formatDate(ymd?: string | null) {
  if (!ymd) return '—'
  const [year, month, day] = ymd.split('-').map(Number)
  if (!year || !month || !day) return ymd
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function formatFirstLogin(row: AttendanceRegisterRow) {
  if (row.firstLoginStatus === 'never') return 'Never'
  if (row.firstLoginStatus === 'unknown' || !row.firstLoginAt) return 'Unknown'
  const date = new Date(row.firstLoginAt.endsWith('Z') ? row.firstLoginAt : `${row.firstLoginAt}Z`)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  return date.toLocaleDateString('en-PK', {
    timeZone: 'Asia/Karachi',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function dayTitle(day: AttendanceRegisterDay) {
  if (day.mark === 'Open') return 'Not marked yet today'
  if (day.mark === '—') return 'Not assigned on this date'
  if (!day.mark) return 'Upcoming working day'
  const status = day.status || day.mark
  return day.checkInLabel ? `${status} · in ${day.checkInLabel}` : status
}

function dayClass(mark: string) {
  switch (mark) {
    case 'P':
      return 'bg-emerald-50 text-emerald-800'
    case 'L':
      return 'bg-amber-50 text-amber-900'
    case 'A':
      return 'bg-rose-50 text-rose-800'
    case 'Leave':
      return 'bg-sky-50 text-sky-800'
    case 'Pending':
      return 'bg-orange-50 text-orange-900'
    case 'Rejected':
      return 'bg-gray-100 text-gray-700'
    case 'Open':
      return 'bg-white text-gray-500'
    default:
      return 'bg-white text-gray-400'
  }
}

function csvEscape(value: unknown) {
  const text = value == null ? '' : String(value)
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

function downloadRegisterCsv(report: AttendanceRegisterReport) {
  const headers = [
    'Sr. No',
    'Name',
    'Username',
    'WhatsApp Number',
    'Registration Date',
    'First login date',
    ...report.workingDates,
    'Present',
    'Late',
    'Absent',
    'Leave',
    'Attendance %',
  ]
  const rows = report.rows.map((row) => [
    row.serial,
    row.name,
    row.username,
    row.whatsAppNumber,
    row.registrationDate,
    formatFirstLogin(row),
    ...report.workingDates.map((date) => {
      const day = row.days.find((item) => item.date === date)
      if (!day) return ''
      return day.checkInLabel && (day.mark === 'P' || day.mark === 'L')
        ? `${day.mark} ${day.checkInLabel}`
        : day.mark
    }),
    row.present,
    row.late,
    row.absent,
    row.leave,
    row.attendancePercent ?? '',
  ])
  const lines = [headers, ...rows].map((line) => line.map(csvEscape).join(','))
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `staff-attendance-register-${report.from}_to_${report.to}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export default function AttendanceRegisterPage() {
  const router = useRouter()
  const today = karachiToday()
  const [ready, setReady] = useState(false)
  const [denied, setDenied] = useState(false)
  const [from, setFrom] = useState(() => monthStart(today))
  const [to, setTo] = useState(today)
  const [campusId, setCampusId] = useState('')
  const [report, setReport] = useState<AttendanceRegisterReport | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!getCurrentUser()) {
      router.replace('/login')
      return
    }
    if (!canPerform(PERMISSIONS.REPORTS_ATTENDANCE_REGISTER)) {
      setDenied(true)
    }
    setReady(true)
  }, [router])

  const load = async (nextFrom = from, nextTo = to, nextCampus = campusId) => {
    try {
      setLoading(true)
      setError('')
      const data = await getAttendanceRegister({
        from: nextFrom,
        to: nextTo,
        campusId: nextCampus || undefined,
      })
      setReport(data)
    } catch (err) {
      setReport(null)
      setError(err instanceof Error ? err.message : 'Could not load the attendance register.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!ready || denied) return
    void load()
    // Initial load only. Filter changes run from the form button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, denied])

  const skipNote = useMemo(() => {
    if (!report) return ''
    const offs = report.weeklyOffDays.map((day) => WEEKDAYS[day] || String(day))
    const holidays = report.skippedHolidays.map((item) => `${formatDate(item.date)} ${item.title}`)
    const parts = []
    if (offs.length) parts.push(`weekly offs: ${offs.join(', ')}`)
    if (holidays.length) parts.push(`holidays: ${holidays.join('; ')}`)
    return parts.length ? `Skipped ${parts.join('. ')}.` : 'No weekly offs or holidays fell in this range.'
  }, [report])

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
        title="Staff attendance register"
        subtitle="Campus and date-range register with one column for each working day. Weekly offs and holidays are left out."
      >
        <button
          type="button"
          disabled={!report?.rows.length}
          onClick={() => report && downloadRegisterCsv(report)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-700 px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </DashboardHero>

      <form
        className="grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_1fr_1fr_auto]"
        onSubmit={(event) => {
          event.preventDefault()
          void load()
        }}
      >
        <label className="text-xs font-semibold text-gray-600">
          Campus
          <select
            value={campusId}
            onChange={(event) => setCampusId(event.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-gray-300 px-3 text-sm"
          >
            <option value="">All campuses</option>
            {(report?.campuses || []).map((campus) => (
              <option key={campus.id} value={campus.id}>
                {campus.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-gray-600">
          From
          <input
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-gray-300 px-3 text-sm"
          />
        </label>
        <label className="text-xs font-semibold text-gray-600">
          To
          <input
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-gray-300 px-3 text-sm"
          />
        </label>
        <button
          type="submit"
          className="min-h-[44px] self-end rounded-xl bg-primary-700 px-4 text-sm font-semibold text-white"
        >
          Run report
        </button>
      </form>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      ) : null}

      {report ? (
        <p className="text-sm text-gray-600">
          {report.campusName} · {formatDate(report.from)} to {formatDate(report.to)} · {report.staffCount} staff ·{' '}
          {report.workingDates.length} working {report.workingDates.length === 1 ? 'day' : 'days'}. {skipNote}
        </p>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex min-h-[180px] items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-primary-600" />
          </div>
        ) : !report || report.rows.length === 0 ? (
          <div className="flex min-h-[180px] items-center justify-center p-6 text-center text-sm text-gray-600">
            No staff attendance assignments match this campus and date range.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="sticky left-0 z-20 bg-gray-50 px-3 py-3 font-semibold">Sr. No</th>
                  <th className="sticky left-14 z-20 bg-gray-50 px-3 py-3 font-semibold">Name</th>
                  <th className="sticky left-44 z-20 bg-gray-50 px-3 py-3 font-semibold">Username</th>
                  <th className="px-3 py-3 font-semibold">WhatsApp Number</th>
                  <th className="px-3 py-3 font-semibold">Registration Date</th>
                  <th className="px-3 py-3 font-semibold">First login date</th>
                  {report.workingDates.map((date) => (
                    <th key={date} className="px-2 py-3 text-center font-semibold" title={date}>
                      {formatDayHeader(date)}
                    </th>
                  ))}
                  <th className="px-3 py-3 font-semibold">P</th>
                  <th className="px-3 py-3 font-semibold">L</th>
                  <th className="px-3 py-3 font-semibold">A</th>
                  <th className="px-3 py-3 font-semibold">Leave</th>
                  <th className="px-3 py-3 font-semibold">%</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row) => {
                  const whatsAppHref = toWhatsAppHref(
                    row.whatsAppNumber,
                    `Assalam o Alaikum, this is Pak Wattan regarding your attendance from ${report.from} to ${report.to}.`
                  )
                  return (
                    <tr key={row.userId} className="border-t border-gray-100 align-top">
                      <td className="sticky left-0 z-10 bg-white px-3 py-3 font-semibold text-gray-500">{row.serial}</td>
                      <td className="sticky left-14 z-10 bg-white px-3 py-3">
                        <p className="font-semibold text-gray-900">{row.name}</p>
                        <p className="text-xs text-gray-500">{row.campusName || 'Campus n/a'}</p>
                      </td>
                      <td className="sticky left-44 z-10 bg-white px-3 py-3 text-gray-700">{row.username || '—'}</td>
                      <td className="px-3 py-3">
                        {whatsAppHref ? (
                          <a
                            href={whatsAppHref}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-emerald-700 underline"
                          >
                            {row.whatsAppNumber}
                          </a>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-gray-700">{formatDate(row.registrationDate)}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-gray-700">{formatFirstLogin(row)}</td>
                      {report.workingDates.map((date) => {
                        const day = row.days.find((item) => item.date === date)
                        const mark = day?.mark || ''
                        return (
                          <td key={date} className="px-1 py-2 text-center">
                            <span
                              title={day ? dayTitle(day) : date}
                              className={`inline-flex min-h-[32px] min-w-[42px] flex-col items-center justify-center rounded-md px-1 text-xs font-semibold ${dayClass(mark)}`}
                            >
                              <span>{mark || '·'}</span>
                              {day?.checkInLabel && (mark === 'P' || mark === 'L') ? (
                                <span className="text-[10px] font-medium">{day.checkInLabel}</span>
                              ) : null}
                            </span>
                          </td>
                        )
                      })}
                      <td className="px-3 py-3">{row.present}</td>
                      <td className="px-3 py-3">{row.late}</td>
                      <td className="px-3 py-3">{row.absent}</td>
                      <td className="px-3 py-3">{row.leave}</td>
                      <td className="px-3 py-3 font-semibold">
                        {typeof row.attendancePercent === 'number' ? `${row.attendancePercent}%` : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
