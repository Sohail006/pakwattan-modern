'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { getCampuses, type Campus } from '@/lib/api/campuses'
import { getGrades, type Grade } from '@/lib/api/grades'
import { getSections, type Section } from '@/lib/api/sections'
import { getCourses, type Course } from '@/lib/api/courses'
import { getCurrentSession, getSessions, type Session } from '@/lib/api/sessions'
import { canPerform } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'
import {
  createExamPaper,
  createExamSession,
  getExamEntryForm,
  listExamPapers,
  listExamSessions,
  publishExamResults,
  publishExamSession,
  saveExamMarks,
  type ExamMarksEntryForm,
  type ExamPaper,
  type ExamSession,
} from '@/lib/api/exams'

export default function ExamsHub() {
  const canCreateSession = canPerform(PERMISSIONS.EXAMS_SESSION_CREATE)
  const canPublishDatesheet = canPerform(PERMISSIONS.EXAMS_DATESHEET_PUBLISH)
  const canPublishResults = canPerform(PERMISSIONS.EXAMS_RESULTS_PUBLISH)
  const canCreatePaper = canPerform(PERMISSIONS.EXAMS_PAPER_CREATE)
  const canEnterMarks = canPerform(PERMISSIONS.EXAMS_MARKS)
  const [campuses, setCampuses] = useState<Campus[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [campusId, setCampusId] = useState<number | ''>('')
  const [sessionId, setSessionId] = useState<number | ''>('')
  const [gradeId, setGradeId] = useState<number | ''>('')

  const [examSessions, setExamSessions] = useState<ExamSession[]>([])
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null)
  const [papers, setPapers] = useState<ExamPaper[]>([])
  const [entry, setEntry] = useState<ExamMarksEntryForm | null>(null)
  const [markDraft, setMarkDraft] = useState<Record<number, string>>({})

  const [title, setTitle] = useState('Mid-Term Examination')
  const [examType, setExamType] = useState('Mid-Term')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [paperCourseId, setPaperCourseId] = useState<number | ''>('')
  const [paperDate, setPaperDate] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    ;(async () => {
      const [c, g, sec, sess, current, courseList] = await Promise.all([
        getCampuses(true),
        getGrades(true),
        getSections(true),
        getSessions(true),
        getCurrentSession().catch(() => null),
        getCourses(undefined, true).catch(() => [] as Course[]),
      ])
      setCampuses(c.filter((x) => x.isActive))
      setGrades(g.filter((x) => x.isActive))
      setSections(sec.filter((x) => x.isActive))
      setSessions(sess.filter((x) => x.isActive))
      setCourses(courseList.filter((x) => x.isActive))
      if (c[0]) setCampusId(c[0].id)
      const sid = current?.id ?? sess.find((x) => x.isCurrent)?.id ?? sess[0]?.id
      if (sid) setSessionId(sid)
      if (g[0]) setGradeId(g[0].id)
      const today = new Date().toISOString().slice(0, 10)
      setStartDate(today)
      setEndDate(today)
      setPaperDate(today)
    })()
  }, [])

  const refreshSessions = useCallback(async () => {
    if (!campusId) return
    setExamSessions(await listExamSessions(Number(campusId), sessionId ? Number(sessionId) : undefined))
  }, [campusId, sessionId])

  useEffect(() => {
    void refreshSessions().catch((e) => setError((e as Error).message))
  }, [refreshSessions])

  const openSession = async (id: number) => {
    setSelectedSessionId(id)
    setEntry(null)
    setLoading(true)
    try {
      setPapers(await listExamPapers(id))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const openMarks = async (paperId: number) => {
    setLoading(true)
    try {
      const form = await getExamEntryForm(paperId)
      setEntry(form)
      const draft: Record<number, string> = {}
      form.students.forEach((s) => {
        draft[s.studentId] =
          s.marksObtained != null && s.isMarksEntered ? String(s.marksObtained) : ''
      })
      setMarkDraft(draft)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Examinations</h1>
        <p className="mt-1 text-sm text-gray-600">
          School IQ flow: exam session → subject papers → marks entry → publish results. Campus-scoped.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <label className="text-sm">
          Campus
          <select
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={campusId}
            onChange={(e) => setCampusId(e.target.value ? Number(e.target.value) : '')}
          >
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Academic session
          <select
            className="mt-1 w-full rounded-lg border px-3 py-2"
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
        <label className="text-sm">
          Grade
          <select
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={gradeId}
            onChange={(e) => setGradeId(e.target.value ? Number(e.target.value) : '')}
          >
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          {canCreateSession ? (
            <>
              <h2 className="font-semibold text-gray-900">Create exam session</h2>
              <div className="grid gap-2">
                <input
                  className="rounded-lg border px-3 py-2 text-sm"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title"
                />
                <input
                  className="rounded-lg border px-3 py-2 text-sm"
                  value={examType}
                  onChange={(e) => setExamType(e.target.value)}
                  placeholder="Type"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    className="rounded-lg border px-3 py-2 text-sm"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                  <input
                    type="date"
                    className="rounded-lg border px-3 py-2 text-sm"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
                  onClick={async () => {
                    if (!campusId || !sessionId || !gradeId) return
                    try {
                      await createExamSession({
                        campusId: Number(campusId),
                        sessionId: Number(sessionId),
                        gradeId: Number(gradeId),
                        title,
                        examType,
                        startDate,
                        endDate,
                      })
                      setSuccess('Exam session created.')
                      await refreshSessions()
                    } catch (e) {
                      setError((e as Error).message)
                    }
                  }}
                >
                  Create session
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-600">
              Select a session below to enter marks. Creating sessions and publishing results is
              admin/staff only.
            </p>
          )}

          <h2 className="pt-2 font-semibold text-gray-900">Sessions</h2>
          <div className="space-y-2">
            {examSessions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => void openSession(s.id)}
                className={`w-full rounded-xl border px-3 py-2 text-left text-sm ${
                  selectedSessionId === s.id
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="font-medium">{s.title}</div>
                <div className="text-xs text-gray-600">
                  {s.gradeName}
                  {s.sectionName ? ` / ${s.sectionName}` : ''} · {s.paperCount} papers
                  {s.areResultsPublished ? ' · results published' : ''}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          {!selectedSessionId ? (
            <p className="text-sm text-gray-500">Select a session to manage papers and marks.</p>
          ) : (
            <>
              {(canPublishDatesheet || canPublishResults) && (
                <div className="flex flex-wrap gap-2">
                  {canPublishDatesheet && (
                  <button
                    type="button"
                    className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                    onClick={async () => {
                      await publishExamSession(selectedSessionId, true)
                      setSuccess('Session published.')
                      await refreshSessions()
                    }}
                  >
                    Publish datesheet
                  </button>
                  )}
                  {canPublishResults && (
                  <button
                    type="button"
                    className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                    onClick={async () => {
                      await publishExamResults(selectedSessionId, true)
                      setSuccess('Results published for portal.')
                      await refreshSessions()
                    }}
                  >
                    Publish results
                  </button>
                  )}
                  {canPublishResults && (
                  <button
                    type="button"
                    className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                    onClick={async () => {
                      await publishExamResults(selectedSessionId, false)
                      setSuccess('Results unpublished — marks editable.')
                      await refreshSessions()
                    }}
                  >
                    Unpublish results
                  </button>
                  )}
                </div>
              )}

              {canCreatePaper && (
              <div className="flex flex-wrap gap-2">
                <select
                  className="rounded-lg border px-3 py-2 text-sm"
                  value={paperCourseId}
                  onChange={(e) => setPaperCourseId(e.target.value ? Number(e.target.value) : '')}
                >
                  <option value="">Course / subject</option>
                  {courses
                    .filter((c) => !gradeId || c.gradeId === gradeId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
                <input
                  type="date"
                  className="rounded-lg border px-3 py-2 text-sm"
                  value={paperDate}
                  onChange={(e) => setPaperDate(e.target.value)}
                />
                <button
                  type="button"
                  className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
                  onClick={async () => {
                    if (!paperCourseId || !selectedSessionId) return
                    const course = courses.find((c) => c.id === paperCourseId)
                    try {
                      await createExamPaper({
                        examSessionId: selectedSessionId,
                        courseId: Number(paperCourseId),
                        name: course?.name ?? 'Exam',
                        examDate: paperDate,
                        totalMarks: 100,
                        passingMarks: 33,
                      })
                      setPapers(await listExamPapers(selectedSessionId))
                      setSuccess('Paper added.')
                    } catch (e) {
                      setError((e as Error).message)
                    }
                  }}
                >
                  Add paper
                </button>
              </div>
              )}

              {loading && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading…
                </div>
              )}

              <div className="space-y-2">
                {papers.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2 text-sm"
                  >
                    <div>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-gray-600">
                        {new Date(p.examDate).toLocaleDateString()} · marks {p.enteredCount}/
                        {p.studentCount}
                      </div>
                    </div>
                    {canEnterMarks && (
                    <button
                      type="button"
                      className="rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white"
                      onClick={() => void openMarks(p.id)}
                    >
                      Enter marks
                    </button>
                    )}
                  </div>
                ))}
              </div>

              {entry && (
                <div className="space-y-3 border-t pt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">{entry.examName}</h3>
                    <span className="text-xs text-gray-500">
                      Total {entry.totalMarks}
                      {entry.resultsPublished ? ' · locked (published)' : ''}
                    </span>
                  </div>
                  <div className="max-h-80 overflow-auto rounded-xl border">
                    <table className="min-w-full text-sm">
                      <thead className="sticky top-0 bg-gray-50 text-left text-xs uppercase text-gray-500">
                        <tr>
                          <th className="px-3 py-2">Student</th>
                          <th className="px-3 py-2">Marks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {entry.students.map((s) => (
                          <tr key={s.studentId}>
                            <td className="px-3 py-2">
                              <div className="font-medium">{s.studentName}</div>
                              <div className="text-xs text-gray-500">{s.fatherName}</div>
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                max={entry.totalMarks}
                                disabled={entry.resultsPublished}
                                className="w-24 rounded-lg border px-2 py-1"
                                value={markDraft[s.studentId] ?? ''}
                                onChange={(e) =>
                                  setMarkDraft((prev) => ({
                                    ...prev,
                                    [s.studentId]: e.target.value,
                                  }))
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <button
                    type="button"
                    disabled={entry.resultsPublished}
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    onClick={async () => {
                      try {
                        const marks = entry.students
                          .map((s) => ({
                            studentId: s.studentId,
                            marksObtained: Number(markDraft[s.studentId]),
                          }))
                          .filter((m) => !Number.isNaN(m.marksObtained) && markDraft[m.studentId] !== '')
                        const res = await saveExamMarks({
                          examPaperId: entry.examPaperId,
                          marks,
                        })
                        setSuccess(res.message)
                        await openMarks(entry.examPaperId)
                        if (selectedSessionId) setPapers(await listExamPapers(selectedSessionId))
                      } catch (e) {
                        setError((e as Error).message)
                      }
                    }}
                  >
                    Save marks
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
