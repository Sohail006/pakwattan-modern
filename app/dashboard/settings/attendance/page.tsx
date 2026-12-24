'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ClipboardCheck, GraduationCap, Loader2 } from 'lucide-react'
import { getCurrentUser, canPerform, getUserRoles } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'
import { canViewAllStaffAttendance } from '@/lib/roles'
import DashboardHero from '@/components/dashboard/DashboardHero'

export default function AttendanceSettingsHubPage() {
  const router = useRouter()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!getCurrentUser()) {
      router.replace('/login')
      return
    }
    setReady(true)
  }, [router])

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    )
  }

  const canStaff =
    canViewAllStaffAttendance(getUserRoles()) &&
    (canPerform(PERMISSIONS.ATTENDANCE_MANAGE) ||
      canPerform(PERMISSIONS.ATTENDANCE_SETTINGS) ||
      canPerform(PERMISSIONS.ATTENDANCE_CAMPUS_CREATE) ||
      canPerform(PERMISSIONS.ATTENDANCE_GROUP_MANAGE) ||
      canPerform(PERMISSIONS.ATTENDANCE_STAFF_ASSIGN) ||
      canPerform(PERMISSIONS.ATTENDANCE_CALENDAR_MANAGE))
  const canStudent =
    canPerform(PERMISSIONS.STUDENT_ATTENDANCE_MANAGE) ||
    canPerform(PERMISSIONS.STUDENT_ATTENDANCE_SETTINGS) ||
    canPerform(PERMISSIONS.STUDENT_ATTENDANCE_CALENDAR) ||
    canPerform(PERMISSIONS.STUDENT_ATTENDANCE_ASSIGN) ||
    canPerform(PERMISSIONS.SETTINGS_UPDATE)

  return (
    <div className="space-y-6">
      <DashboardHero
        title="Attendance settings"
        subtitle="Staff GPS attendance and student calendar settings stay separate — same as School IQ."
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {canStaff && (
          <Link
            href="/dashboard/attendance?tab=settings"
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-primary-300"
          >
            <div className="mb-3 inline-flex rounded-xl bg-primary-50 p-2.5 text-primary-700">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <h2 className="font-josefin text-lg font-bold text-gray-900">Staff attendance</h2>
            <p className="mt-1 text-sm text-gray-600">
              Campuses, GPS radius, staff groups, roster, and weekly off calendar.
            </p>
          </Link>
        )}
        {canStudent && (
          <Link
            href="/dashboard/student-attendance"
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-primary-300"
          >
            <div className="mb-3 inline-flex rounded-xl bg-primary-50 p-2.5 text-primary-700">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h2 className="font-josefin text-lg font-bold text-gray-900">Student attendance</h2>
            <p className="mt-1 text-sm text-gray-600">
              Class teachers, working days, holidays, vacations, and day exceptions (open Settings
              tab).
            </p>
          </Link>
        )}
      </div>
    </div>
  )
}
