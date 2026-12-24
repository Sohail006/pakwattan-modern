'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Sidebar from '@/components/dashboard/Sidebar'
import DashboardHeader from '@/components/dashboard/DashboardHeader'
import { isAuthenticated, getCurrentUser, getUserRoles, PROFILE_UPDATED_EVENT } from '@/lib/api/auth'
import { pickDashboardPath } from '@/lib/roles'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [user, setUser] = useState<Record<string, unknown> | null>(null)
  const [roles, setRoles] = useState<string[]>([])
  const pathname = usePathname()

  useEffect(() => {
    setMounted(true)
    
    // Check authentication
    if (!isAuthenticated()) {
      window.location.href = '/login'
      return
    }

    // Get user info
    const currentUser = getCurrentUser()
    const userRoles = getUserRoles()
    
    if (!currentUser || userRoles.length === 0) {
      // User data not available, redirect to login
      window.location.href = '/login'
      return
    }
    
    setUser(currentUser)
    setRoles(userRoles)

    // Home dashboard segment from all roles (priority), not JWT role order
    const primaryRole =
      (pickDashboardPath(userRoles).split('/').pop() || 'admin').toLowerCase()
    const roleDashboardRoutes = ['admin', 'staff', 'teacher', 'student', 'parent']

    if (pathname) {
      const pathSegments = pathname.split('/').filter(Boolean)

      if (pathSegments.length >= 2 && pathSegments[0] === 'dashboard') {
        const accessedRole = pathSegments[1]?.toLowerCase()

        if (accessedRole && roleDashboardRoutes.includes(accessedRole) && accessedRole !== primaryRole) {
          const roleRoutes: Record<string, string> = {
            admin: '/dashboard/admin',
            staff: '/dashboard/staff',
            teacher: '/dashboard/teacher',
            student: '/dashboard/student',
            parent: '/dashboard/parent',
          }
          const expectedRoute = roleRoutes[primaryRole] || '/dashboard/admin'
          window.location.href = expectedRoute
          return
        }
      }
    }
  }, [pathname])

  useEffect(() => {
    const refreshUser = () => {
      const currentUser = getCurrentUser()
      if (currentUser) setUser(currentUser)
    }
    window.addEventListener(PROFILE_UPDATED_EVENT, refreshUser)
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, refreshUser)
  }, [])

  // Prevent hydration mismatch
  if (!mounted) {
    return null
  }

  // Redirect if not authenticated
  if (!isAuthenticated() || !user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-primary-50/30 to-amber-50/20">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        mobileOpen={mobileNavOpen}
        onMobileClose={() => setMobileNavOpen(false)}
        userRoles={roles}
        currentPath={pathname || ''}
      />
      
      {/* Main Content Area */}
      <div className={`
        transition-all duration-300 ease-in-out
        ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-16'}
        ml-0
      `}>
        {/* Top Header */}
        <DashboardHeader 
          user={user}
          onMenuClick={() => setMobileNavOpen((open) => !open)}
          mobileNavOpen={mobileNavOpen}
        />
        
        {/* Page Content */}
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}

