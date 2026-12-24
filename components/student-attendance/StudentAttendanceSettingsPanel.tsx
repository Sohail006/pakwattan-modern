'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { getCampuses, type Campus } from '@/lib/api/campuses'
import { getGrades, type Grade } from '@/lib/api/grades'
import { getSections, type Section } from '@/lib/api/sections'
import { getCurrentSession, getSessions, type Session } from '@/lib/api/sessions'
import { getUsers, type User } from '@/lib/api/users'
import {
  createAttendanceException,
  createClassTeacher,
  createHoliday,
  createVacation,
  deactivateClassTeacher,
  deleteAttendanceException,
  deleteHoliday,
  deleteVacation,
  getWorkingDays,
  listAttendanceExceptions,
  listClassTeachers,
  listHolidays,
  listVacations,
  putWorkingDays,
  type AttendanceExceptionRow,
  type HolidayRow,
  type TeacherClassAssignment,
  type VacationRow,
  type WorkingDaysSettings,
} from '@/lib/api/studentAttendance'
import { canPerform, canPerformAny } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'

type Tab = 'teachers' | 'calendar'

export default function StudentAttendanceSettingsPanel() {
  const canManage = canPerformAny(
    PERMISSIONS.STUDENT_ATTENDANCE_MANAGE,
    PERMISSIONS.STUDENT_ATTENDANCE_SETTINGS,
    PERMISSIONS.STUDENT_ATTENDANCE_CALENDAR,
    PERMISSIONS.STUDENT_ATTENDANCE_ASSIGN,
    PERMISSIONS.SETTINGS_UPDATE
  )
  const canAssign = canPerformAny(
    PERMISSIONS.STUDENT_ATTENDANCE_MANAGE,
    PERMISSIONS.STUDENT_ATTENDANCE_ASSIGN
  )
  const canCalendar = canPerformAny(
    PERMISSIONS.STUDENT_ATTENDANCE_MANAGE,
    PERMISSIONS.STUDENT_ATTENDANCE_CALENDAR,
    PERMISSIONS.STUDENT_ATTENDANCE_SETTINGS
  )

  const [tab, setTab] = useState<Tab>(canAssign ? 'teachers' : 'calendar')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const [campuses, setCampuses] = useState<Campus[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [teachers, setTeachers] = useState<User[]>([])

  const [sessionId, setSessionId] = useState<number | ''>('')
  const [campusId, setCampusId] = useState<number | ''>('')
  const [gradeId, setGradeId] = useState<number | ''>('')
  const [sectionId, setSectionId] = useState<number | ''>('')
  const [userId, setUserId] = useState('')

  const [assignments, setAssignments] = useState<TeacherClassAssignment[]>([])
  const [workingDays, setWorkingDays] = useState<WorkingDaysSettings | null>(null)
  const [holidays, setHolidays] = useState<HolidayRow[]>([])
  const [vacations, setVacations] = useState<VacationRow[]>([])
  const [exceptions, setExceptions] = useState<AttendanceExceptionRow[]>([])

  const [holidayName, setHolidayName] = useState('')
  const [holidayStart, setHolidayStart] = useState('')
  const [vacationName, setVacationName] = useState('')
  const [vacationStart, setVacationStart] = useState('')
  const [vacationEnd, setVacationEnd] = useState('')
  const [exceptionDate, setExceptionDate] = useState('')
  const [exceptionReason, setExceptionReason] = useState('')
  const [exceptionWorking, setExceptionWorking] = useState(true)

  useEffect(() => {
    ;(async () => {
      try {
        const [c, g, s, sess, current, users] = await Promise.all([
          getCampuses(true),
          getGrades(true),
          getSections(true),
          getSessions(true),
          getCurrentSession().catch(() => null),
          getUsers().catch(() => [] as User[]),
        ])
        setCampuses(c.filter((x) => x.isActive))
        setGrades(g.filter((x) => x.isActive))
        setSections(s.filter((x) => x.isActive))
        setSessions(sess.filter((x) => x.isActive))
        setTeachers(
          users.filter(
            (u) =>
              u.isActive &&
              (u.roles || []).some((r) => /teacher|staff|admin|managerial/i.test(r))
          )
        )
        if (c[0]) setCampusId(c[0].id)
        const sid = current?.id ?? sess.find((x) => x.isCurrent)?.id ?? sess[0]?.id
        if (sid) setSessionId(sid)
        if (g[0]) setGradeId(g[0].id)
        if (s[0]) setSectionId(s[0].id)
      } catch (e) {
        setError((e as Error).message)
      }
    })()
  }, [])

  const refreshTeachers = useCallback(async () => {
    if (!sessionId) return
    setAssignments(await listClassTeachers(Number(sessionId)))
  }, [sessionId])

  const refreshCalendar = useCallback(async () => {
    if (!sessionId) return
    const [wd, h, v, ex] = await Promise.all([
      getWorkingDays(Number(sessionId)),
      listHolidays(Number(sessionId)),
      listVacations(Number(sessionId)),
      listAttendanceExceptions(Number(sessionId)),
    ])
    setWorkingDays(wd)
    setHolidays(h)
    setVacations(v)
    setExceptions(ex)
  }, [sessionId])

  useEffect(() => {
    if (!sessionId || !canManage) return
    ;(async () => {
      try {
        setLoading(true)
        setError('')
        if (tab === 'teachers') await refreshTeachers()
        else await refreshCalendar()
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    })()
  }, [tab, sessionId, canManage, refreshTeachers, refreshCalendar])

  if (!canManage) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Only admins/staff can manage class-teacher assignments and the attendance calendar.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          Session
          <select
            className="mt-1 block rounded-lg border px-3 py-2"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value ? Number(e.target.value) : '')}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          {(
            [
              ...(canAssign ? ([['teachers', 'Class teachers']] as const) : []),
              ...(canCalendar ? ([['calendar', 'Calendar']] as const) : []),
            ]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                tab === id ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </div>
      )}
      {loading && (
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      )}

      {tab === 'teachers' && canAssign && (
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-gray-600">
            Assign a homeroom teacher so their mark screen locks to one campus / grade / section
            (School IQ class-teacher context).
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <select
              className="rounded-lg border px-3 py-2 text-sm"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            >
              <option value="">Teacher / staff user</option>
              {teachers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.firstName} {u.lastName} ({u.email})
                </option>
              ))}
            </select>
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
              value={gradeId}
              onChange={(e) => setGradeId(e.target.value ? Number(e.target.value) : '')}
            >
              {grades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <select
              className="rounded-lg border px-3 py-2 text-sm"
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value ? Number(e.target.value) : '')}
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {canAssign && (
            <button
              type="button"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
              onClick={async () => {
                if (!userId || !campusId || !gradeId || !sectionId || !sessionId) return
                try {
                  await createClassTeacher({
                    userId,
                    campusId: Number(campusId),
                    gradeId: Number(gradeId),
                    sectionId: Number(sectionId),
                    sessionId: Number(sessionId),
                    isClassTeacher: true,
                  })
                  setSuccess('Class teacher assigned.')
                  await refreshTeachers()
                } catch (e) {
                  setError((e as Error).message)
                }
              }}
            >
              <Plus className="h-4 w-4" /> Assign
            </button>
            )}
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Teacher</th>
                <th className="px-3 py-2">Campus</th>
                <th className="px-3 py-2">Class</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {assignments.map((a) => (
                <tr key={a.id}>
                  <td className="px-3 py-2 font-medium">{a.userDisplayName || a.userId}</td>
                  <td className="px-3 py-2">{a.campusName}</td>
                  <td className="px-3 py-2">
                    {a.gradeName} / {a.sectionName}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {canAssign && (
                    <button
                      type="button"
                      className="text-rose-600"
                      onClick={async () => {
                        await deactivateClassTeacher(a.id)
                        await refreshTeachers()
                        setSuccess('Assignment removed.')
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'calendar' && canCalendar && workingDays && (
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="font-semibold text-gray-900">Working days (school-wide)</h3>
          <div className="flex flex-wrap gap-3 text-sm">
            {(
              [
                ['sundayWorking', 'Sun'],
                ['mondayWorking', 'Mon'],
                ['tuesdayWorking', 'Tue'],
                ['wednesdayWorking', 'Wed'],
                ['thursdayWorking', 'Thu'],
                ['fridayWorking', 'Fri'],
                ['saturdayWorking', 'Sat'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(workingDays[key])}
                  onChange={(e) =>
                    setWorkingDays({ ...workingDays, [key]: e.target.checked })
                  }
                />
                {label}
              </label>
            ))}
          </div>
          {canCalendar && (
          <button
            type="button"
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
            onClick={async () => {
              try {
                const saved = await putWorkingDays({
                  ...workingDays,
                  sessionId: Number(sessionId),
                })
                setWorkingDays(saved)
                setSuccess('Working days saved.')
              } catch (e) {
                setError((e as Error).message)
              }
            }}
          >
            Save working days
          </button>
          )}

          <div className="border-t pt-4">
            <h3 className="mb-2 font-semibold">Public holidays</h3>
            <div className="mb-3 flex flex-wrap gap-2">
              <input
                className="rounded-lg border px-3 py-2 text-sm"
                placeholder="Name"
                value={holidayName}
                onChange={(e) => setHolidayName(e.target.value)}
              />
              <input
                type="date"
                className="rounded-lg border px-3 py-2 text-sm"
                value={holidayStart}
                onChange={(e) => setHolidayStart(e.target.value)}
              />
              <button
                type="button"
                className="rounded-lg bg-gray-900 px-3 py-2 text-sm text-white"
                onClick={async () => {
                  await createHoliday({
                    sessionId: Number(sessionId),
                    name: holidayName,
                    startDate: holidayStart,
                  })
                  setHolidayName('')
                  await refreshCalendar()
                  setSuccess('Holiday added.')
                }}
              >
                Add
              </button>
            </div>
            <ul className="space-y-1 text-sm">
              {holidays.map((h) => (
                <li key={h.id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                  <span>
                    {h.name} · {new Date(h.startDate).toLocaleDateString()}
                  </span>
                  <button type="button" className="text-rose-600" onClick={async () => {
                    await deleteHoliday(h.id)
                    await refreshCalendar()
                  }}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t pt-4">
            <h3 className="mb-2 font-semibold">Vacations</h3>
            <div className="mb-3 flex flex-wrap gap-2">
              <input
                className="rounded-lg border px-3 py-2 text-sm"
                placeholder="Name"
                value={vacationName}
                onChange={(e) => setVacationName(e.target.value)}
              />
              <input
                type="date"
                className="rounded-lg border px-3 py-2 text-sm"
                value={vacationStart}
                onChange={(e) => setVacationStart(e.target.value)}
              />
              <input
                type="date"
                className="rounded-lg border px-3 py-2 text-sm"
                value={vacationEnd}
                onChange={(e) => setVacationEnd(e.target.value)}
              />
              <button
                type="button"
                className="rounded-lg bg-gray-900 px-3 py-2 text-sm text-white"
                onClick={async () => {
                  await createVacation({
                    sessionId: Number(sessionId),
                    name: vacationName,
                    startDate: vacationStart,
                    endDate: vacationEnd,
                  })
                  setVacationName('')
                  await refreshCalendar()
                  setSuccess('Vacation added.')
                }}
              >
                Add
              </button>
            </div>
            <ul className="space-y-1 text-sm">
              {vacations.map((v) => (
                <li key={v.id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                  <span>
                    {v.name} · {new Date(v.startDate).toLocaleDateString()} –{' '}
                    {new Date(v.endDate).toLocaleDateString()}
                  </span>
                  <button type="button" className="text-rose-600" onClick={async () => {
                    await deleteVacation(v.id)
                    await refreshCalendar()
                  }}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t pt-4">
            <h3 className="mb-2 font-semibold">Day exceptions</h3>
            <p className="mb-2 text-xs text-gray-500">
              Force a single date as working or off (overrides weekend / holiday rules).
            </p>
            <div className="mb-3 flex flex-wrap gap-2">
              <input
                type="date"
                className="rounded-lg border px-3 py-2 text-sm"
                value={exceptionDate}
                onChange={(e) => setExceptionDate(e.target.value)}
              />
              <input
                className="rounded-lg border px-3 py-2 text-sm"
                placeholder="Reason"
                value={exceptionReason}
                onChange={(e) => setExceptionReason(e.target.value)}
              />
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={exceptionWorking}
                  onChange={(e) => setExceptionWorking(e.target.checked)}
                />
                Working day
              </label>
              <button
                type="button"
                className="rounded-lg bg-gray-900 px-3 py-2 text-sm text-white"
                onClick={async () => {
                  if (!exceptionDate || !exceptionReason.trim()) return
                  await createAttendanceException({
                    sessionId: Number(sessionId),
                    date: exceptionDate,
                    isWorkingDay: exceptionWorking,
                    reason: exceptionReason.trim(),
                  })
                  setExceptionReason('')
                  await refreshCalendar()
                  setSuccess('Exception added.')
                }}
              >
                Add
              </button>
            </div>
            <ul className="space-y-1 text-sm">
              {exceptions.map((ex) => (
                <li
                  key={ex.id}
                  className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2"
                >
                  <span>
                    {new Date(ex.date).toLocaleDateString()} ·{' '}
                    {ex.isWorkingDay ? 'Working' : 'Off'} · {ex.reason}
                  </span>
                  <button
                    type="button"
                    className="text-rose-600"
                    onClick={async () => {
                      await deleteAttendanceException(ex.id)
                      await refreshCalendar()
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
