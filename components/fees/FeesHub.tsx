'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { getCampuses, type Campus } from '@/lib/api/campuses'
import { getGrades, type Grade } from '@/lib/api/grades'
import { getSections, type Section } from '@/lib/api/sections'
import { getCurrentSession, getSessions, type Session } from '@/lib/api/sessions'
import {
  createFeeHead,
  createFeeStructure,
  deleteFeeHead,
  deleteFeeStructure,
  FEE_METHODS,
  FEE_STATUS,
  generateChallans,
  getFeeSettings,
  listChallans,
  listFeeHeads,
  listFeeStructures,
  lookupInvoice,
  putFeeSettings,
  todayCollections,
  updateFeeStructure,
  verifyPayment,
  type FeeHead,
  type FeeInvoice,
  type FeePayment,
  type FeeSetting,
  type FeeStructure,
} from '@/lib/api/fees'
import { canPerform } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'

type Tab = 'heads' | 'structures' | 'settings' | 'generate' | 'verify' | 'today' | 'concessions'

function money(n: number) {
  return `Rs ${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}

export default function FeesHub() {
  const [tab, setTab] = useState<Tab>('heads')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const [campuses, setCampuses] = useState<Campus[]>([])
  const [grades, setGrades] = useState<Grade[]>([])
  const [sections, setSections] = useState<Section[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [campusId, setCampusId] = useState<number | ''>('')
  const [sessionId, setSessionId] = useState<number | ''>('')
  const [gradeId, setGradeId] = useState<number | ''>('')

  const [heads, setHeads] = useState<FeeHead[]>([])
  const [structures, setStructures] = useState<FeeStructure[]>([])
  const [settings, setSettings] = useState<FeeSetting | null>(null)
  const [challans, setChallans] = useState<FeeInvoice[]>([])
  const [today, setToday] = useState<FeePayment[]>([])

  const [newHeadName, setNewHeadName] = useState('')
  const [newHeadCode, setNewHeadCode] = useState('')
  const [structHeadId, setStructHeadId] = useState<number | ''>('')
  const [structAmount, setStructAmount] = useState('')
  const [genPeriodId, setGenPeriodId] = useState<number | ''>('')
  const [genHeadIds, setGenHeadIds] = useState<number[]>([])
  const [genSectionId, setGenSectionId] = useState<number | ''>('')
  const [lookupNo, setLookupNo] = useState('')
  const [lookupInv, setLookupInv] = useState<FeeInvoice | null>(null)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState(4)
  const [payLate, setPayLate] = useState(false)

  const canViewFees = canPerform(PERMISSIONS.FEES_VIEW) || canPerform(PERMISSIONS.FEES_MANAGE)
  const canHeads = canPerform(PERMISSIONS.FEES_HEADS)
  const canStructures = canPerform(PERMISSIONS.FEES_STRUCTURES)
  const canFeeSettings = canPerform(PERMISSIONS.FEES_SETTINGS)
  const canGenerate = canPerform(PERMISSIONS.FEES_GENERATE)
  const canVerifyPay = canPerform(PERMISSIONS.FEES_VERIFY) || canPerform(PERMISSIONS.FEES_COLLECT)
  const canConcessions = canPerform(PERMISSIONS.FEES_CONCESSIONS)

  const tabs: { id: Tab; label: string }[] = useMemo(
    () =>
      [
        { id: 'heads' as const, label: 'Fee heads', show: canViewFees || canHeads },
        { id: 'structures' as const, label: 'Structures', show: canViewFees || canStructures },
        { id: 'settings' as const, label: 'Settings', show: canViewFees || canFeeSettings },
        { id: 'generate' as const, label: 'Generate', show: canGenerate },
        { id: 'verify' as const, label: 'Verify pay', show: canVerifyPay },
        { id: 'today' as const, label: 'Today', show: canVerifyPay || canViewFees },
        { id: 'concessions' as const, label: 'Concessions', show: canConcessions || canViewFees },
      ].filter((item) => item.show),
    [canViewFees, canHeads, canStructures, canFeeSettings, canGenerate, canVerifyPay, canConcessions]
  )

  useEffect(() => {
    if (tabs.length > 0 && !tabs.some((item) => item.id === tab)) {
      setTab(tabs[0].id)
    }
  }, [tabs, tab])

  const [concessionTitle, setConcessionTitle] = useState('Sibling discount')
  const [concessionValue, setConcessionValue] = useState('10')
  const [concessionType, setConcessionType] = useState(1)
  const [concessionStudentIds, setConcessionStudentIds] = useState('')
  const [concessions, setConcessions] = useState<
    { id: number; title: string; concessionType: number; value: number; studentIdsCsv: string }[]
  >([])

  useEffect(() => {
    ;(async () => {
      try {
        const [c, g, s, sess, current] = await Promise.all([
          getCampuses(true),
          getGrades(true),
          getSections(true),
          getSessions(true),
          getCurrentSession().catch(() => null),
        ])
        setCampuses(c.filter((x) => x.isActive))
        setGrades(g.filter((x) => x.isActive))
        setSections(s.filter((x) => x.isActive))
        setSessions(sess.filter((x) => x.isActive))
        if (c[0]) setCampusId(c[0].id)
        const sid = current?.id ?? sess.find((x) => x.isCurrent)?.id ?? sess[0]?.id
        if (sid) setSessionId(sid)
        if (g[0]) setGradeId(g[0].id)
      } catch (e) {
        setError((e as Error).message)
      }
    })()
  }, [])

  const refreshHeads = useCallback(async () => {
    setHeads(await listFeeHeads())
  }, [])

  const refreshStructures = useCallback(async () => {
    if (!campusId || !sessionId) return
    setStructures(await listFeeStructures(Number(campusId), Number(sessionId), gradeId ? Number(gradeId) : undefined))
  }, [campusId, sessionId, gradeId])

  const refreshSettings = useCallback(async () => {
    if (!campusId || !sessionId) return
    setSettings(await getFeeSettings(Number(campusId), Number(sessionId)))
  }, [campusId, sessionId])

  const refreshChallans = useCallback(async () => {
    if (!campusId) return
    setChallans(
      await listChallans({
        campusId: Number(campusId),
        sessionId: sessionId ? Number(sessionId) : undefined,
        gradeId: gradeId ? Number(gradeId) : undefined,
        feePeriodId: genPeriodId ? Number(genPeriodId) : undefined,
        take: 100,
      })
    )
  }, [campusId, sessionId, gradeId, genPeriodId])

  useEffect(() => {
    ;(async () => {
      try {
        setLoading(true)
        setError('')
        if (tab === 'heads') await refreshHeads()
        if (tab === 'structures') {
          await refreshHeads()
          await refreshStructures()
        }
        if (tab === 'settings' || tab === 'generate') {
          await refreshHeads()
          await refreshSettings()
        }
        if (tab === 'generate') await refreshChallans()
        if (tab === 'today') setToday(await todayCollections(campusId ? Number(campusId) : undefined))
        if (tab === 'concessions' && campusId && sessionId) {
          const { api } = await import('@/lib/api/client')
          const res = await api.get<{
            success: boolean
            data?: { id: number; title: string; concessionType: number; value: number; studentIdsCsv: string }[]
            error?: string
          }>(`/api/fees/concessions?campusId=${campusId}&sessionId=${sessionId}`)
          if (!res.success) throw new Error(res.error || 'Failed to load concessions')
          setConcessions(res.data || [])
        }
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    })()
  }, [tab, refreshHeads, refreshStructures, refreshSettings, refreshChallans, campusId, sessionId])

  const flash = (msg: string) => {
    setSuccess(msg)
    setError('')
    setTimeout(() => setSuccess(''), 4000)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Student fees</h1>
          <p className="mt-1 text-sm text-gray-600">
            School IQ fee flow adapted for Pak Wattan campuses: heads → structures → periods → challan →
            verify.
          </p>
        </div>
        <Link
          href="/dashboard/payments/reports"
          className="rounded-full bg-gray-100 px-4 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-200"
        >
          Outstanding / defaulters
        </Link>
      </div>

      <div className="grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-gray-700">Campus</span>
          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={campusId}
            onChange={(e) => setCampusId(e.target.value ? Number(e.target.value) : '')}
          >
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-gray-700">Session</span>
          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value ? Number(e.target.value) : '')}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium text-gray-700">Grade</span>
          <select
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={gradeId}
            onChange={(e) => setGradeId(e.target.value ? Number(e.target.value) : '')}
          >
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              tab === t.id ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
      )}
      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-gray-600">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : (
        <>
          {tab === 'heads' && (
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap gap-2">
                <input
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  placeholder="Name (e.g. Tuition)"
                  value={newHeadName}
                  onChange={(e) => setNewHeadName(e.target.value)}
                />
                <input
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  placeholder="Code (e.g. TUI)"
                  value={newHeadCode}
                  onChange={(e) => setNewHeadCode(e.target.value.toUpperCase())}
                />
                {canHeads && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
                  onClick={async () => {
                    try {
                      await createFeeHead({
                        name: newHeadName,
                        code: newHeadCode,
                        nature: 2,
                        oneTimePolicy: 2,
                        isMandatory: true,
                        order: heads.length + 1,
                        isActive: true,
                      })
                      setNewHeadName('')
                      setNewHeadCode('')
                      await refreshHeads()
                      flash('Fee head created.')
                    } catch (e) {
                      setError((e as Error).message)
                    }
                  }}
                >
                  <Plus className="h-4 w-4" /> Add
                </button>
                )}
              </div>
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-3 py-2">Name</th>
                    <th className="px-3 py-2">Code</th>
                    <th className="px-3 py-2">Nature</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {heads.map((h) => (
                    <tr key={h.id}>
                      <td className="px-3 py-2 font-medium">{h.name}</td>
                      <td className="px-3 py-2">{h.code}</td>
                      <td className="px-3 py-2">{h.nature === 1 ? 'One-time' : 'Recurring'}</td>
                      <td className="px-3 py-2 text-right">
                        {canHeads && (
                        <button
                          type="button"
                          className="text-rose-600 hover:text-rose-800"
                          onClick={async () => {
                            await deleteFeeHead(h.id)
                            await refreshHeads()
                            flash('Deleted.')
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'structures' && (
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap gap-2">
                <select
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  value={structHeadId}
                  onChange={(e) => setStructHeadId(e.target.value ? Number(e.target.value) : '')}
                >
                  <option value="">Fee head</option>
                  {heads.filter((h) => h.isActive).map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <input
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  placeholder="Amount"
                  value={structAmount}
                  onChange={(e) => setStructAmount(e.target.value)}
                />
                {canStructures && (
                <button
                  type="button"
                  className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
                  onClick={async () => {
                    if (!campusId || !sessionId || !gradeId || !structHeadId) return
                    try {
                      await createFeeStructure({
                        campusId: Number(campusId),
                        sessionId: Number(sessionId),
                        gradeId: Number(gradeId),
                        feeHeadId: Number(structHeadId),
                        amount: Number(structAmount),
                      })
                      setStructAmount('')
                      await refreshStructures()
                      flash('Structure saved.')
                    } catch (e) {
                      setError((e as Error).message)
                    }
                  }}
                >
                  Add amount
                </button>
                )}
              </div>
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-3 py-2">Grade</th>
                    <th className="px-3 py-2">Head</th>
                    <th className="px-3 py-2">Amount</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {structures.map((s) => (
                    <tr key={s.id}>
                      <td className="px-3 py-2">
                        {s.gradeName}
                        {s.sectionName ? ` / ${s.sectionName}` : ''}
                      </td>
                      <td className="px-3 py-2">{s.feeHeadName}</td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          className="w-28 rounded border px-2 py-1 text-sm"
                          defaultValue={s.amount}
                          onBlur={async (e) => {
                            const amount = Number(e.target.value)
                            if (!Number.isFinite(amount) || amount === s.amount) return
                            try {
                              await updateFeeStructure(s.id, {
                                campusId: s.campusId,
                                sessionId: s.sessionId,
                                gradeId: s.gradeId,
                                sectionId: s.sectionId,
                                feeHeadId: s.feeHeadId,
                                amount,
                                isActive: s.isActive,
                              })
                              await refreshStructures()
                              flash('Amount updated.')
                            } catch (err) {
                              setError((err as Error).message)
                            }
                          }}
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        {canStructures && (
                        <button
                          type="button"
                          className="text-rose-600"
                          onClick={async () => {
                            await deleteFeeStructure(s.id)
                            await refreshStructures()
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'settings' && settings && (
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="text-sm">
                  Due day of month
                  <input
                    type="number"
                    min={1}
                    max={28}
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    value={settings.dueDayOfMonth}
                    onChange={(e) =>
                      setSettings({ ...settings, dueDayOfMonth: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="text-sm">
                  Grace days
                  <input
                    type="number"
                    min={0}
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    value={settings.graceDays}
                    onChange={(e) => setSettings({ ...settings, graceDays: Number(e.target.value) })}
                  />
                </label>
                <label className="text-sm">
                  Invoice prefix
                  <input
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    value={settings.invoicePrefix}
                    onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
                  />
                </label>
                <label className="text-sm">
                  Late fine type
                  <select
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    value={settings.lateFineType}
                    onChange={(e) =>
                      setSettings({ ...settings, lateFineType: Number(e.target.value) })
                    }
                  >
                    <option value={0}>None</option>
                    <option value={1}>Fixed</option>
                    <option value={2}>Percentage</option>
                    <option value={3}>Per day</option>
                  </select>
                </label>
                <label className="text-sm">
                  Fixed late fine
                  <input
                    type="number"
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    value={settings.lateFineFixedAmount}
                    onChange={(e) =>
                      setSettings({ ...settings, lateFineFixedAmount: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="text-sm sm:col-span-2">
                  Bank account
                  <input
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    value={settings.bankAccountNumber ?? ''}
                    onChange={(e) =>
                      setSettings({ ...settings, bankAccountNumber: e.target.value })
                    }
                    placeholder="Account number"
                  />
                </label>
              </div>
              {canFeeSettings && (
              <button
                type="button"
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
                onClick={async () => {
                  try {
                    const saved = await putFeeSettings({
                      ...settings,
                      campusId: Number(campusId),
                      sessionId: Number(sessionId),
                      rebuildPeriods: true,
                    })
                    setSettings(saved)
                    flash('Settings saved and periods rebuilt.')
                  } catch (e) {
                    setError((e as Error).message)
                  }
                }}
              >
                Save settings
              </button>
              )}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-gray-800">Periods</h3>
                <div className="flex flex-wrap gap-2">
                  {settings.periods.map((p) => (
                    <span
                      key={p.id}
                      className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700"
                    >
                      {p.name} · due {new Date(p.dueDate).toLocaleDateString()}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'generate' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="text-sm">
                    Period
                    <select
                      className="mt-1 w-full rounded-lg border px-3 py-2"
                      value={genPeriodId}
                      onChange={(e) => setGenPeriodId(e.target.value ? Number(e.target.value) : '')}
                    >
                      <option value="">Select</option>
                      {(settings?.periods ?? []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm">
                    Section (optional)
                    <select
                      className="mt-1 w-full rounded-lg border px-3 py-2"
                      value={genSectionId}
                      onChange={(e) => setGenSectionId(e.target.value ? Number(e.target.value) : '')}
                    >
                      <option value="">All sections</option>
                      {sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {heads
                    .filter((h) => h.isActive)
                    .map((h) => {
                      const on = genHeadIds.includes(h.id)
                      return (
                        <button
                          key={h.id}
                          type="button"
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            on ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700'
                          }`}
                          onClick={() =>
                            setGenHeadIds((prev) =>
                              on ? prev.filter((x) => x !== h.id) : [...prev, h.id]
                            )
                          }
                        >
                          {h.name}
                        </button>
                      )
                    })}
                </div>
                {canGenerate && (
                <button
                  type="button"
                  className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
                  onClick={async () => {
                    if (!campusId || !sessionId || !gradeId || !genPeriodId || genHeadIds.length === 0)
                      return
                    try {
                      const res = await generateChallans({
                        campusId: Number(campusId),
                        sessionId: Number(sessionId),
                        gradeId: Number(gradeId),
                        sectionId: genSectionId ? Number(genSectionId) : null,
                        feePeriodId: Number(genPeriodId),
                        feeHeadIds: genHeadIds,
                        regenerateUnpaid: false,
                      })
                      flash(res.message)
                      await refreshChallans()
                    } catch (e) {
                      setError((e as Error).message)
                    }
                  }}
                >
                  Generate challans
                </button>
                )}
              </div>
              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                    <tr>
                      <th className="px-3 py-2">Invoice</th>
                      <th className="px-3 py-2">Student</th>
                      <th className="px-3 py-2">Period</th>
                      <th className="px-3 py-2">Total</th>
                      <th className="px-3 py-2">Balance</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {challans.map((c) => (
                      <tr key={c.id}>
                        <td className="px-3 py-2 font-mono text-xs">
                          <a
                            className="text-emerald-700 hover:underline"
                            href={`/dashboard/payments/challan/${c.id}`}
                          >
                            {c.invoiceNumber}
                          </a>
                        </td>
                        <td className="px-3 py-2">{c.studentNameSnapshot}</td>
                        <td className="px-3 py-2">{c.periodNameSnapshot}</td>
                        <td className="px-3 py-2">{money(c.totalAmount)}</td>
                        <td className="px-3 py-2">{money(c.balanceAmount)}</td>
                        <td className="px-3 py-2">{FEE_STATUS[c.status] ?? c.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'verify' && (
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap gap-2">
                <input
                  className="rounded-lg border px-3 py-2 text-sm font-mono"
                  placeholder="Invoice number"
                  value={lookupNo}
                  onChange={(e) => setLookupNo(e.target.value)}
                />
                <button
                  type="button"
                  className="rounded-lg bg-gray-800 px-3 py-2 text-sm text-white"
                  onClick={async () => {
                    try {
                      const inv = await lookupInvoice(lookupNo.trim())
                      setLookupInv(inv)
                      setPayAmount(String(inv.balanceAmount))
                    } catch (e) {
                      setLookupInv(null)
                      setError((e as Error).message)
                    }
                  }}
                >
                  Lookup
                </button>
              </div>
              {lookupInv && (
                <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-4">
                  <div className="text-sm">
                    <div className="font-semibold">{lookupInv.studentNameSnapshot}</div>
                    <div className="text-gray-600">
                      {lookupInv.gradeNameSnapshot} {lookupInv.sectionNameSnapshot} ·{' '}
                      {lookupInv.periodNameSnapshot}
                    </div>
                    <div className="mt-1">
                      Total {money(lookupInv.totalAmount)} · Balance {money(lookupInv.balanceAmount)} ·{' '}
                      {FEE_STATUS[lookupInv.status]}
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      type="number"
                      className="rounded-lg border px-3 py-2 text-sm"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                    />
                    <select
                      className="rounded-lg border px-3 py-2 text-sm"
                      value={payMethod}
                      onChange={(e) => setPayMethod(Number(e.target.value))}
                    >
                      {Object.entries(FEE_METHODS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={payLate}
                        onChange={(e) => setPayLate(e.target.checked)}
                      />
                      Mark late
                    </label>
                  </div>
                  {canVerifyPay && (
                  <button
                    type="button"
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
                    onClick={async () => {
                      try {
                        const paid = await verifyPayment({
                          invoiceNumber: lookupInv.invoiceNumber,
                          paymentMethod: payMethod,
                          amount: Number(payAmount),
                          paidDate: new Date().toISOString().slice(0, 10),
                          isLate: payLate,
                        })
                        flash(`Receipt ${paid.receiptNumber} saved.`)
                        const inv = await lookupInvoice(lookupInv.invoiceNumber)
                        setLookupInv(inv)
                      } catch (e) {
                        setError((e as Error).message)
                      }
                    }}
                  >
                    Verify payment
                  </button>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'today' && (
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-3 py-2">Receipt</th>
                    <th className="px-3 py-2">Invoice</th>
                    <th className="px-3 py-2">Student</th>
                    <th className="px-3 py-2">Method</th>
                    <th className="px-3 py-2">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {today.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-8 text-center text-gray-500">
                        No collections today.
                      </td>
                    </tr>
                  ) : (
                    today.map((p) => (
                      <tr key={p.id}>
                        <td className="px-3 py-2 font-mono text-xs">{p.receiptNumber}</td>
                        <td className="px-3 py-2 font-mono text-xs">{p.invoiceNumber}</td>
                        <td className="px-3 py-2">{p.studentName}</td>
                        <td className="px-3 py-2">{FEE_METHODS[p.paymentMethod]}</td>
                        <td className="px-3 py-2">{money(p.amount)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'concessions' && (
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-sm text-gray-600">
                Thin concessions applied at challan generate (percentage or fixed on fee-head gross).
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  className="rounded-lg border px-3 py-2 text-sm"
                  value={concessionTitle}
                  onChange={(e) => setConcessionTitle(e.target.value)}
                  placeholder="Title"
                />
                <select
                  className="rounded-lg border px-3 py-2 text-sm"
                  value={concessionType}
                  onChange={(e) => setConcessionType(Number(e.target.value))}
                >
                  <option value={1}>Percentage</option>
                  <option value={2}>Fixed amount</option>
                </select>
                <input
                  className="rounded-lg border px-3 py-2 text-sm"
                  value={concessionValue}
                  onChange={(e) => setConcessionValue(e.target.value)}
                  placeholder="Value"
                />
                <input
                  className="rounded-lg border px-3 py-2 text-sm"
                  value={concessionStudentIds}
                  onChange={(e) => setConcessionStudentIds(e.target.value)}
                  placeholder="Student IDs (1,2,3)"
                />
                {canConcessions && (
                <button
                  type="button"
                  className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
                  onClick={async () => {
                    if (!campusId || !sessionId) return
                    try {
                      const { api } = await import('@/lib/api/client')
                      const res = await api.post<{ success: boolean; error?: string }>(
                        '/api/fees/concessions',
                        {
                          campusId: Number(campusId),
                          sessionId: Number(sessionId),
                          title: concessionTitle,
                          concessionType,
                          value: Number(concessionValue),
                          studentIdsCsv: concessionStudentIds,
                        }
                      )
                      if (!res.success) throw new Error(res.error || 'Failed')
                      setConcessionStudentIds('')
                      flash('Concession saved.')
                      setTab('concessions')
                      const list = await api.get<{
                        success: boolean
                        data?: typeof concessions
                      }>(`/api/fees/concessions?campusId=${campusId}&sessionId=${sessionId}`)
                      setConcessions(list.data || [])
                    } catch (e) {
                      setError((e as Error).message)
                    }
                  }}
                >
                  Add
                </button>
                )}
              </div>
              <ul className="space-y-2 text-sm">
                {concessions.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2"
                  >
                    <span>
                      {c.title} · {c.concessionType === 1 ? `${c.value}%` : money(c.value)} ·
                      students {c.studentIdsCsv}
                    </span>
                    {canConcessions && (
                    <button
                      type="button"
                      className="text-rose-600"
                      onClick={async () => {
                        const { api } = await import('@/lib/api/client')
                        await api.delete(`/api/fees/concessions/${c.id}`)
                        setConcessions((prev) => prev.filter((x) => x.id !== c.id))
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}
