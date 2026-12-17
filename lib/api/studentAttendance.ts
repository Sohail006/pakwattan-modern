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

export type StudentAttendanceStatusValue = 0 | 1 | 2 | 3 | 4

export interface StudentAttendanceRosterItem {
  studentId: number
  studentName: string
  fatherName: string
  existingRecordId?: number | null
  status: number
  statusLabel: string
  remarks?: string | null
}

export interface StudentAttendanceRoster {
  campusId: number
  gradeId: number
  sectionId: number
  sessionId: number
  date: string
  canMarkAttendance: boolean
  dayType: string
  reason: string
  students: StudentAttendanceRosterItem[]
}

export interface ClassTeacherContext {
  isClassTeacher: boolean
  campusId?: number | null
  campusName?: string | null
  gradeId?: number | null
  gradeName?: string | null
  sectionId?: number | null
  sectionName?: string | null
  sessionId?: number | null
  sessionName?: string | null
}

export interface StudentAttendanceSummary {
  totalDays: number
  present: number
  absent: number
  late: number
  leave: number
  excused: number
  attendancePercentage: number
}

export interface AttendanceDateValidation {
  date: string
  canMarkAttendance: boolean
  reason: string
  dayType: string
}

export interface WorkingDaysSettings {
  sessionId: number
  sundayWorking: boolean
  mondayWorking: boolean
  tuesdayWorking: boolean
  wednesdayWorking: boolean
  thursdayWorking: boolean
  fridayWorking: boolean
  saturdayWorking: boolean
}

export async function getStudentAttendanceRoster(params: {
  campusId: number
  gradeId: number
  sectionId: number
  sessionId: number
  date: string
}): Promise<StudentAttendanceRoster> {
  const q = new URLSearchParams({
    campusId: String(params.campusId),
    gradeId: String(params.gradeId),
    sectionId: String(params.sectionId),
    sessionId: String(params.sessionId),
    date: params.date,
  })
  return unwrap(api.get<Envelope<StudentAttendanceRoster>>(`/api/student-attendance/roster?${q}`))
}

export async function markStudentAttendanceBulk(payload: {
  campusId: number
  gradeId: number
  sectionId: number
  sessionId: number
  date: string
  students: { studentId: number; status: number; remarks?: string }[]
}): Promise<{ message: string; count: number }> {
  return unwrap(
    api.post<Envelope<{ message: string; count: number }>>(
      '/api/student-attendance/mark-bulk',
      payload
    )
  )
}

export async function getClassTeacherContext(sessionId?: number): Promise<ClassTeacherContext> {
  const q = sessionId ? `?sessionId=${sessionId}` : ''
  return unwrap(
    api.get<Envelope<ClassTeacherContext>>(`/api/student-attendance/me/class-teacher-context${q}`)
  )
}

export async function canMarkStudentAttendance(
  date: string,
  sessionId: number
): Promise<AttendanceDateValidation> {
  const q = new URLSearchParams({ date, sessionId: String(sessionId) })
  return unwrap(
    api.get<Envelope<AttendanceDateValidation>>(`/api/student-attendance/can-mark?${q}`)
  )
}

export async function getStudentAttendanceSummary(
  studentId: number,
  opts?: { year?: number; month?: number }
): Promise<StudentAttendanceSummary> {
  const q = new URLSearchParams()
  if (opts?.year) q.set('year', String(opts.year))
  if (opts?.month) q.set('month', String(opts.month))
  const qs = q.toString()
  return unwrap(
    api.get<Envelope<StudentAttendanceSummary>>(
      `/api/student-attendance/student/${studentId}/summary${qs ? `?${qs}` : ''}`
    )
  )
}

export async function getWorkingDays(sessionId: number): Promise<WorkingDaysSettings> {
  return unwrap(
    api.get<Envelope<WorkingDaysSettings>>(
      `/api/student-attendance-settings/working-days?sessionId=${sessionId}`
    )
  )
}

export async function putWorkingDays(settings: WorkingDaysSettings): Promise<WorkingDaysSettings> {
  return unwrap(
    api.put<Envelope<WorkingDaysSettings>>(
      '/api/student-attendance-settings/working-days',
      settings
    )
  )
}

export interface TeacherClassAssignment {
  id: number
  userId: string
  userDisplayName?: string | null
  campusId: number
  campusName: string
  gradeId: number
  gradeName: string
  sectionId: number
  sectionName: string
  sessionId: number
  sessionName: string
  isClassTeacher: boolean
  isActive: boolean
}

export async function listClassTeachers(sessionId?: number) {
  const q = sessionId ? `?sessionId=${sessionId}` : ''
  return unwrap(
    api.get<Envelope<TeacherClassAssignment[]>>(
      `/api/student-attendance-settings/class-teachers${q}`
    )
  )
}

export async function createClassTeacher(data: {
  userId: string
  campusId: number
  gradeId: number
  sectionId: number
  sessionId: number
  isClassTeacher?: boolean
}) {
  return unwrap(
    api.post<Envelope<{ id: number }>>('/api/student-attendance-settings/class-teachers', data)
  )
}

export async function deactivateClassTeacher(id: number) {
  return unwrap(
    api.delete<Envelope<{ message: string }>>(
      `/api/student-attendance-settings/class-teachers/${id}`
    )
  )
}

export interface HolidayRow {
  id: number
  sessionId: number
  name: string
  startDate: string
  endDate?: string | null
  isWorkingDayOverride: boolean
}

export interface VacationRow {
  id: number
  sessionId: number
  name: string
  startDate: string
  endDate: string
  isWorkingDayOverride: boolean
}

export async function listHolidays(sessionId: number) {
  return unwrap(
    api.get<Envelope<HolidayRow[]>>(
      `/api/student-attendance-settings/holidays?sessionId=${sessionId}`
    )
  )
}

export async function createHoliday(data: {
  sessionId: number
  name: string
  startDate: string
  endDate?: string | null
  isWorkingDayOverride?: boolean
}) {
  return unwrap(
    api.post<Envelope<HolidayRow>>('/api/student-attendance-settings/holidays', data)
  )
}

export async function deleteHoliday(id: number) {
  return unwrap(
    api.delete<Envelope<{ message: string }>>(
      `/api/student-attendance-settings/holidays/${id}`
    )
  )
}

export async function listVacations(sessionId: number) {
  return unwrap(
    api.get<Envelope<VacationRow[]>>(
      `/api/student-attendance-settings/vacations?sessionId=${sessionId}`
    )
  )
}

export async function createVacation(data: {
  sessionId: number
  name: string
  startDate: string
  endDate: string
  isWorkingDayOverride?: boolean
}) {
  return unwrap(
    api.post<Envelope<VacationRow>>('/api/student-attendance-settings/vacations', data)
  )
}

export async function deleteVacation(id: number) {
  return unwrap(
    api.delete<Envelope<{ message: string }>>(
      `/api/student-attendance-settings/vacations/${id}`
    )
  )
}

export interface AttendanceExceptionRow {
  id: number
  sessionId: number
  date: string
  isWorkingDay: boolean
  reason: string
}

export async function listAttendanceExceptions(sessionId: number) {
  return unwrap(
    api.get<Envelope<AttendanceExceptionRow[]>>(
      `/api/student-attendance-settings/exceptions?sessionId=${sessionId}`
    )
  )
}

export async function createAttendanceException(data: {
  sessionId: number
  date: string
  isWorkingDay: boolean
  reason: string
}) {
  return unwrap(
    api.post<Envelope<AttendanceExceptionRow>>(
      '/api/student-attendance-settings/exceptions',
      data
    )
  )
}

export async function deleteAttendanceException(id: number) {
  return unwrap(
    api.delete<Envelope<{ message: string }>>(
      `/api/student-attendance-settings/exceptions/${id}`
    )
  )
}
