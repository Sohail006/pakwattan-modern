'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bell, BookOpenCheck, ClipboardCheck, Wallet } from 'lucide-react'
import { getCurrentUser } from '@/lib/api/auth'
import DashboardHero from '@/components/dashboard/DashboardHero'
import DashboardKpiGrid, { type DashboardKpi } from '@/components/dashboard/DashboardKpiGrid'

export default function StudentDashboardPage() {
  const [name, setName] = useState('Student')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const user = getCurrentUser()
    if (user) {
      const first = String(user.firstName ?? '').trim()
      const last = String(user.lastName ?? '').trim()
      const email = String(user.email ?? '').trim()
      setName([first, last].filter(Boolean).join(' ') || email || 'Student')
    }
    setReady(true)
  }, [])

  const kpis: DashboardKpi[] = [
    {
      label: 'My fees',
      value: 'Open',
      href: '/dashboard/my-fees',
      icon: <Wallet className="h-5 w-5" />,
      hint: 'Challans & dues',
      loading: !ready,
    },
    {
      label: 'My results',
      value: 'Open',
      href: '/dashboard/my-results',
      icon: <BookOpenCheck className="h-5 w-5" />,
      hint: 'Published exam marks',
      loading: !ready,
    },
    {
      label: 'My attendance',
      value: 'Open',
      href: '/dashboard/my-attendance',
      icon: <ClipboardCheck className="h-5 w-5" />,
      hint: 'Monthly attendance',
      loading: !ready,
    },
    {
      label: 'Notifications',
      value: 'Open',
      href: '/dashboard/notifications',
      icon: <Bell className="h-5 w-5" />,
      hint: 'School notices',
      loading: !ready,
    },
  ]

  return (
    <div className="space-y-6">
      <DashboardHero
        title={`Welcome, ${name}`}
        subtitle="Fees, published results, and attendance for your account."
      >
        <Link
          href="/dashboard/my-fees"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary-700 px-3.5 py-2 text-sm font-semibold text-white"
        >
          <Wallet className="h-4 w-4" />
          View fees
        </Link>
      </DashboardHero>

      <DashboardKpiGrid items={kpis} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" />
    </div>
  )
}
