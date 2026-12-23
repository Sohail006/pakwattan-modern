'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { clearAuthStorage, getUserRoles, isAuthenticated } from '@/lib/api/auth'
import { pickDashboardPath } from '@/lib/roles'

export default function ConditionalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const isDashboardRoute = pathname?.startsWith('/dashboard')
  const isAuthPage =
    pathname?.startsWith('/login') ||
    pathname?.startsWith('/register') ||
    pathname?.startsWith('/forgot-password')

  useEffect(() => {
    // A signed-in staff member opening Login should return to work, not be signed out.
    if (!pathname?.startsWith('/login') || !isAuthenticated()) return

    const roles = getUserRoles()
    if (roles.length === 0) {
      clearAuthStorage()
      return
    }

    window.location.replace(pickDashboardPath(roles))
  }, [pathname])

  return (
    <>
      {/* Skip to main content link for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-primary-600 focus:text-white focus:rounded-lg focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
        aria-label="Skip to main content"
      >
        Skip to main content
      </a>
      {!isDashboardRoute && <Header />}
      <main
        id="main-content"
        className={
          isDashboardRoute
            ? 'min-h-screen'
            : [
                'min-h-screen overflow-x-hidden',
                // Match fixed public header (top bar + logo row ≈ 7.25–7.5rem on phones)
                'pt-[7.25rem] sm:pt-[7.5rem] lg:pt-28',
                // Room for sticky Apply Now on marketing pages (hidden on auth)
                isAuthPage ? 'pb-6 sm:pb-8' : 'pb-24 md:pb-8',
              ].join(' ')
        }
      >
        {children}
      </main>
      {!isDashboardRoute && <Footer />}
    </>
  )
}
