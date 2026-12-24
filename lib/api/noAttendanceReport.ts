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

export interface NoAttendanceReportQuery {
  search?: string
  verificationStatus?: string
  login?: 'all' | 'never' | 'logged'
  page?: number
  pageSize?: number
}

export interface NoAttendanceReportRow {
  registrationId: number
  name: string
  fatherName: string
  username: string
  mobileNumber: string
  whatsAppNumber: string
  staffCategory: string
  roleType?: string | null
  assignedRole?: string | null
  wing?: string | null
  verificationStatus: string
  accountActive: boolean
  registeredAt: string
  daysSinceRegistration: number
  successfulLoginCount: number
  lastLoginAt?: string | null
  campusName?: string | null
  groupName?: string | null
  attendanceAssigned: boolean
}

export interface NoAttendanceReportResponse {
  total: number
  neverLoggedIn: number
  loggedIn: number
  pendingVerification: number
  page: number
  pageSize: number
  items: NoAttendanceReportRow[]
}

function toQuery(query: NoAttendanceReportQuery): string {
  const params = new URLSearchParams()
  if (query.search?.trim()) params.set('search', query.search.trim())
  if (query.verificationStatus) params.set('verificationStatus', query.verificationStatus)
  if (query.login && query.login !== 'all') params.set('login', query.login)
  params.set('page', String(query.page ?? 1))
  params.set('pageSize', String(query.pageSize ?? 25))
  return params.toString()
}

export function getNoAttendanceReport(query: NoAttendanceReportQuery) {
  return unwrap(api.get<Envelope<NoAttendanceReportResponse>>(`/api/reports/no-attendance?${toQuery(query)}`))
}

export async function downloadNoAttendanceReport(query: NoAttendanceReportQuery) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
  const response = await fetch(`/api/reports/no-attendance/export?${toQuery({ ...query, page: 1, pageSize: 25 })}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })
  if (!response.ok) {
    let message = 'Could not export the report.'
    try {
      const body = await response.json()
      message = body?.error || body?.message || message
    } catch {
      /* keep default */
    }
    throw new Error(message)
  }
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'no-attendance-yet.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
