'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import {
  createCampus,
  deleteCampus,
  getCampuses,
  updateCampus,
  type Campus,
} from '@/lib/api/campuses'
import {
  createSession,
  deleteSession,
  getSessions,
  updateSession,
  type Session,
} from '@/lib/api/sessions'
import {
  createGrade,
  deleteGrade,
  getGrades,
  updateGrade,
  type Grade,
} from '@/lib/api/grades'
import {
  createSection,
  deleteSection,
  getSections,
  updateSection,
  type Section,
} from '@/lib/api/sections'
import {
  createCourse,
  deleteCourse,
  getCourses,
  updateCourse,
  type Course,
} from '@/lib/api/courses'
import { createTeacher, getTeachers, type TeacherProfile } from '@/lib/api/teachers'
import { canPerform } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'

type Tab = 'campuses' | 'sessions' | 'grades' | 'sections' | 'courses'

export default function AcademicStructureHub() {
  const canCreateCampus = canPerform(PERMISSIONS.CAMPUSES_CREATE)
  const canUpdateCampus = canPerform(PERMISSIONS.CAMPUSES_UPDATE)
  const canDeleteCampus = canPerform(PERMISSIONS.CAMPUSES_DELETE)
  const canCreateSession = canPerform(PERMISSIONS.SESSIONS_CREATE)
  const canUpdateSession = canPerform(PERMISSIONS.SESSIONS_UPDATE)
  const canDeleteSession = canPerform(PERMISSIONS.SESSIONS_DELETE)
  const canCreateGrade = canPerform(PERMISSIONS.GRADES_CREATE)
  const canUpdateGrade = canPerform(PERMISSIONS.GRADES_UPDATE)
  const canDeleteGrade = canPerform(PERMISSIONS.GRADES_DELETE)
  const canCreateSection = canPerform(PERMISSIONS.SECTIONS_CREATE)
  const canUpdateSection = canPerform(PERMISSIONS.SECTIONS_UPDATE)
  const canDeleteSection = canPerform(PERMISSIONS.SECTIONS_DELETE)
  const canCreateCourse = canPerform(PERMISSIONS.COURSES_CREATE)
  const canUpdateCourse = canPerform(PERMISSIONS.COURSES_UPDATE)
  const canDeleteCourse = canPerform(PERMISSIONS.COURSES_DELETE)
  const canCreateTeacher = canPerform(PERMISSIONS.TEACHERS_CREATE)
  const [tab, setTab] = useState<Tab>('campuses')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const [campuses, setCampuses] = useState<Campus[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [teachers, setTeachers] = useState<TeacherProfile[]>([])

  const [campusName, setCampusName] = useState('')
  const [sessionName, setSessionName] = useState('')
  const [sessionStart, setSessionStart] = useState('')
  const [sessionEnd, setSessionEnd] = useState('')
  const [gradeName, setGradeName] = useState('')
  const [gradeOrder, setGradeOrder] = useState('1')
  const [sectionName, setSectionName] = useState('')
  const [sectionCapacity, setSectionCapacity] = useState('40')
  const [courseName, setCourseName] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [courseGradeId, setCourseGradeId] = useState<number | ''>('')
  const [courseTeacherId, setCourseTeacherId] = useState<number | ''>('')
  const [courseCredits, setCourseCredits] = useState('3')
  const [teacherName, setTeacherName] = useState('')
  const [teacherEmail, setTeacherEmail] = useState('')
  const [teacherCampusId, setTeacherCampusId] = useState<number | ''>('')

  const flash = (msg: string) => {
    setSuccess(msg)
    setError('')
    setTimeout(() => setSuccess(''), 2500)
  }

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      if (tab === 'campuses') setCampuses(await getCampuses())
      if (tab === 'sessions') setSessions(await getSessions())
      if (tab === 'grades') setGrades(await getGrades())
      if (tab === 'sections') setSections(await getSections())
      if (tab === 'courses') {
        const [c, g, t, camp] = await Promise.all([
          getCourses(),
          getGrades(true),
          getTeachers(undefined, true).catch(() => [] as TeacherProfile[]),
          getCampuses(true),
        ])
        setCourses(c)
        setGrades(g)
        setTeachers(t)
        setCampuses(camp.filter((x) => x.isActive))
        if (!courseGradeId && g[0]) setCourseGradeId(g[0].id)
        if (!courseTeacherId && t[0]) setCourseTeacherId(t[0].id)
        if (!teacherCampusId && camp[0]) setTeacherCampusId(camp[0].id)
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [tab])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const tabs: { id: Tab; label: string }[] = [
    { id: 'campuses', label: 'Campuses' },
    { id: 'sessions', label: 'Sessions' },
    { id: 'grades', label: 'Grades' },
    { id: 'sections', label: 'Sections' },
    { id: 'courses', label: 'Courses' },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Academic structure</h1>
        <p className="text-sm text-gray-600">
          School IQ structure adapted for Pak Wattan: Campuses · Sessions · Grades · Sections ·
          Courses (subjects).
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              tab === t.id ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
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

      {tab === 'campuses' && (
        <div className="space-y-3 rounded-2xl border bg-white p-4 shadow-sm">
          <div className="flex flex-wrap gap-2">
            <input
              className="rounded-lg border px-3 py-2 text-sm"
              placeholder="Campus name"
              value={campusName}
              onChange={(e) => setCampusName(e.target.value)}
            />
            {canCreateCampus && (
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
              onClick={async () => {
                if (!campusName.trim()) return
                await createCampus({ name: campusName.trim() })
                setCampusName('')
                await refresh()
                flash('Campus created.')
              }}
            >
              <Plus className="h-4 w-4" /> Add
            </button>
            )}
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Active</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {campuses.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2">
                    <input
                      className="w-full rounded border px-2 py-1"
                      defaultValue={c.name}
                      readOnly={!canUpdateCampus}
                      onBlur={async (e) => {
                        if (!canUpdateCampus || e.target.value.trim() === c.name) return
                        await updateCampus({ id: c.id, name: e.target.value.trim() })
                        await refresh()
                        flash('Campus updated.')
                      }}
                    />
                  </td>
                  <td className="px-3 py-2">{c.isActive ? 'Yes' : 'No'}</td>
                  <td className="px-3 py-2 text-right">
                    {canDeleteCampus && (
                    <button
                      type="button"
                      className="text-rose-600"
                      onClick={async () => {
                        await deleteCampus(c.id)
                        await refresh()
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

      {tab === 'sessions' && (
        <div className="space-y-3 rounded-2xl border bg-white p-4 shadow-sm">
          <div className="flex flex-wrap gap-2">
            <input
              className="rounded-lg border px-3 py-2 text-sm"
              placeholder="Session name"
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
            />
            <input
              type="date"
              className="rounded-lg border px-3 py-2 text-sm"
              value={sessionStart}
              onChange={(e) => setSessionStart(e.target.value)}
            />
            <input
              type="date"
              className="rounded-lg border px-3 py-2 text-sm"
              value={sessionEnd}
              onChange={(e) => setSessionEnd(e.target.value)}
            />
            {canCreateSession && (
            <button
              type="button"
              className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
              onClick={async () => {
                if (!sessionName || !sessionStart || !sessionEnd) return
                const y1 = Number(sessionStart.slice(0, 4))
                const y2 = Number(sessionEnd.slice(0, 4))
                await createSession({
                  name: sessionName,
                  startYear: y1,
                  endYear: y2,
                  startDate: sessionStart,
                  endDate: sessionEnd,
                  isCurrent: false,
                  isActive: true,
                })
                setSessionName('')
                await refresh()
                flash('Session created.')
              }}
            >
              Add
            </button>
            )}
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Dates</th>
                <th className="px-3 py-2">Current</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-2">
                    <input
                      className="w-full rounded border px-2 py-1"
                      defaultValue={s.name}
                      onBlur={async (e) => {
                        if (e.target.value.trim() === s.name) return
                        await updateSession({
                          id: s.id,
                          name: e.target.value.trim(),
                          startYear: s.startYear,
                          endYear: s.endYear,
                          startDate: s.startDate,
                          endDate: s.endDate,
                          isCurrent: s.isCurrent,
                          isActive: s.isActive,
                        })
                        await refresh()
                      }}
                    />
                  </td>
                  <td className="px-3 py-2 text-xs text-gray-600">
                    {new Date(s.startDate).toLocaleDateString()} –{' '}
                    {new Date(s.endDate).toLocaleDateString()}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        s.isCurrent ? 'bg-emerald-100 text-emerald-900' : 'bg-gray-100'
                      }`}
                      onClick={async () => {
                        await updateSession({
                          id: s.id,
                          name: s.name,
                          startYear: s.startYear,
                          endYear: s.endYear,
                          startDate: s.startDate,
                          endDate: s.endDate,
                          isCurrent: true,
                          isActive: s.isActive,
                        })
                        await refresh()
                        flash('Current session set.')
                      }}
                    >
                      {s.isCurrent ? 'Current' : 'Make current'}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-right">
                    {canDeleteSession && (
                    <button
                      type="button"
                      className="text-rose-600"
                      onClick={async () => {
                        await deleteSession(s.id)
                        await refresh()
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

      {tab === 'grades' && (
        <div className="space-y-3 rounded-2xl border bg-white p-4 shadow-sm">
          <div className="flex flex-wrap gap-2">
            <input
              className="rounded-lg border px-3 py-2 text-sm"
              placeholder="Grade name"
              value={gradeName}
              onChange={(e) => setGradeName(e.target.value)}
            />
            <input
              type="number"
              className="w-24 rounded-lg border px-3 py-2 text-sm"
              placeholder="Order"
              value={gradeOrder}
              onChange={(e) => setGradeOrder(e.target.value)}
            />
            {canCreateGrade && (
            <button
              type="button"
              className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
              onClick={async () => {
                if (!gradeName.trim()) return
                await createGrade({
                  name: gradeName.trim(),
                  order: Number(gradeOrder) || 0,
                  isActive: true,
                })
                setGradeName('')
                await refresh()
                flash('Grade created.')
              }}
            >
              Add
            </button>
            )}
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Order</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {grades
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((g) => (
                  <tr key={g.id}>
                    <td className="px-3 py-2">{g.order}</td>
                    <td className="px-3 py-2">
                      <input
                        className="w-full rounded border px-2 py-1"
                        defaultValue={g.name}
                        onBlur={async (e) => {
                          if (e.target.value.trim() === g.name) return
                          await updateGrade({
                            id: g.id,
                            name: e.target.value.trim(),
                            description: g.description,
                            order: g.order,
                            isActive: g.isActive,
                          })
                          await refresh()
                        }}
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      {canDeleteGrade && (
                      <button
                        type="button"
                        className="text-rose-600"
                        onClick={async () => {
                          await deleteGrade(g.id)
                          await refresh()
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

      {tab === 'sections' && (
        <div className="space-y-3 rounded-2xl border bg-white p-4 shadow-sm">
          <p className="text-xs text-gray-500">
            Sections are school-wide labels (A/B/C). Students link Grade + Section + Campus.
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              className="rounded-lg border px-3 py-2 text-sm"
              placeholder="Section name"
              value={sectionName}
              onChange={(e) => setSectionName(e.target.value)}
            />
            <input
              type="number"
              className="w-28 rounded-lg border px-3 py-2 text-sm"
              placeholder="Capacity"
              value={sectionCapacity}
              onChange={(e) => setSectionCapacity(e.target.value)}
            />
            {canCreateSection && (
            <button
              type="button"
              className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
              onClick={async () => {
                if (!sectionName.trim()) return
                await createSection({
                  name: sectionName.trim(),
                  capacity: Number(sectionCapacity) || 40,
                  isActive: true,
                })
                setSectionName('')
                await refresh()
                flash('Section created.')
              }}
            >
              Add
            </button>
            )}
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Capacity</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {sections.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-2">
                    <input
                      className="w-full rounded border px-2 py-1"
                      defaultValue={s.name}
                      onBlur={async (e) => {
                        if (e.target.value.trim() === s.name) return
                        await updateSection({
                          id: s.id,
                          name: e.target.value.trim(),
                          description: s.description,
                          capacity: s.capacity,
                          isActive: s.isActive,
                        })
                        await refresh()
                      }}
                    />
                  </td>
                  <td className="px-3 py-2">{s.capacity}</td>
                  <td className="px-3 py-2 text-right">
                    {canDeleteSection && (
                    <button
                      type="button"
                      className="text-rose-600"
                      onClick={async () => {
                        await deleteSection(s.id)
                        await refresh()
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

      {tab === 'courses' && (
        <div className="space-y-3 rounded-2xl border bg-white p-4 shadow-sm">
          <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
              Quick-add teacher profile
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                className="rounded-lg border px-3 py-2 text-sm"
                placeholder="Teacher name"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
              />
              <input
                className="rounded-lg border px-3 py-2 text-sm"
                placeholder="Email"
                value={teacherEmail}
                onChange={(e) => setTeacherEmail(e.target.value)}
              />
              <select
                className="rounded-lg border px-3 py-2 text-sm"
                value={teacherCampusId}
                onChange={(e) => setTeacherCampusId(e.target.value ? Number(e.target.value) : '')}
              >
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {canCreateTeacher && (
              <button
                type="button"
                className="rounded-lg bg-gray-900 px-3 py-2 text-sm text-white"
                onClick={async () => {
                  if (!teacherName.trim() || !teacherEmail.trim() || !teacherCampusId) {
                    setError('Teacher name, email, and campus are required.')
                    return
                  }
                  try {
                    const created = await createTeacher({
                      name: teacherName.trim(),
                      fatherName: '—',
                      email: teacherEmail.trim(),
                      campusId: Number(teacherCampusId),
                    })
                    setTeacherName('')
                    setTeacherEmail('')
                    await refresh()
                    setCourseTeacherId(created.id)
                    flash('Teacher profile created.')
                  } catch (e) {
                    setError((e as Error).message)
                  }
                }}
              >
                Add teacher
              </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              className="rounded-lg border px-3 py-2 text-sm"
              placeholder="Course / subject"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
            />
            <input
              className="w-28 rounded-lg border px-3 py-2 text-sm"
              placeholder="Code"
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
            />
            <select
              className="rounded-lg border px-3 py-2 text-sm"
              value={courseGradeId}
              onChange={(e) => setCourseGradeId(e.target.value ? Number(e.target.value) : '')}
            >
              {grades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <select
              className="rounded-lg border px-3 py-2 text-sm"
              value={courseTeacherId}
              onChange={(e) => setCourseTeacherId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Teacher profile</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.email})
                </option>
              ))}
            </select>
            <input
              type="number"
              className="w-24 rounded-lg border px-3 py-2 text-sm"
              placeholder="Credits"
              value={courseCredits}
              onChange={(e) => setCourseCredits(e.target.value)}
            />
            {canCreateCourse && (
            <button
              type="button"
              className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
              onClick={async () => {
                if (!courseName.trim() || !courseGradeId || !courseTeacherId) {
                  setError('Course name, grade, and teacher are required.')
                  return
                }
                await createCourse({
                  name: courseName.trim(),
                  code: courseCode || undefined,
                  gradeId: Number(courseGradeId),
                  teacherId: Number(courseTeacherId),
                  creditHours: Number(courseCredits) || 0,
                  isActive: true,
                })
                setCourseName('')
                setCourseCode('')
                await refresh()
                flash('Course created.')
              }}
            >
              Add
            </button>
            )}
          </div>
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">Course</th>
                <th className="px-3 py-2">Grade</th>
                <th className="px-3 py-2">Credits</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {courses.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2">
                    <input
                      className="w-full rounded border px-2 py-1"
                      defaultValue={c.name}
                      onBlur={async (e) => {
                        if (e.target.value.trim() === c.name) return
                        await updateCourse({
                          id: c.id,
                          name: e.target.value.trim(),
                          description: c.description,
                          code: c.code,
                          creditHours: c.creditHours,
                          gradeId: c.gradeId,
                          teacherId: c.teacherId,
                          isActive: c.isActive,
                        })
                        await refresh()
                      }}
                    />
                    <div className="text-xs text-gray-500">{c.code}</div>
                  </td>
                  <td className="px-3 py-2">{c.grade?.name || c.gradeId}</td>
                  <td className="px-3 py-2">{c.creditHours}</td>
                  <td className="px-3 py-2 text-right">
                    {canDeleteCourse && (
                    <button
                      type="button"
                      className="text-rose-600"
                      onClick={async () => {
                        await deleteCourse(c.id)
                        await refresh()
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
    </div>
  )
}
