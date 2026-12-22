import { api, ApiError } from './client'
import {
  getAttendanceDeviceInfo,
  getOrCreateAttendanceDeviceId,
} from '@/lib/attendance/deviceId'
import type {
  AttendanceCalendarEntry,
  AttendanceCalendarKind,
  AttendanceCampus,
  AttendanceRecord,
  AttendanceSettings,
  StaffAssignment,
  StaffGroup,
  StaffGroupKind,
} from '@/lib/attendance/types'

type Envelope<T> = { success: boolean; data?: T; error?: string }

/** Profile headers so check-in matches the same user id used in Staff roster */
function attendanceHeaders(): HeadersInit {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem('user_info')
    if (!raw) return {}
    const user = JSON.parse(raw) as {
      id?: string
      email?: string
      firstName?: string
      lastName?: string
      roles?: string[]
    }
    if (!user?.id) return {}
    const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim()
    return {
      'X-PW-User-Id': String(user.id),
      ...(user.email ? { 'X-PW-User-Email': user.email } : {}),
      ...(name ? { 'X-PW-User-Name': name } : {}),
      ...(Array.isArray(user.roles)
        ? { 'X-PW-User-Roles': JSON.stringify(user.roles) }
        : {}),
    }
  } catch {
    return {}
  }
}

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

const h = () => attendanceHeaders()

export async function getAttendanceSettings() {
  return unwrap(
    api.get<
      Envelope<{
        settings: AttendanceSettings
        campuses: AttendanceCampus[]
        groups: StaffGroup[]
        assignmentCount: number
      }>
    >('/api/attendance/settings', h())
  )
}

export async function updateAttendanceSettings(patch: Partial<AttendanceSettings>) {
  return unwrap(
    api.put<Envelope<AttendanceSettings>>('/api/attendance/settings', patch, h())
  )
}

export async function getAttendanceCalendar(year?: number) {
  const y = year ?? new Date().getFullYear()
  return unwrap(
    api.get<
      Envelope<{
        year: number
        weeklyOffDays: number[]
        entries: AttendanceCalendarEntry[]
      }>
    >(`/api/attendance/calendar?year=${y}`, h())
  )
}

export async function saveAttendanceCalendarEntry(input: {
  id?: string
  kind: AttendanceCalendarKind
  title: string
  startDate: string
  endDate?: string
  isActive?: boolean
}) {
  return unwrap(
    api.post<Envelope<AttendanceCalendarEntry>>('/api/attendance/calendar', input, h())
  )
}

export async function deleteAttendanceCalendarEntry(id: string) {
  return unwrap(
    api.delete<Envelope<{ deleted: boolean; id: string }>>(
      `/api/attendance/calendar/${id}`,
      h()
    )
  )
}

export async function getAttendanceCampuses(all = false) {
  return unwrap(
    api.get<Envelope<AttendanceCampus[]>>(
      `/api/attendance/campuses${all ? '?all=1' : ''}`,
      h()
    )
  )
}

export async function saveAttendanceCampus(
  data: Partial<AttendanceCampus> & {
    name: string
    latitude: number
    longitude: number
    radiusMeters: number
  }
) {
  if (data.id) {
    return unwrap(
      api.put<Envelope<AttendanceCampus>>(`/api/attendance/campuses/${data.id}`, data, h())
    )
  }
  return unwrap(api.post<Envelope<AttendanceCampus>>('/api/attendance/campuses', data, h()))
}

export async function deleteAttendanceCampus(id: string) {
  return unwrap(
    api.delete<Envelope<AttendanceCampus>>(`/api/attendance/campuses/${id}`, h())
  )
}

export async function getAttendanceGroups(all = false) {
  return unwrap(
    api.get<Envelope<StaffGroup[]>>(`/api/attendance/groups${all ? '?all=1' : ''}`, h())
  )
}

export async function saveAttendanceGroup(
  data: Partial<StaffGroup> & {
    name: string
    kind: StaffGroupKind
    graceMinutes: number
    shiftStart: string
    shiftEnd: string
    fridayShiftStart?: string | null
    fridayShiftEnd?: string | null
  }
) {
  if (data.id) {
    return unwrap(
      api.put<Envelope<StaffGroup>>(`/api/attendance/groups/${data.id}`, data, h())
    )
  }
  return unwrap(api.post<Envelope<StaffGroup>>('/api/attendance/groups', data, h()))
}

export async function getAttendanceStaff(params?: {
  campusId?: string
  groupId?: string
  status?: string
}) {
  const q = new URLSearchParams()
  if (params?.campusId) q.set('campusId', params.campusId)
  if (params?.groupId) q.set('groupId', params.groupId)
  if (params?.status) q.set('status', params.status)
  const qs = q.toString()
  return unwrap(
    api.get<Envelope<StaffAssignment[]>>(
      `/api/attendance/staff${qs ? `?${qs}` : ''}`,
      h()
    )
  )
}

export interface AttendanceEligibleFaculty {
  userId: string
  name: string
  username: string
  email?: string
  assignedRole?: string | null
  staffCategory?: string | null
  roleType?: string | null
  roleName?: string | null
  wing?: string | null
  facultyRegistrationId: number
}

/** Verified Pakians Faculty members available for attendance assignment. */
export async function getAttendanceEligibleFaculty() {
  return unwrap(api.get<Envelope<AttendanceEligibleFaculty[]>>('/api/attendance/eligible-faculty', h()))
}

export async function assignAttendanceStaff(data: {
  userId: string
  userName: string
  userEmail?: string
  roles?: string[]
  campusId: string
  groupId: string
  notes?: string
}) {
  return unwrap(
    api.post<Envelope<StaffAssignment>>('/api/attendance/staff', data, h())
  )
}

export async function transferAttendanceStaff(
  assignmentId: string,
  data: { campusId: string; groupId?: string; notes?: string }
) {
  return unwrap(
    api.post<Envelope<StaffAssignment>>(
      `/api/attendance/staff/${assignmentId}/transfer`,
      data,
      h()
    )
  )
}

export async function removeAttendanceStaff(assignmentId: string, notes?: string) {
  return unwrap(
    api.post<Envelope<StaffAssignment>>(
      `/api/attendance/staff/${assignmentId}/remove`,
      { notes },
      h()
    )
  )
}

export async function getMyAttendanceToday() {
  const deviceId = getOrCreateAttendanceDeviceId()
  const q = deviceId ? `?deviceId=${encodeURIComponent(deviceId)}` : ''
  return unwrap(
    api.get<
      Envelope<{
        assigned: boolean
        assignment?: StaffAssignment
        campus?: AttendanceCampus
        group?: StaffGroup
        today: AttendanceRecord | null
        canCheckIn: boolean
        canCheckOut: boolean
        requireCheckout?: boolean
        /** When true, GPS may be inside any active campus geofence */
        allowCheckInFromOtherCampuses?: boolean
        date: string
        /** Effective times for today (Friday schedule when configured) */
        effectiveShiftStart?: string | null
        effectiveShiftEnd?: string | null
        usingFridaySchedule?: boolean
        deviceBound?: boolean
        thisDeviceMatches?: boolean | null
        isWorkingDay?: boolean
        offReason?: string | null
        /** Server Asia/Karachi HH:mm — use this, not the phone clock */
        serverTime?: string | null
        serverMinutes?: number
        timezone?: string | null
        shiftEnded?: boolean
        checkInClosedReason?: string | null
      }>
    >(`/api/attendance/me${q}`, h())
  )
}

export async function attendanceCheckIn(coords: {
  latitude: number
  longitude: number
  accuracy?: number
}) {
  return unwrap(
    api.post<
      Envelope<{
        record: AttendanceRecord
        campus: AttendanceCampus
        group: StaffGroup
        inside: boolean
        distanceM: number
        deviceAutoBound?: boolean
        deviceBound?: boolean
        otherDevice?: boolean
      }>
    >(
      '/api/attendance/me/check-in',
      {
        ...coords,
        deviceId: getOrCreateAttendanceDeviceId(),
        deviceInfo: getAttendanceDeviceInfo(),
      },
      h()
    )
  )
}

export async function attendanceCheckOut(coords: {
  latitude: number
  longitude: number
  accuracy?: number
}) {
  return unwrap(
    api.post<
      Envelope<{
        record: AttendanceRecord
        campus?: AttendanceCampus
        distanceM?: number | null
        gpsRecorded?: boolean
        inside?: boolean
        deviceAutoBound?: boolean
        deviceBound?: boolean
        otherDevice?: boolean
      }>
    >(
      '/api/attendance/me/check-out',
      {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        deviceId: getOrCreateAttendanceDeviceId(),
        deviceInfo: getAttendanceDeviceInfo(),
      },
      h()
    )
  )
}

export async function clearAttendanceBoundDevice(assignmentId: string) {
  return unwrap(
    api.post<Envelope<StaffAssignment>>(
      `/api/attendance/staff/${assignmentId}/clear-device`,
      {},
      h()
    )
  )
}

export async function getMyAttendanceHistory(limit = 30) {
  return unwrap(
    api.get<Envelope<AttendanceRecord[]>>(
      `/api/attendance/me/history?limit=${limit}`,
      h()
    )
  )
}

export async function getAttendanceBoard(date?: string) {
  const q = date ? `?date=${encodeURIComponent(date)}` : ''
  return unwrap(
    api.get<
      Envelope<{
        summary: {
          date: string
          isWorkingDay?: boolean
          offReason?: string | null
          total: number
          present: number
          late: number
          absent: number
          off?: number
          onLeave: number
          pending: number
        }
        rows: Array<{
          assignment: StaffAssignment
          campus?: AttendanceCampus
          group?: StaffGroup
          record: AttendanceRecord | null
          status: string
          isWorkingDay?: boolean
          offReason?: string | null
        }>
      }>
    >(`/api/attendance/board${q}`, h())
  )
}

export async function postAttendanceAdminAction(data: {
  recordId?: string
  assignmentId?: string
  date?: string
  action: 'Approve' | 'MarkAbsent' | 'ApproveLeave' | 'Reject'
  note?: string
}) {
  return unwrap(
    api.post<Envelope<AttendanceRecord>>('/api/attendance/admin-action', data, h())
  )
}

export async function deleteAttendanceRecord(id: string) {
  return unwrap(
    api.delete<Envelope<{ id: string; deleted: boolean }>>(
      `/api/attendance/records/${id}`,
      h()
    )
  )
}

export async function getAttendanceReports(params: {
  from: string
  to: string
  userId?: string
  campusId?: string
  groupId?: string
}) {
  const q = new URLSearchParams()
  q.set('from', params.from)
  q.set('to', params.to)
  if (params.userId) q.set('userId', params.userId)
  if (params.campusId) q.set('campusId', params.campusId)
  if (params.groupId) q.set('groupId', params.groupId)
  return unwrap(
    api.get<
      Envelope<{
        from: string
        to: string
        totalRecords: number
        matchedCount?: number
        returnedCount?: number
        truncated?: boolean
        presentCount?: number
        lateCount?: number
        absentCount?: number
        onLeaveCount?: number
        pendingCount?: number
        rejectedCount?: number
        otherDeviceCount?: number
        lateEventCount?: number
        earlyEventCount?: number
        expectedWorkingDaysInRange?: number
        staffInScorecard?: number
        averageAttendancePercent?: number | null
        records: AttendanceRecord[]
        lateMinutesTotal?: number
        earlyLeaveMinutesTotal?: number
        lateTotalLabel?: string | null
        earlyLeaveTotalLabel?: string | null
        byUser: Array<{
          userId: string
          userName: string
          present: number
          late: number
          absent: number
          onLeave: number
          pending: number
          rejected?: number
          days: number
          lateDays?: number
          earlyDays?: number
          otherDeviceDays?: number
          onTimeCheckIns?: number
          expectedWorkingDays?: number
          attendedDays?: number
          noShowDays?: number
          attendancePercent?: number | null
          lateMinutesTotal?: number
          earlyLeaveMinutesTotal?: number
          lateTotalLabel?: string | null
          earlyLeaveTotalLabel?: string | null
          avgLateMinutesWhenLate?: number
          onTimeRate?: number | null
        }>
      }>
    >(`/api/attendance/reports?${q.toString()}`, h())
  )
}

export type AttendanceReportPayload = Awaited<ReturnType<typeof getAttendanceReports>>

type WarmedLocation = {
  position: GeolocationPosition
  at: number
}

/** Last good browser fix — reused so check-in feels instant for staff. */
let warmedLocation: WarmedLocation | null = null

const WARM_MAX_AGE_MS = 45_000
/** Good enough for typical campus radius (~120m). */
const GOOD_ACCURACY_M = 100
const ACCEPTABLE_ACCURACY_M = 150

export function rememberDeviceLocation(position: GeolocationPosition) {
  warmedLocation = { position, at: Date.now() }
}

function getWarmedLocation(maxAgeMs = WARM_MAX_AGE_MS): GeolocationPosition | null {
  if (!warmedLocation) return null
  if (Date.now() - warmedLocation.at > maxAgeMs) return null
  return warmedLocation.position
}

function geolocationErrorMessage(err: GeolocationPositionError): string {
  if (err.code === err.PERMISSION_DENIED) {
    return 'Location permission is off. Turn on location for your browser, then try again.'
  }
  if (err.code === err.POSITION_UNAVAILABLE) {
    return 'Could not read your location. Move outdoors or check GPS, then retry.'
  }
  if (err.code === err.TIMEOUT) {
    return 'Location request timed out. Please try again.'
  }
  return 'Unable to get your location.'
}

/** Browser geolocation with clear user-facing errors */
export function requestDeviceLocation(
  options?: PositionOptions
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('This device does not support location services.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        rememberDeviceLocation(pos)
        resolve(pos)
      },
      (err) => reject(new Error(geolocationErrorMessage(err))),
      {
        // Default: allow a recent fix; attendance path escalates only when needed.
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 30000,
        ...options,
      }
    )
  })
}

/**
 * Fast path for staff punch:
 * 1) reuse a warm fix if fresh + accurate (often instant)
 * 2) race coarse + GPS — take the first fix accurate enough for campus geofence
 */
export async function requestAttendanceLocation(): Promise<GeolocationPosition> {
  const warm = getWarmedLocation()
  if (
    warm &&
    Number.isFinite(warm.coords.accuracy) &&
    warm.coords.accuracy <= GOOD_ACCURACY_M
  ) {
    return warm
  }

  return new Promise<GeolocationPosition>((resolve, reject) => {
    let settled = false
    let pending = 2
    let lastError: Error | null = null
    let best: GeolocationPosition | null = warm

    const consider = (pos: GeolocationPosition | null, err?: Error) => {
      if (settled) return

      if (pos) {
        rememberDeviceLocation(pos)
        if (
          !best ||
          (Number.isFinite(pos.coords.accuracy) &&
            (!Number.isFinite(best.coords.accuracy) ||
              pos.coords.accuracy < best.coords.accuracy))
        ) {
          best = pos
        }
        if (
          Number.isFinite(pos.coords.accuracy) &&
          pos.coords.accuracy <= ACCEPTABLE_ACCURACY_M
        ) {
          settled = true
          resolve(pos)
          return
        }
      } else if (err) {
        lastError = err
      }

      pending -= 1
      if (pending > 0) return

      if (best) {
        settled = true
        resolve(best)
        return
      }
      settled = true
      reject(lastError ?? new Error('Unable to get your location.'))
    }

    requestDeviceLocation({
      enableHighAccuracy: false,
      timeout: 4000,
      maximumAge: 45000,
    })
      .then((pos) => consider(pos))
      .catch((e) =>
        consider(null, e instanceof Error ? e : new Error('Unable to get your location.'))
      )

    requestDeviceLocation({
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 10000,
    })
      .then((pos) => consider(pos))
      .catch((e) =>
        consider(null, e instanceof Error ? e : new Error('Unable to get your location.'))
      )
  })
}

/** Start resolving location while staff view the punch panel. */
export function prewarmAttendanceLocation() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return

  // Coarse first (fast), then refine in background for the next tap
  requestDeviceLocation({
    enableHighAccuracy: false,
    timeout: 8000,
    maximumAge: 60000,
  }).catch(() => {})

  window.setTimeout(() => {
    requestDeviceLocation({
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
    }).catch(() => {})
  }, 250)
}
