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

export interface ExaminationSetting {
  id: number
  defaultPassingPercentage: number
  percentageDecimals: number
  isActive: boolean
}

export interface GradingSchemeItem {
  id: number
  grade: string
  minPercentage: number
  maxPercentage: number
  gradePoint?: number | null
  isPass: boolean
  sortOrder: number
}

export interface ExamRemarkRule {
  id: number
  examSessionId: number
  examSessionTitle?: string | null
  failedSubjectCount: number
  minPercentage: number
  maxPercentage: number
  remarkText: string
  sortOrder: number
}

export function getExaminationSettings() {
  return unwrap(api.get<Envelope<ExaminationSetting>>('/api/examination-settings'))
}

export function updateExaminationSettings(data: {
  defaultPassingPercentage: number
  percentageDecimals: number
}) {
  return unwrap(api.put<Envelope<ExaminationSetting>>('/api/examination-settings', data))
}

export function listGradingScheme() {
  return unwrap(api.get<Envelope<GradingSchemeItem[]>>('/api/examination-settings/grading-scheme'))
}

export function createGradingItem(data: Omit<GradingSchemeItem, 'id'>) {
  return unwrap(api.post<Envelope<GradingSchemeItem>>('/api/examination-settings/grading-scheme', data))
}

export function updateGradingItem(id: number, data: Omit<GradingSchemeItem, 'id'>) {
  return unwrap(api.put<Envelope<{ id: number }>>(`/api/examination-settings/grading-scheme/${id}`, data))
}

export function deleteGradingItem(id: number) {
  return unwrap(api.delete<Envelope<{ message: string }>>(`/api/examination-settings/grading-scheme/${id}`))
}

export function listRemarkRules(examSessionId?: number) {
  const q = examSessionId ? `?examSessionId=${examSessionId}` : ''
  return unwrap(api.get<Envelope<ExamRemarkRule[]>>(`/api/examination-settings/remark-rules${q}`))
}

export function createRemarkRule(data: {
  examSessionId: number
  failedSubjectCount: number
  minPercentage: number
  maxPercentage: number
  remarkText: string
  sortOrder?: number
}) {
  return unwrap(api.post<Envelope<{ id: number }>>('/api/examination-settings/remark-rules', data))
}

export function deleteRemarkRule(id: number) {
  return unwrap(api.delete<Envelope<{ message: string }>>(`/api/examination-settings/remark-rules/${id}`))
}
