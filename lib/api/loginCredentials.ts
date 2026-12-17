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

export type LoginCredentialsUserType = 1 | 2 | 3 | 4

export interface LoginCredentialsFilters {
  userType: LoginCredentialsUserType
  campusId?: number | null
  gradeId?: number | null
  sectionId?: number | null
  name?: string | null
  mobileNumber?: string | null
  activeOnly: boolean
}

export interface LoginCredentialsPreview {
  matchCount: number
}

export interface LoginCredentialsRow {
  serial: number
  gradeName?: string | null
  sectionName?: string | null
  name: string
  fatherName?: string | null
  linkedStudents?: string | null
  username: string
  password?: string | null
  userId: string
}

export interface LoginCredentialsGenerateResponse {
  userType: LoginCredentialsUserType
  rows: LoginCredentialsRow[]
  summary: {
    total: number
    passwordsReset: number
    missingAccounts: number
  }
}

export interface LoginCredentialsAuditLog {
  id: number
  createdAt: string
  action: string
  userType: string
  performedByName: string
  matchCount: number
  passwordsReset: number
  ipAddress?: string | null
  filterSummary?: string | null
  campusId?: number | null
}

export function previewLoginCredentials(filters: LoginCredentialsFilters) {
  return unwrap(
    api.post<Envelope<LoginCredentialsPreview>>('/api/reports/login-credentials/preview', filters)
  )
}

export function generateLoginCredentials(data: {
  filters: LoginCredentialsFilters
  resetPassword: boolean
  adminPassword?: string
}) {
  return unwrap(
    api.post<Envelope<LoginCredentialsGenerateResponse>>(
      '/api/reports/login-credentials/generate',
      data
    )
  )
}

export function loginCredentialsAuditHistory(page = 1, pageSize = 10) {
  return unwrap(
    api.get<
      Envelope<{
        items: LoginCredentialsAuditLog[]
        total: number
        page: number
        pageSize: number
      }>
    >(`/api/reports/login-credentials/audit-history?page=${page}&pageSize=${pageSize}`)
  )
}
