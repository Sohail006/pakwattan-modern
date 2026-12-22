'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  MapPin,
  LogIn,
  LogOut,
  Loader2,
  Navigation,
  ShieldAlert,
  CheckCircle2,
  Clock3,
} from 'lucide-react'
import {
  attendanceCheckIn,
  attendanceCheckOut,
  getMyAttendanceHistory,
  prewarmAttendanceLocation,
  requestAttendanceLocation,
} from '@/lib/api/attendance'
import type { AttendanceRecord } from '@/lib/attendance/types'
import {
  fetchMyAttendanceToday,
  peekMyAttendanceCache,
  setMyAttendanceCache,
  type MyAttendanceToday,
} from '@/lib/attendance/myAttendanceCache'
import { formatDate, formatTime, statusClass, statusLabel } from './statusStyles'

type ActingPhase = 'idle' | 'locating' | 'submitting'

function isBlockedStatus(status?: string | null) {
  return status === 'Absent' || status === 'OnLeave' || status === 'Rejected'
}

function hhmmToMinutes(hhmm?: string | null) {
  if (!hhmm) return null
  const parts = hhmm.split(':')
  if (parts.length < 2) return null
  const h = Number(parts[0])
  const m = Number(parts[1])
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null
  return h * 60 + m
}

/** Early checkout vs shift end using server Karachi minutes only. */
function isEarlyCheckout(state: MyAttendanceToday | null) {
  if (!state) return false
  const end = state.effectiveShiftEnd || state.group?.shiftEnd
  const endMins = hhmmToMinutes(end)
  if (endMins == null || typeof state.serverMinutes !== 'number') return false
  return state.serverMinutes < endMins
}

function applyRecordToState(
  prev: MyAttendanceToday,
  record: AttendanceRecord,
  extras?: Partial<MyAttendanceToday>
): MyAttendanceToday {
  const blocked = isBlockedStatus(record.status)
  const checkedIn = Boolean(record.checkInAt)
  const checkedOut = Boolean(record.checkOutAt)
  const isWorkingDay = prev.isWorkingDay !== false

  return {
    ...prev,
    ...extras,
    today: record,
    canCheckIn: isWorkingDay && !blocked && !checkedIn,
    canCheckOut: !blocked && checkedIn && !checkedOut,
  }
}

export default function CheckInPanel() {
  const cached = peekMyAttendanceCache()
  const [loading, setLoading] = useState(!cached)
  const [actingPhase, setActingPhase] = useState<ActingPhase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [history, setHistory] = useState<AttendanceRecord[]>([])
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const [state, setState] = useState<MyAttendanceToday | null>(cached)

  const softRefresh = useCallback(async (opts?: { force?: boolean; withHistory?: boolean }) => {
    try {
      const today = await fetchMyAttendanceToday({ force: opts?.force })
      setState(today)
      setMyAttendanceCache(today)
      setError(null)
      if (opts?.withHistory) {
        getMyAttendanceHistory(7)
          .then((rows) => {
            setHistory(rows)
            setHistoryLoaded(true)
          })
          .catch(() => {
            setHistory([])
            setHistoryLoaded(true)
          })
      }
    } catch {
      // Keep optimistic UI after a successful punch; do not blank the panel
    }
  }, [])

  const initialLoad = useCallback(async () => {
    const hadCache = Boolean(peekMyAttendanceCache())
    if (!hadCache) setLoading(true)
    setError(null)
    try {
      const today = await fetchMyAttendanceToday({ force: !hadCache })
      setState(today)
      setLoading(false)
      getMyAttendanceHistory(7)
        .then((rows) => {
          setHistory(rows)
          setHistoryLoaded(true)
        })
        .catch(() => {
          setHistory([])
          setHistoryLoaded(true)
        })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load attendance.')
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    initialLoad()
  }, [initialLoad])

  /** Prefer API flags; fall back to derived only when API omitted them (not on calendar off days). */
  const { canCheckIn, canCheckOut } = useMemo(() => {
    if (!state?.assigned) return { canCheckIn: false, canCheckOut: false }
    if (state.isWorkingDay === false) {
      const checkedIn = Boolean(state.today?.checkInAt)
      const checkedOut = Boolean(state.today?.checkOutAt)
      return {
        canCheckIn: false,
        canCheckOut:
          typeof state.canCheckOut === 'boolean'
            ? state.canCheckOut
            : checkedIn && !checkedOut,
      }
    }

    const today = state.today
    const blocked = isBlockedStatus(today?.status)
    const checkedIn = Boolean(today?.checkInAt)
    const checkedOut = Boolean(today?.checkOutAt)

    const derivedIn = !blocked && !checkedIn
    const derivedOut = !blocked && checkedIn && !checkedOut

    return {
      canCheckIn: typeof state.canCheckIn === 'boolean' ? state.canCheckIn : derivedIn,
      canCheckOut: typeof state.canCheckOut === 'boolean' ? state.canCheckOut : derivedOut,
    }
  }, [state])

  // Warm GPS while staff view the panel so the first tap is often instant
  useEffect(() => {
    if (!canCheckIn && !canCheckOut) return
    prewarmAttendanceLocation()
  }, [canCheckIn, canCheckOut])

  const acting = actingPhase !== 'idle'

  const runCheckIn = async () => {
    setActingPhase('locating')
    setError(null)
    setSuccess(null)
    try {
      const pos = await requestAttendanceLocation()
      setActingPhase('submitting')
      const result = await attendanceCheckIn({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      })
      const late = result.record.lateLabel
        ? ` · ${result.record.lateLabel} late`
        : ''
      const bound = result.deviceAutoBound ? ' · This device is now bound for attendance' : ''
      const other = result.otherDevice
        ? ' · Marked as other device (admin can see this)'
        : ''
      setSuccess(
        `Checked in at ${formatTime(result.record.checkInAt)} · ${statusLabel(result.record.status)}${late} · ${result.distanceM}m from campus${bound}${other}`
      )

      setState((prev) => {
        if (!prev) return prev
        const next = applyRecordToState(prev, result.record, {
          deviceBound: result.deviceBound ?? true,
          thisDeviceMatches: result.otherDevice ? false : true,
        })
        setMyAttendanceCache(next)
        return next
      })
      // Keep history in sync without another network wait
      setHistory((prev) => {
        const rest = prev.filter((h) => h.date !== result.record.date)
        return [result.record, ...rest].slice(0, 7)
      })
      setHistoryLoaded(true)

      // Background reconcile only — never blocks the punch UI
      void softRefresh({ force: true, withHistory: false })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not check in.')
    } finally {
      setActingPhase('idle')
    }
  }

  const runCheckOut = async () => {
    setError(null)
    setSuccess(null)
    try {
      // Refresh so early-leave warning uses server Karachi time, not the phone clock.
      const latest = await fetchMyAttendanceToday({ force: true })
      setState(latest)
      setMyAttendanceCache(latest)
      if (isEarlyCheckout(latest)) {
        const end = latest.effectiveShiftEnd || latest.group?.shiftEnd
        const nowLabel = formatTime(latest.serverTime || undefined)
        const endLabel = formatTime(end || undefined)
        const ok = window.confirm(
          `You are checking out before shift end.\n\n` +
            `Pakistan time now: ${nowLabel}\n` +
            `Shift ends at: ${endLabel}\n\n` +
            `Are you sure you want to check out early?`
        )
        if (!ok) return
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not confirm Pakistan time.')
      return
    }

    setActingPhase('locating')
    try {
      const pos = await requestAttendanceLocation()
      setActingPhase('submitting')
      const result = await attendanceCheckOut({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      })
      const outLabel = formatTime(result.record.checkOutAt)
      const early = result.record.earlyLeaveLabel
        ? ` · left ${result.record.earlyLeaveLabel} early`
        : ''
      const other = result.otherDevice
        ? ' · Marked as other device (admin can see this)'
        : ''
      setSuccess(
        `Checked out at ${outLabel}${early} · ${result.distanceM ?? 0}m from campus${other}. Have a good day!`
      )

      setState((prev) => {
        if (!prev) return prev
        const next = applyRecordToState(prev, result.record, {
          deviceBound: result.deviceBound ?? prev.deviceBound,
          thisDeviceMatches: result.otherDevice ? false : prev.thisDeviceMatches,
        })
        setMyAttendanceCache(next)
        return next
      })
      setHistory((prev) => {
        const rest = prev.filter((h) => h.date !== result.record.date)
        return [result.record, ...rest].slice(0, 7)
      })
      setHistoryLoaded(true)

      void softRefresh({ force: true, withHistory: false })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not check out.')
    } finally {
      setActingPhase('idle')
    }
  }

  const actionLabel =
    actingPhase === 'locating'
      ? 'Getting location…'
      : actingPhase === 'submitting'
        ? 'Saving…'
        : null

  if (loading && !state) {
    return (
      <div className="rounded-2xl border border-emerald-100 bg-white p-8 text-center shadow-sm">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-700" />
        <p className="mt-3 text-sm text-gray-600">Loading your attendance…</p>
      </div>
    )
  }

  if (!state?.assigned) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Not assigned yet</h2>
            <p className="mt-1 text-sm text-gray-600">
              An attendance admin must assign you to a campus and staff group before you can
              check in.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const today = state.today
  const start = state.effectiveShiftStart || state.group?.shiftStart
  const end = state.effectiveShiftEnd || state.group?.shiftEnd
  const shiftLabel =
    start && end ? `${formatTime(start)} – ${formatTime(end)}` : null

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl border border-emerald-200/60 bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-700 p-5 text-white shadow-lg sm:p-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 left-10 h-48 w-48 rounded-full bg-teal-400/20" />

        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100/90">
            Today · {formatDate(state.date)}
            {state.usingFridaySchedule ? ' · Friday hours' : ''}
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            {state.assignment?.userName || 'My Attendance'}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2 text-sm text-emerald-50">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
              <MapPin className="h-3.5 w-3.5" />
              {state.campus?.name}
              {state.allowCheckInFromOtherCampuses ? ' · any campus OK' : ''}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
              <Clock3 className="h-3.5 w-3.5" />
              {state.group?.name}
              {shiftLabel ? ` · ${shiftLabel}` : ''}
              {typeof state.group?.graceMinutes === 'number'
                ? ` · grace ${state.group.graceMinutes}m`
                : ''}
            </span>
            {state.serverTime ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
                <Clock3 className="h-3.5 w-3.5" />
                Pakistan time {formatTime(state.serverTime)}
              </span>
            ) : null}
            {state.deviceBound ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${
                  state.thisDeviceMatches === false
                    ? 'bg-amber-400/35 text-amber-50'
                    : 'bg-white/15'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {state.thisDeviceMatches === false
                  ? 'Other device — admin will see this'
                  : 'Device bound'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
                <ShieldAlert className="h-3.5 w-3.5" />
                Device will auto-bind on first check-in
              </span>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:max-w-md">
            <div className="rounded-xl border border-white/20 bg-white/10 px-3 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-100/80">
                Check in
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums">
                {formatTime(today?.checkInAt)}
              </p>
            </div>
            <div className="rounded-xl border border-white/20 bg-white/10 px-3 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-100/80">
                Check out
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums">
                {formatTime(today?.checkOutAt)}
              </p>
            </div>
          </div>

          {today && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(today.status)}`}
              >
                {statusLabel(today.status)}
              </span>
              {today.lateLabel && (
                <span className="rounded-full border border-amber-200/40 bg-amber-400/20 px-2.5 py-1 text-xs font-semibold text-amber-50">
                  Late {today.lateLabel}
                </span>
              )}
              {today.earlyLeaveLabel && (
                <span className="rounded-full border border-rose-200/40 bg-rose-400/20 px-2.5 py-1 text-xs font-semibold text-rose-50">
                  Early out {today.earlyLeaveLabel}
                </span>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {canCheckIn && (
              <button
                type="button"
                disabled={acting}
                onClick={runCheckIn}
                className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-white px-5 text-base font-bold text-emerald-900 shadow-md transition hover:bg-emerald-50 disabled:opacity-60"
              >
                {acting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <LogIn className="h-5 w-5" />
                )}
                {actionLabel ?? 'Check in'}
              </button>
            )}
            {canCheckOut && (
              <button
                type="button"
                disabled={acting}
                onClick={runCheckOut}
                className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl border-2 border-white bg-amber-400 px-5 text-base font-bold text-emerald-950 shadow-md transition hover:bg-amber-300 disabled:opacity-60"
              >
                {acting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <LogOut className="h-5 w-5" />
                )}
                {actionLabel ?? 'Check out'}
              </button>
            )}
            {!canCheckIn && !canCheckOut && (
              <div className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-white/15 px-5 text-center text-sm font-semibold">
                {state.isWorkingDay === false ? (
                  <>
                    <ShieldAlert className="h-5 w-5 shrink-0" />
                    <span>{state.offReason || 'Today is an off day — no check-in required'}</span>
                  </>
                ) : state.checkInClosedReason && !today?.checkInAt ? (
                  <>
                    <ShieldAlert className="h-5 w-5 shrink-0" />
                    <span>{state.checkInClosedReason}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-5 w-5" />
                    {today?.checkOutAt
                      ? `Day complete · out at ${formatTime(today.checkOutAt)}`
                      : 'Attendance complete for today'}
                  </>
                )}
              </div>
            )}
          </div>

          {actingPhase === 'locating' && (
            <p className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-50">
              <Navigation className="h-3.5 w-3.5 animate-pulse" />
              Getting location fast — stay still outdoors or near a window…
            </p>
          )}
          {actingPhase === 'submitting' && (
            <p className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-50">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving attendance…
            </p>
          )}

          {state.isWorkingDay === false ? (
            <p className="mt-4 flex items-start gap-2 text-xs text-emerald-100/90">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Check-in / check-out is hidden on weekly offs, public holidays, and vacation days.
            </p>
          ) : (
            <p className="mt-4 flex items-start gap-2 text-xs text-emerald-100/90">
              <Navigation className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Check-in and check-out require GPS inside
              {state.allowCheckInFromOtherCampuses
                ? ' any registered campus geofence'
                : ` your assigned campus radius (${state.campus?.radiusMeters ?? 120}m)`}
              . Punch times use Pakistan server time, not the phone clock. Check-in closes after
              shift end. Checking out early asks for confirmation.
            </p>
          )}
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {success}
        </div>
      )}

      <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <h3 className="text-base font-semibold text-gray-900">Recent history</h3>
        <p className="mt-1 text-sm text-gray-500">Last 7 days · 12-hour Pakistan time</p>
        <div className="mt-4 space-y-2">
          {!historyLoaded && history.length === 0 && (
            <div className="flex items-center justify-center gap-2 rounded-xl bg-gray-50 px-4 py-6 text-sm text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading history…
            </div>
          )}
          {historyLoaded && history.length === 0 && (
            <p className="rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
              No attendance records yet.
            </p>
          )}
          {history.map((row) => (
            <div
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50/80 px-3 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-gray-900">{formatDate(row.date)}</p>
                <p className="text-xs text-gray-600">
                  In <span className="font-semibold tabular-nums">{formatTime(row.checkInAt)}</span>
                  {' · '}
                  Out{' '}
                  <span className="font-semibold tabular-nums">{formatTime(row.checkOutAt)}</span>
                </p>
                {(row.lateLabel || row.earlyLeaveLabel) && (
                  <p className="mt-0.5 text-xs font-medium text-amber-800">
                    {row.lateLabel ? `Late ${row.lateLabel}` : ''}
                    {row.lateLabel && row.earlyLeaveLabel ? ' · ' : ''}
                    {row.earlyLeaveLabel ? `Early out ${row.earlyLeaveLabel}` : ''}
                  </p>
                )}
                {row.otherDeviceUsed && (
                  <p className="mt-0.5 text-xs font-medium text-violet-800">
                    Other device
                    {row.checkInOtherDevice ? ' (in)' : ''}
                    {row.checkOutOtherDevice ? ' (out)' : ''}
                  </p>
                )}
              </div>
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(row.status)}`}
              >
                {statusLabel(row.status)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
