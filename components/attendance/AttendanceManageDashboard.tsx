'use client'

import { useMemo } from 'react'
import AttendanceHomeStrip from '@/components/attendance/AttendanceHomeStrip'
import { canPerform, canPerformAny } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'

/** Compact attendance overview for role dashboards (full board lives in Attendance hub). */
export default function AttendanceManageDashboard() {
  const allowed = useMemo(() => {
    return (
      canPerform(PERMISSIONS.ATTENDANCE_MARK) ||
      canPerform(PERMISSIONS.ATTENDANCE_VIEW) ||
      canPerformAny(
        PERMISSIONS.ATTENDANCE_MANAGE,
        PERMISSIONS.ATTENDANCE_VERIFY,
        PERMISSIONS.ATTENDANCE_REPORTS
      )
    )
  }, [])

  if (!allowed) return null

  return <AttendanceHomeStrip />
}
