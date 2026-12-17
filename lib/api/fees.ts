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

export interface FeeHead {
  id: number
  name: string
  code: string
  description?: string | null
  nature: number
  oneTimePolicy: number
  isMandatory: boolean
  order: number
  isActive: boolean
}

export interface FeeStructure {
  id: number
  campusId: number
  campusName: string
  sessionId: number
  gradeId: number
  gradeName: string
  sectionId?: number | null
  sectionName?: string | null
  feeHeadId: number
  feeHeadName: string
  amount: number
  isActive: boolean
}

export interface FeePeriod {
  id: number
  name: string
  startDate: string
  endDate: string
  dueDate: string
  order: number
  isActive: boolean
}

export interface FeeSetting {
  id: number
  campusId: number
  sessionId: number
  collectionMode: number
  dueDateRule: number
  dueDayOfMonth: number
  dueDaysAfterStart: number
  graceDays: number
  lateFineType: number
  lateFineCalcMode: number
  lateFineFixedAmount: number
  lateFinePercentage: number
  lateFinePerDayAmount: number
  lateFineMaxCap?: number | null
  paymentNote?: string | null
  invoicePrefix: string
  receiptPrefix: string
  bankAccountTitle?: string | null
  bankAccountNumber?: string | null
  bankName?: string | null
  bankBranchName?: string | null
  easyPaisaTitle?: string | null
  easyPaisaNumber?: string | null
  jazzCashTitle?: string | null
  jazzCashNumber?: string | null
  periods: FeePeriod[]
}

export interface FeeInvoiceLine {
  id: number
  lineType: number
  feeHeadId?: number | null
  description: string
  amount: number
  order: number
}

export interface FeeInvoice {
  id: number
  campusId: number
  sessionId: number
  feePeriodId: number
  studentId: number
  gradeId: number
  sectionId: number
  invoiceNumber: string
  /** API may return enum name (string) or legacy numeric value. */
  status: number | string
  grossAmount: number
  discountAmount: number
  arrearsAmount: number
  lateFineAmount: number
  totalAmount: number
  paidAmount: number
  balanceAmount: number
  dueDate: string
  generatedAt: string
  printedAt?: string | null
  studentNameSnapshot: string
  fatherNameSnapshot?: string | null
  gradeNameSnapshot: string
  sectionNameSnapshot: string
  periodNameSnapshot: string
  campusNameSnapshot: string
  lines: FeeInvoiceLine[]
}

export interface FeePayment {
  id: number
  receiptNumber: string
  invoiceNumber: string
  studentName: string
  paymentMethod: number | string
  amount: number
  lateFineAmount: number
  isLate: boolean
  paidDate: string
  transactionReference?: string | null
  payerName?: string | null
  verifiedByNameSnapshot?: string | null
  verifiedAt: string
}

const FEE_STATUS_NUM: Record<number, string> = {
  1: 'Unpaid',
  2: 'Partial',
  3: 'Paid',
  4: 'Cancelled',
}

const FEE_METHODS_NUM: Record<number, string> = {
  1: 'Bank',
  2: 'EasyPaisa',
  3: 'JazzCash',
  4: 'Cash',
}

/** Supports API string enums and legacy numeric values. */
export const FEE_STATUS = new Proxy(FEE_STATUS_NUM as Record<string | number, string>, {
  get(target, prop) {
    if (typeof prop === 'symbol') return undefined
    if (prop in target) return target[prop as keyof typeof target]
    if (typeof prop === 'string' && prop.length > 0 && Number.isNaN(Number(prop))) return prop
    return target[prop as unknown as number]
  },
})

export const FEE_METHODS = new Proxy(FEE_METHODS_NUM as Record<string | number, string>, {
  get(target, prop) {
    if (typeof prop === 'symbol') return undefined
    if (prop in target) return target[prop as keyof typeof target]
    if (typeof prop === 'string' && prop.length > 0 && Number.isNaN(Number(prop))) return prop
    return target[prop as unknown as number]
  },
})

export async function listFeeHeads() {
  return unwrap(api.get<Envelope<FeeHead[]>>('/api/fees/heads'))
}

export async function createFeeHead(data: Partial<FeeHead> & { name: string; code: string }) {
  return unwrap(api.post<Envelope<FeeHead>>('/api/fees/heads', data))
}

export async function updateFeeHead(id: number, data: Partial<FeeHead> & { name: string; code: string }) {
  return unwrap(api.put<Envelope<FeeHead>>(`/api/fees/heads/${id}`, data))
}

export async function deleteFeeHead(id: number) {
  return unwrap(api.delete<Envelope<{ message: string }>>(`/api/fees/heads/${id}`))
}

export async function listFeeStructures(campusId: number, sessionId: number, gradeId?: number) {
  const q = new URLSearchParams({
    campusId: String(campusId),
    sessionId: String(sessionId),
  })
  if (gradeId) q.set('gradeId', String(gradeId))
  return unwrap(api.get<Envelope<FeeStructure[]>>(`/api/fees/structures?${q}`))
}

export async function createFeeStructure(data: {
  campusId: number
  sessionId: number
  gradeId: number
  sectionId?: number | null
  feeHeadId: number
  amount: number
  isActive?: boolean
}) {
  return unwrap(api.post<Envelope<{ id: number }>>('/api/fees/structures', data))
}

export async function updateFeeStructure(
  id: number,
  data: {
    campusId: number
    sessionId: number
    gradeId: number
    sectionId?: number | null
    feeHeadId: number
    amount: number
    isActive?: boolean
  }
) {
  return unwrap(api.put<Envelope<{ id: number }>>(`/api/fees/structures/${id}`, data))
}

export async function deleteFeeStructure(id: number) {
  return unwrap(api.delete<Envelope<{ message: string }>>(`/api/fees/structures/${id}`))
}

export async function markChallanPrinted(id: number) {
  return unwrap(api.post<Envelope<{ message: string }>>(`/api/fees/challans/${id}/mark-printed`))
}

export async function getFeeSettings(campusId: number, sessionId: number) {
  const q = new URLSearchParams({ campusId: String(campusId), sessionId: String(sessionId) })
  return unwrap(api.get<Envelope<FeeSetting>>(`/api/fees/settings?${q}`))
}

export async function putFeeSettings(data: Partial<FeeSetting> & { campusId: number; sessionId: number; rebuildPeriods?: boolean }) {
  return unwrap(api.put<Envelope<FeeSetting>>('/api/fees/settings', data))
}

export async function generateChallans(data: {
  campusId: number
  sessionId: number
  gradeId: number
  sectionId?: number | null
  feePeriodId: number
  feeHeadIds: number[]
  regenerateUnpaid?: boolean
}) {
  return unwrap(
    api.post<Envelope<{ created: number; skipped: number; regenerated: number; message: string }>>(
      '/api/fees/challans/generate',
      data
    )
  )
}

export async function listChallans(params: {
  campusId: number
  sessionId?: number
  gradeId?: number
  sectionId?: number
  feePeriodId?: number
  status?: number
  take?: number
}) {
  const q = new URLSearchParams({ campusId: String(params.campusId) })
  if (params.sessionId) q.set('sessionId', String(params.sessionId))
  if (params.gradeId) q.set('gradeId', String(params.gradeId))
  if (params.sectionId) q.set('sectionId', String(params.sectionId))
  if (params.feePeriodId) q.set('feePeriodId', String(params.feePeriodId))
  if (params.status) q.set('status', String(params.status))
  if (params.take) q.set('take', String(params.take))
  return unwrap(api.get<Envelope<FeeInvoice[]>>(`/api/fees/challans?${q}`))
}

export async function lookupInvoice(invoiceNumber: string) {
  return unwrap(
    api.get<Envelope<FeeInvoice>>(`/api/fees/payments/lookup?invoiceNumber=${encodeURIComponent(invoiceNumber)}`)
  )
}

export async function verifyPayment(data: {
  invoiceNumber: string
  paymentMethod: number
  amount: number
  paidDate: string
  isLate?: boolean
  transactionReference?: string
  notes?: string
  payerName?: string
}) {
  return unwrap(api.post<Envelope<FeePayment>>('/api/fees/payments/verify', data))
}

export async function todayCollections(campusId?: number) {
  const q = campusId ? `?campusId=${campusId}` : ''
  return unwrap(api.get<Envelope<FeePayment[]>>(`/api/fees/payments/today${q}`))
}
