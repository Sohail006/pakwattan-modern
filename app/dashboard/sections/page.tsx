'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function SectionsPage() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/dashboard/academic-structure')
  }, [router])
  return null
}
