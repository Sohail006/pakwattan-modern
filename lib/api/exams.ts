import { api, ApiError } from './client'

type Envelope<T> = { success: boolean; data?: T; error?: string }

async function unwrap<T>(promise: Promise<Envelope<T>>): Promise<T> {
  try {
    const res = await promise
    if (!res?.success) throw new Error(res?.error || 'Request failed.')
    return res.data as T
  } catch (error) {
    const apiError = error as ApiError
    throw new Error(apiError.message || (error as Error).message || 'Request failed.')
  }
}

export interface ExamSession {
  id: number
  campusId: number
  campusName: string
  sessionId: number
  gradeId: number
  gradeName: string
  sectionId?: number | null
  sectionName?: string | null
  title: string
  examType?: string | null
  startDate: string
  endDate: string
  isPublished: boolean
  areResultsPublished: boolean
  paperCount: number
}

export interface ExamPaper {
  id: number
  examSessionId: number
  courseId: number
  courseName: string
  name: string
  examDate: string
  totalMarks: number
  passingMarks: number
  syllabusText?: string | null
  enteredCount: number
  studentCount: number
}

export interface ExamMarksEntryForm {
  examPaperId: number
  examName: string
  totalMarks: number
  passingMarks: number
  resultsPublished: boolean
  students: {
    studentId: number
    studentName: string
    fatherName: string
    marksObtained?: number | null
    grade?: string | null
    remarks?: string | null
    isMarksEntered: boolean
  }[]
}

export async function listExamSessions(campusId: number, sessionId?: number) {
  const q = new URLSearchParams({ campusId: String(campusId) })
  if (sessionId) q.set('sessionId', String(sessionId))
  return unwrap(api.get<Envelope<ExamSession[]>>(`/api/exams/sessions?${q}`))
}

export async function createExamSession(data: {
  campusId: number
  sessionId: number
  gradeId: number
  sectionId?: number | null
  title: string
  examType?: string
  startDate: string
  endDate: string
}) {
  return unwrap(api.post<Envelope<ExamSession>>('/api/exams/sessions', data))
}

export async function publishExamSession(id: number, publish = true) {
  return unwrap(
    api.post<Envelope<{ message: string }>>(`/api/exams/sessions/${id}/publish?publish=${publish}`)
  )
}

export async function publishExamResults(id: number, publish = true) {
  return unwrap(
    api.post<Envelope<{ message: string }>>(
      `/api/exams/sessions/${id}/publish-results?publish=${publish}`
    )
  )
}

export async function listExamPapers(sessionId: number) {
  return unwrap(api.get<Envelope<ExamPaper[]>>(`/api/exams/sessions/${sessionId}/papers`))
}

export async function createExamPaper(data: {
  examSessionId: number
  courseId: number
  name: string
  examDate: string
  totalMarks?: number
  passingMarks?: number
  syllabusText?: string
}) {
  return unwrap(api.post<Envelope<ExamPaper>>('/api/exams/papers', data))
}

export async function getExamEntryForm(paperId: number) {
  return unwrap(api.get<Envelope<ExamMarksEntryForm>>(`/api/exams/papers/${paperId}/entry-form`))
}

export async function saveExamMarks(data: {
  examPaperId: number
  marks: { studentId: number; marksObtained: number; grade?: string; remarks?: string }[]
}) {
  return unwrap(api.post<Envelope<{ saved: number; message: string }>>('/api/exams/papers/marks', data))
}
