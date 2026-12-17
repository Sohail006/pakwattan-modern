'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Loader2, Save, Users } from 'lucide-react'
import { getCampuses, type Campus } from '@/lib/api/campuses'
import { getGrades, type Grade } from '@/lib/api/grades'
import { getSections, type Section } from '@/lib/api/sections'
import { getCurrentSession, getSessions, type Session } from '@/lib/api/sessions'
import {
  getClassTeacherContext,
  getStudentAttendanceRoster,
  markStudentAttendanceBulk,
  type ClassTeacherContext,
  type StudentAttendanceRosterItem,
} from '@/lib/api/studentAttendance'
import { canPerform } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'

const STATUS_OPTIONS: { value: number; label: string; tone: string }[] = [
  { value: 1, label: 'Present', tone: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { value: 2, label: 'Absent', tone: 'bg-rose-100 text-rose-800 border-rose-200' },
  { value: 3, label: 'Late', tone: 'bg-amber-100 text-amber-900 border-amber-200' },
  { value: 4, label: 'Leave', tone: 'bg-sky-100 text-sky-800 border-sky-200' },
]

function todayInputValue() {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export default function MarkStudentAttendancePanel() {
  const canMark =
    canPerform(PERMISSIONS.STUDENT_ATTENDANCE_MARK, [
      'Admin',
      'Staff',
      'ManagerialStaff',
      'Teacher',
    ]) ||
    canPerform(PERMISSIONS.STUDENT_ATTENDANCE_VIEW, ['Admin', 'Staff', 'ManagerialStaff', 'Teacher'])

  const [campuses, setCampuses] = useState<Campus[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [classTeacher, setClassTeacher] = useState<ClassTeacherContext | null>(null)

  const [campusId, setCampusId] = useState<number | ''>('')
  const [gradeId, setGradeId] = useState<number | ''>('')
  const [sectionId, setSectionId] = useState<number | ''>('')
  const [sessionId, setSessionId] = useState<number | ''>('')
  const [date, setDate] = useState(todayInputValue())

  const [students, setStudents] = useState<StudentAttendanceRosterItem[]>([])
  const [canMarkDay, setCanMarkDay] = useState(true)
  const [dayReason, setDayReason] = useState('')
  const [dayType, setDayType] = useState('')

  const [loadingMeta, setLoadingMeta] = useState(true)
  const [loadingRoster, setLoadingRoster] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const locked = Boolean(classTeacher?.isClassTeacher)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        setLoadingMeta(true)
        setError('')
        const [campusList, gradeList, sectionList, sessionList, current] = await Promise.all([
          getCampuses(true),
          getGrades(true),
          getSections(true),
          getSessions(true),
          getCurrentSession().catch(() => null),
        ])
        if (cancelled) return
        setCampuses(campusList.filter((c) => c.isActive))
        setGrades(gradeList.filter((g) => g.isActive))
        setSections(sectionList.filter((s) => s.isActive))
        setSessions(sessionList.filter((s) => s.isActive))

        const sid = current?.id ?? sessionList.find((s) => s.isCurrent)?.id ?? sessionList[0]?.id
        if (sid) setSessionId(sid)

        const ctx = await getClassTeacherContext(sid).catch(() => null)
        if (cancelled) return
        if (ctx?.isClassTeacher) {
          setClassTeacher(ctx)
          if (ctx.campusId) setCampusId(ctx.campusId)
          if (ctx.gradeId) setGradeId(ctx.gradeId)
          if (ctx.sectionId) setSectionId(ctx.sectionId)
          if (ctx.sessionId) setSessionId(ctx.sessionId)
        } else {
          setClassTeacher(ctx)
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message || 'Failed to load filters.')
      } finally {
        if (!cancelled) setLoadingMeta(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const loadRoster = useCallback(async () => {
    if (!campusId || !gradeId || !sectionId || !sessionId || !date) return
    try {
      setLoadingRoster(true)
      setError('')
      setSuccess('')
      const roster = await getStudentAttendanceRoster({
        campusId: Number(campusId),
        gradeId: Number(gradeId),
        sectionId: Number(sectionId),
        sessionId: Number(sessionId),
        date,
      })
      setStudents(roster.students)
      setCanMarkDay(roster.canMarkAttendance)
      setDayReason(roster.reason)
      setDayType(roster.dayType)
    } catch (e) {
      setStudents([])
      setError((e as Error).message || 'Failed to load roster.')
    } finally {
      setLoadingRoster(false)
    }
  }, [campusId, gradeId, sectionId, sessionId, date])

  useEffect(() => {
    if (campusId && gradeId && sectionId && sessionId && date) {
      void loadRoster()
    }
  }, [campusId, gradeId, sectionId, sessionId, date, loadRoster])

  const counts = useMemo(() => {
    const present = students.filter((s) => s.status === 1).length
    const absent = students.filter((s) => s.status === 2).length
    const late = students.filter((s) => s.status === 3).length
    const leave = students.filter((s) => s.status === 4).length
    const unmarked = students.filter((s) => s.status === 0).length
    return { present, absent, late, leave, unmarked, total: students.length }
  }, [students])

  const setAll = (status: number) => {
    setStudents((prev) =>
      prev.map((s) => ({
        ...s,
        status,
        statusLabel: STATUS_OPTIONS.find((o) => o.value === status)?.label ?? s.statusLabel,
      }))
    )
  }

  const handleSave = async () => {
    if (!campusId || !gradeId || !sectionId || !sessionId) return
    const payloadStudents = students
      .filter((s) => s.status >= 1 && s.status <= 4)
      .map((s) => ({
        studentId: s.studentId,
        status: s.status,
        remarks: s.remarks || undefined,
      }))
    if (payloadStudents.length === 0) {
      setError('Mark at least one student before saving.')
      return
    }
    try {
      setSaving(true)
      setError('')
      setSuccess('')
      const res = await markStudentAttendanceBulk({
        campusId: Number(campusId),
        gradeId: Number(gradeId),
        sectionId: Number(sectionId),
        sessionId: Number(sessionId),
        date,
        students: payloadStudents,
      })
      setSuccess(`Saved attendance for ${res.count} student(s).`)
      await loadRoster()
    } catch (e) {
      setError((e as Error).message || 'Failed to save attendance.')
    } finally {
      setSaving(false)
    }
  }

  if (!canMark) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        You do not have permission to mark student attendance.
      </div>
    )
  }

  if (loadingMeta) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center gap-2 text-sm text-gray-600">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Student attendance</h1>
          <p className="mt-1 text-sm text-gray-600">
            Mark class attendance by campus, grade, and section. Calendar rules follow School IQ
            (working days, holidays, vacations).
          </p>
        </div>
        {locked && (
          <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-900">
            Class teacher lock: {classTeacher?.campusName} · {classTeacher?.gradeName}{' '}
            {classTeacher?.sectionName}
          </div>
        )}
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

      <div className="grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-2 lg:grid-cols-5">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Campus</span>
          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={campusId}
            disabled={locked}
            onChange={(e) => setCampusId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">Select campus</option>
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Grade</span>
          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={gradeId}
            disabled={locked}
            onChange={(e) => setGradeId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">Select grade</option>
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Section</span>
          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={sectionId}
            disabled={locked}
            onChange={(e) => setSectionId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">Select section</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Session</span>
          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={sessionId}
            disabled={locked}
            onChange={(e) => setSessionId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">Select session</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.isCurrent ? ' (current)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-gray-700">Date</span>
          <input
            type="date"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
      </div>

      {(dayType || dayReason) && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            canMarkDay
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <span className="font-semibold">{dayType}</span>
          {dayReason ? ` — ${dayReason}` : ''}
          {!canMarkDay && ' Attendance cannot be marked for this date.'}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700">
          <Users className="h-3.5 w-3.5" /> {counts.total} students
        </span>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs text-emerald-800">
          P {counts.present}
        </span>
        <span className="rounded-full bg-rose-100 px-3 py-1 text-xs text-rose-800">
          A {counts.absent}
        </span>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-900">
          L {counts.late}
        </span>
        <span className="rounded-full bg-sky-100 px-3 py-1 text-xs text-sky-800">
          Leave {counts.leave}
        </span>
        {counts.unmarked > 0 && (
          <span className="rounded-full bg-gray-200 px-3 py-1 text-xs text-gray-700">
            Unmarked {counts.unmarked}
          </span>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              onClick={() => setAll(opt.value)}
              disabled={!canMarkDay || students.length === 0}
            >
              All {opt.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || !canMarkDay || students.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {loadingRoster ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-600">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading roster…
          </div>
        ) : students.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-500">
            Select campus, grade, section, and session to load students.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Father</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {students.map((s, idx) => (
                  <tr key={s.studentId} className="hover:bg-gray-50/80">
                    <td className="px-4 py-2.5 text-gray-500">{idx + 1}</td>
                    <td className="px-4 py-2.5 font-medium text-gray-900">{s.studentName}</td>
                    <td className="px-4 py-2.5 text-gray-600">{s.fatherName}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {STATUS_OPTIONS.map((opt) => {
                          const active = s.status === opt.value
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              disabled={!canMarkDay}
                              onClick={() =>
                                setStudents((prev) =>
                                  prev.map((row) =>
                                    row.studentId === s.studentId
                                      ? { ...row, status: opt.value, statusLabel: opt.label }
                                      : row
                                  )
                                )
                              }
                              className={`rounded-md border px-2 py-1 text-xs font-medium transition ${
                                active ? opt.tone : 'border-gray-200 bg-white text-gray-600'
                              } disabled:opacity-50`}
                            >
                              {active && <CheckCircle2 className="mr-1 inline h-3 w-3" />}
                              {opt.label}
                            </button>
                          )
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        className="w-full min-w-[10rem] rounded-md border border-gray-300 px-2 py-1 text-xs"
                        value={s.remarks ?? ''}
                        disabled={!canMarkDay}
                        placeholder="Optional"
                        onChange={(e) =>
                          setStudents((prev) =>
                            prev.map((row) =>
                              row.studentId === s.studentId
                                ? { ...row, remarks: e.target.value }
                                : row
                            )
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
