'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import FeesHub from '@/components/fees/FeesHub'
import { getCurrentUser, canPerformAny } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'

export default function PaymentsPage() {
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
      PERMISSIONS.FEES_VIEW,
      PERMISSIONS.FEES_MANAGE,
      PERMISSIONS.FEES_COLLECT,
      PERMISSIONS.FEES_HEADS,
      PERMISSIONS.FEES_STRUCTURES,
      PERMISSIONS.FEES_SETTINGS,
      PERMISSIONS.FEES_GENERATE,
      PERMISSIONS.FEES_VERIFY,
      PERMISSIONS.FEES_CONCESSIONS,
      PERMISSIONS.PAYMENTS_VIEW,
      PERMISSIONS.PAYMENTS_MANAGE
    )
    setAllowed(ok)
    setReady(true)
  }, [router])

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-600">
        Loading fees…
      </div>
    )
  }

  if (!allowed) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          You do not have permission to manage student fees.
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <FeesHub />
    </div>
  )
}
