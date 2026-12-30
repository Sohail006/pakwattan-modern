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

export interface AttendanceRegisterCampus {
  id: number
  name: string
}

export interface AttendanceRegisterHoliday {
  date: string
  title: string
  kind: string
}

export interface AttendanceRegisterDay {
  date: string
  mark: string
  status?: string | null
  checkInAt?: string | null
  checkInLabel?: string | null
}

export interface AttendanceRegisterRow {
  serial: number
  userId: string
  name: string
  username: string
  whatsAppNumber: string
  registrationDate: string
  firstLoginAt?: string | null
  firstLoginStatus: 'known' | 'never' | 'unknown' | string
  campusName: string
  days: AttendanceRegisterDay[]
  present: number
  late: number
  absent: number
  leave: number
  pending: number
  rejected: number
  attendancePercent?: number | null
}

export interface AttendanceRegisterReport {
  from: string
  to: string
  campusId?: number | null
  campusName: string
  campuses: AttendanceRegisterCampus[]
  weeklyOffDays: number[]
  skippedHolidays: AttendanceRegisterHoliday[]
  workingDates: string[]
  staffCount: number
  rows: AttendanceRegisterRow[]
}

export function getAttendanceRegister(query: { from: string; to: string; campusId?: string }) {
  const params = new URLSearchParams({ from: query.from, to: query.to })
  if (query.campusId) params.set('campusId', query.campusId)
  return unwrap(api.get<Envelope<AttendanceRegisterReport>>(`/api/reports/attendance-register?${params}`))
}
