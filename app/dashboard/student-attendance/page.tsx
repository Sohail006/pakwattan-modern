'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import MarkStudentAttendancePanel from '@/components/student-attendance/MarkStudentAttendancePanel'
import StudentAttendanceSettingsPanel from '@/components/student-attendance/StudentAttendanceSettingsPanel'
import { getCurrentUser, canPerform } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'

type Tab = 'mark' | 'settings'

export default function StudentAttendancePage() {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [tab, setTab] = useState<Tab>('mark')
  const [canSettings, setCanSettings] = useState(false)

  useEffect(() => {
    const user = getCurrentUser()
    if (!user) {
      router.replace('/login')
      return
    }
    setCanSettings(
      canPerform(PERMISSIONS.STUDENT_ATTENDANCE_MANAGE) ||
        canPerform(PERMISSIONS.STUDENT_ATTENDANCE_SETTINGS) ||
        canPerform(PERMISSIONS.STUDENT_ATTENDANCE_CALENDAR) ||
        canPerform(PERMISSIONS.STUDENT_ATTENDANCE_ASSIGN) ||
        canPerform(PERMISSIONS.SETTINGS_UPDATE)
    )
    setReady(true)
  }, [router])

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-600">
        Loading student attendance…
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('mark')}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              tab === 'mark' ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Mark attendance
          </button>
          {canSettings && (
            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                tab === 'settings' ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              Settings
            </button>
          )}
        </div>
        <Link
          href="/dashboard/student-attendance/reports"
          className="rounded-full bg-gray-100 px-4 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-200"
        >
          Daily summary report
        </Link>
      </div>
      {tab === 'mark' ? <MarkStudentAttendancePanel /> : <StudentAttendanceSettingsPanel />}
    </div>
  )
}
