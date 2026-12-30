'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { AlertCircle, BarChart3, ClipboardCheck, KeyRound, Loader2, Table2, UserX } from 'lucide-react'
import { isAuthenticated, canPerform, getUserRoles } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'
import { canViewAllStaffAttendance, userHasAnyNormalizedRole } from '@/lib/roles'
import AttendanceReports from '@/components/attendance/AttendanceReports'
import DashboardHero from '@/components/dashboard/DashboardHero'

function ReportsPageInner() {
  const router = useRouter()
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)
  const [canAttendance, setCanAttendance] = useState(false)
  const [canNoAttendance, setCanNoAttendance] = useState(false)
  const [canRegister, setCanRegister] = useState(false)

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login')
      return
    }

    const roles = getUserRoles()
    const reportsOk =
      canPerform(PERMISSIONS.REPORTS_VIEW, ['Admin', 'Staff']) ||
      userHasAnyNormalizedRole(roles, 'admin', 'staff', 'managerialstaff')

    if (!reportsOk) {
      setAuthError('You do not have permission to access reports.')
      setCheckingAuth(false)
      return
    }

    const attendanceOk = canViewAllStaffAttendance(roles)

    setCanAttendance(attendanceOk)
    setCanNoAttendance(canPerform(PERMISSIONS.REPORTS_NO_ATTENDANCE))
    setCanRegister(canPerform(PERMISSIONS.REPORTS_ATTENDANCE_REGISTER))
    setCheckingAuth(false)
  }, [router])

  if (checkingAuth) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    )
  }

  if (authError) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-3 h-10 w-10 text-red-500" />
          <p className="text-gray-700">{authError}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <DashboardHero
        title="Reports & results"
        subtitle="Attendance results load here immediately. Open the hub if you also need the live board or settings."
      >
        <Link
          href="/dashboard/attendance?tab=reports"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-primary-200 bg-white px-3.5 py-2 text-sm font-semibold text-primary-800"
        >
          <ClipboardCheck className="h-4 w-4" />
          Attendance hub
        </Link>
        <Link
          href="/dashboard/reports/login-credentials"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-700 px-3.5 py-2 text-sm font-semibold text-white"
        >
          <KeyRound className="h-4 w-4" />
          Login credentials
        </Link>
      </DashboardHero>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/dashboard/reports/login-credentials"
          className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:border-primary-300"
        >
          <KeyRound className="mb-2 h-5 w-5 text-primary-700" />
          <h2 className="font-semibold text-gray-900">Login credentials</h2>
          <p className="mt-1 text-sm text-gray-600">
            Preview / export usernames; Admin can reset passwords with audit trail.
          </p>
        </Link>
        {canNoAttendance ? (
          <Link
            href="/dashboard/reports/no-attendance"
            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:border-primary-300"
          >
            <UserX className="mb-2 h-5 w-5 text-primary-700" />
            <h2 className="font-semibold text-gray-900">No attendance yet</h2>
            <p className="mt-1 text-sm text-gray-600">
              Self-registered staff who have not marked attendance, with registration date and login count.
            </p>
          </Link>
        ) : null}
        {canRegister ? (
          <Link
            href="/dashboard/reports/attendance-register"
            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:border-primary-300"
          >
            <Table2 className="mb-2 h-5 w-5 text-primary-700" />
            <h2 className="font-semibold text-gray-900">Staff attendance register</h2>
            <p className="mt-1 text-sm text-gray-600">
              Campus and date-range register with working-day columns, WhatsApp, and first login.
            </p>
          </Link>
        ) : null}
        <Link
          href="/dashboard/payments/reports"
          className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:border-primary-300"
        >
          <BarChart3 className="mb-2 h-5 w-5 text-primary-700" />
          <h2 className="font-semibold text-gray-900">Fee reports</h2>
          <p className="mt-1 text-sm text-gray-600">Outstanding balances and defaulters.</p>
        </Link>
        <Link
          href="/dashboard/student-attendance/reports"
          className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:border-primary-300"
        >
          <ClipboardCheck className="mb-2 h-5 w-5 text-primary-700" />
          <h2 className="font-semibold text-gray-900">Student attendance</h2>
          <p className="mt-1 text-sm text-gray-600">Daily class summary report.</p>
        </Link>
      </section>

      {canAttendance ? (
        <section aria-label="Staff attendance reports" className="space-y-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary-700" />
            <h2 className="font-josefin text-lg font-bold text-gray-900">
              Staff attendance results
            </h2>
          </div>
          <AttendanceReports embedded />
        </section>
      ) : !canRegister && !canNoAttendance ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">
          No report modules are available for your role yet.
        </div>
      ) : null}
    </div>
  )
}

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      }
    >
      <ReportsPageInner />
    </Suspense>
  )
}
