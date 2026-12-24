'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import ExamsHub from '@/components/exams/ExamsHub'
import { getCurrentUser, canPerformAny } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'

export default function ExamsPage() {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    const user = getCurrentUser()
    if (!user) {
      router.replace('/login')
      return
    }
    const ok = canPerformAny(
      PERMISSIONS.EXAMS_VIEW,
      PERMISSIONS.EXAMS_MARKS,
      PERMISSIONS.EXAMS_MANAGE,
      PERMISSIONS.EXAMS_SESSION_CREATE,
      PERMISSIONS.EXAMS_PAPER_CREATE,
      PERMISSIONS.EXAMS_DATESHEET_PUBLISH,
      PERMISSIONS.EXAMS_RESULTS_PUBLISH
    )
    setAllowed(ok)
    setReady(true)
  }, [router])

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-600">
        Loading exams…
      </div>
    )
  }

  if (!allowed) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          You do not have permission to view examinations.
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <ExamsHub />
    </div>
  )
}
