'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { canPerform, getCurrentUser, getUserRoles } from '@/lib/api/auth'
import { userHasAnyNormalizedRole } from '@/lib/roles'
import { PERMISSIONS } from '@/lib/types/permissions'
import { getCampuses, type Campus } from '@/lib/api/campuses'
import { getGrades, type Grade } from '@/lib/api/grades'
import { getSections, type Section } from '@/lib/api/sections'
import {
  generateLoginCredentials,
  loginCredentialsAuditHistory,
  previewLoginCredentials,
  type LoginCredentialsAuditLog,
  type LoginCredentialsGenerateResponse,
  type LoginCredentialsUserType,
} from '@/lib/api/loginCredentials'

const USER_TYPES: { value: LoginCredentialsUserType; label: string }[] = [
  { value: 1, label: 'Student' },
  { value: 2, label: 'Parent' },
  { value: 3, label: 'Teacher' },
  { value: 4, label: 'Staff' },
]

export default function LoginCredentialsReportPage() {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [denied, setDenied] = useState(false)
  const [canReset, setCanReset] = useState(false)

  const [userType, setUserType] = useState<LoginCredentialsUserType>(1)
  const [campusId, setCampusId] = useState<number | ''>('')
  const [gradeId, setGradeId] = useState<number | ''>('')
  const [sectionId, setSectionId] = useState<number | ''>('')
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [activeOnly, setActiveOnly] = useState(true)
  const [mode, setMode] = useState<'view' | 'reset'>('view')

  const [campuses, setCampuses] = useState<Campus[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [sections, setSections] = useState<Section[]>([])

  const [previewCount, setPreviewCount] = useState<number | null>(null)
  const [result, setResult] = useState<LoginCredentialsGenerateResponse | null>(null)
  const [adminPassword, setAdminPassword] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)

  const [audit, setAudit] = useState<LoginCredentialsAuditLog[]>([])
  const [auditTotal, setAuditTotal] = useState(0)

  const filters = useMemo(
    () => ({
      userType,
      campusId: campusId === '' ? null : campusId,
      gradeId: gradeId === '' ? null : gradeId,
      sectionId: sectionId === '' ? null : sectionId,
      name: name.trim() || null,
      mobileNumber: mobile.trim() || null,
      activeOnly,
    }),
    [userType, campusId, gradeId, sectionId, name, mobile, activeOnly]
  )

  useEffect(() => {
    if (!getCurrentUser()) {
      router.replace('/login')
      return
    }
    const roles = getUserRoles()
    const allowed =
      canPerform(PERMISSIONS.REPORTS_VIEW, ['Admin', 'Staff', 'ManagerialStaff']) ||
      userHasAnyNormalizedRole(roles, 'admin', 'staff', 'managerialstaff')
    if (!allowed) {
      setDenied(true)
      setReady(true)
      return
    }
    setCanReset(userHasAnyNormalizedRole(roles, 'admin'))
    ;(async () => {
      const [c, g, s] = await Promise.all([
        getCampuses(true),
        getGrades(true),
        getSections(true),
      ])
      setCampuses(c.filter((x) => x.isActive))
      setGrades(g.filter((x) => x.isActive))
      setSections(s.filter((x) => x.isActive))
      setReady(true)
      try {
        const hist = await loginCredentialsAuditHistory(1, 10)
        setAudit(hist.items)
        setAuditTotal(hist.total)
      } catch {
        /* ignore */
      }
    })()
  }, [router])

  useEffect(() => {
    setPreviewCount(null)
    setResult(null)
    setError('')
    setSuccess('')
  }, [filters, mode])

  const runPreview = async () => {
    try {
      setBusy(true)
      setError('')
      const p = await previewLoginCredentials(filters)
      setPreviewCount(p.matchCount)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const runGenerate = async (reset: boolean) => {
    try {
      setBusy(true)
      setError('')
      const data = await generateLoginCredentials({
        filters,
        resetPassword: reset,
        adminPassword: reset ? adminPassword : undefined,
      })
      setResult(data)
      setSuccess(
        reset
          ? `Generated ${data.summary.total} row(s); reset ${data.summary.passwordsReset} password(s).`
          : `Generated ${data.summary.total} credential row(s).`
      )
      setConfirmOpen(false)
      setAdminPassword('')
      const hist = await loginCredentialsAuditHistory(1, 10)
      setAudit(hist.items)
      setAuditTotal(hist.total)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const downloadCsv = () => {
    if (!result) return
    const header = [
      'Serial',
      'Name',
      'FatherName',
      'Grade',
      'Section',
      'LinkedStudents',
      'Username',
      'Password',
    ]
    const lines = result.rows.map((r) =>
      [
        r.serial,
        r.name,
        r.fatherName || '',
        r.gradeName || '',
        r.sectionName || '',
        r.linkedStudents || '',
        r.username,
        r.password || '',
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    )
    const blob = new Blob([[header.join(','), ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `login-credentials-${USER_TYPES.find((u) => u.value === userType)?.label || 'users'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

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
        You do not have permission to view the login credentials report.
      </div>
    )
  }

  const showClassFilters = userType === 1 || userType === 2
  const showMobile = userType === 2 || userType === 3 || userType === 4

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Login credentials report</h1>
        <p className="text-sm text-gray-600">
          Preview and export portal usernames. Password reset (Admin only) sets a temporary password
          and requires your admin password.
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border bg-white p-4 shadow-sm sm:grid-cols-3">
        <label className="text-sm">
          User type
          <select
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={userType}
            onChange={(e) => setUserType(Number(e.target.value) as LoginCredentialsUserType)}
          >
            {USER_TYPES.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Campus
          <select
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={campusId}
            onChange={(e) => setCampusId(e.target.value ? Number(e.target.value) : '')}
          >
            <option value="">All</option>
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {showClassFilters && (
          <>
            <label className="text-sm">
              Grade
              <select
                className="mt-1 w-full rounded-lg border px-3 py-2"
                value={gradeId}
                onChange={(e) => setGradeId(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">All</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              Section
              <select
                className="mt-1 w-full rounded-lg border px-3 py-2"
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">All</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <label className="text-sm">
          Name
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {showMobile && (
          <label className="text-sm">
            Mobile
            <input
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
            />
          </label>
        )}
        <label className="inline-flex items-center gap-2 text-sm sm:mt-6">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
          />
          Active only
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 text-sm">
          <input
            type="radio"
            checked={mode === 'view'}
            onChange={() => setMode('view')}
          />
          View list
        </label>
        {canReset && (
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="radio"
              checked={mode === 'reset'}
              onChange={() => setMode('reset')}
            />
            Reset passwords
          </label>
        )}
        <button
          type="button"
          className="rounded-lg border px-3 py-2 text-sm"
          disabled={busy}
          onClick={() => void runPreview()}
        >
          Preview count
        </button>
        <button
          type="button"
          className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
          disabled={busy}
          onClick={() => {
            if (mode === 'reset') setConfirmOpen(true)
            else void runGenerate(false)
          }}
        >
          Generate
        </button>
        {result && (
          <button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={downloadCsv}>
            Download CSV
          </button>
        )}
      </div>

      {previewCount != null && (
        <p className="text-sm text-gray-700">
          Preview match count: <strong>{previewCount}</strong>
        </p>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </div>
      )}
      {busy && (
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Working…
        </div>
      )}

      {result && (
        <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Class</th>
                <th className="px-3 py-2">Username</th>
                <th className="px-3 py-2">Password</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {result.rows.map((r) => (
                <tr key={`${r.serial}-${r.userId}`}>
                  <td className="px-3 py-2">{r.serial}</td>
                  <td className="px-3 py-2">
                    <div className="font-medium">{r.name}</div>
                    {r.fatherName && <div className="text-xs text-gray-500">{r.fatherName}</div>}
                    {r.linkedStudents && (
                      <div className="text-xs text-gray-500">{r.linkedStudents}</div>
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {[r.gradeName, r.sectionName].filter(Boolean).join(' / ') || '—'}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{r.username}</td>
                  <td className="px-3 py-2 font-mono text-xs">{r.password || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="rounded-2xl border bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-gray-900">Audit history ({auditTotal})</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {audit.map((a) => (
            <li key={a.id} className="rounded-lg bg-gray-50 px-3 py-2">
              <div className="font-medium">
                {a.action === 'ResetPassword' ? 'Password reset' : 'Generate'} · {a.userType} ·{' '}
                {a.matchCount} rows
              </div>
              <div className="text-xs text-gray-600">
                {new Date(a.createdAt).toLocaleString()} · {a.performedByName}
                {a.passwordsReset ? ` · reset ${a.passwordsReset}` : ''}
              </div>
            </li>
          ))}
          {audit.length === 0 && <li className="text-gray-500">No audit entries yet.</li>}
        </ul>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-lg font-semibold">Confirm password reset</h3>
            <p className="mt-2 text-sm text-gray-600">
              This will reset passwords for matching accounts. Enter your admin password to continue.
            </p>
            <input
              type="password"
              className="mt-3 w-full rounded-lg border px-3 py-2 text-sm"
              placeholder="Admin password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg border px-3 py-1.5 text-sm"
                onClick={() => setConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-rose-700 px-3 py-1.5 text-sm font-semibold text-white"
                disabled={!adminPassword || busy}
                onClick={() => void runGenerate(true)}
              >
                Reset passwords
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
