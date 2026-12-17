'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { getCurrentUser, canPerform, getUserRoles } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'
import { userHasAnyNormalizedRole } from '@/lib/roles'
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
    const roles = getUserRoles()
    const ok =
      canPerform(PERMISSIONS.COURSES_MANAGE, ['Admin', 'Staff']) ||
      canPerform(PERMISSIONS.SECTIONS_MANAGE, ['Admin', 'Staff']) ||
      canPerform(PERMISSIONS.CAMPUSES_MANAGE, ['Admin', 'Staff']) ||
      userHasAnyNormalizedRole(roles, 'admin', 'staff', 'managerialstaff')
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
