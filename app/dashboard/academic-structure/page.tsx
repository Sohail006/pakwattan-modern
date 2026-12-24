'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { getCurrentUser, canPerformAny } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'
import AcademicStructureHub from '@/components/academic-structure/AcademicStructureHub'

export default function AcademicStructurePage() {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [denied, setDenied] = useState(false)

  useEffect(() => {
    if (!getCurrentUser()) {
      router.replace('/login')
      return
    }
    const ok = canPerformAny(
      PERMISSIONS.COURSES_VIEW,
      PERMISSIONS.COURSES_MANAGE,
      PERMISSIONS.COURSES_CREATE,
      PERMISSIONS.COURSES_UPDATE,
      PERMISSIONS.COURSES_DELETE,
      PERMISSIONS.SECTIONS_VIEW,
      PERMISSIONS.SECTIONS_MANAGE,
      PERMISSIONS.SECTIONS_CREATE,
      PERMISSIONS.CAMPUSES_VIEW,
      PERMISSIONS.CAMPUSES_MANAGE,
      PERMISSIONS.CAMPUSES_CREATE,
      PERMISSIONS.GRADES_CREATE,
      PERMISSIONS.SESSIONS_CREATE
    )
    if (!ok) {
      setDenied(true)
      setReady(true)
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

  if (denied) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-gray-700">
        You do not have permission to manage academic structure.
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <AcademicStructureHub />
    </div>
  )
}
