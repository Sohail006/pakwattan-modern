'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { canPerform, canPerformAny, getCurrentUser } from '@/lib/api/auth'
import { PERMISSIONS } from '@/lib/types/permissions'
import { getCampuses, type Campus } from '@/lib/api/campuses'
import { listExamSessions, type ExamSession } from '@/lib/api/exams'
import {
  createGradingItem,
  createRemarkRule,
  deleteGradingItem,
  deleteRemarkRule,
  getExaminationSettings,
  listGradingScheme,
  listRemarkRules,
  updateExaminationSettings,
  type ExamRemarkRule,
  type ExaminationSetting,
  type GradingSchemeItem,
} from '@/lib/api/examinationSettings'

type Tab = 'defaults' | 'grading' | 'remarks'

export default function ExaminationSettingsPage() {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('defaults')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [denied, setDenied] = useState(false)
  const canEditSettings = canPerformAny(PERMISSIONS.EXAMS_SETTINGS, PERMISSIONS.EXAMS_MANAGE)

  const [setting, setSetting] = useState<ExaminationSetting | null>(null)
  const [passPct, setPassPct] = useState('33')
  const [decimals, setDecimals] = useState('0')

  const [scheme, setScheme] = useState<GradingSchemeItem[]>([])
  const [grade, setGrade] = useState('A')
  const [minPct, setMinPct] = useState('80')
  const [maxPct, setMaxPct] = useState('100')
  const [gpa, setGpa] = useState('4')
  const [isPass, setIsPass] = useState(true)

  const [campuses, setCampuses] = useState<Campus[]>([])
  const [campusId, setCampusId] = useState<number | ''>('')
  const [examSessions, setExamSessions] = useState<ExamSession[]>([])
  const [rules, setRules] = useState<ExamRemarkRule[]>([])
  const [ruleSessionId, setRuleSessionId] = useState<number | ''>('')
  const [failedCount, setFailedCount] = useState('0')
  const [ruleMin, setRuleMin] = useState('0')
  const [ruleMax, setRuleMax] = useState('100')
  const [remarkText, setRemarkText] = useState('Excellent progress')

  useEffect(() => {
    if (!getCurrentUser()) {
      router.replace('/login')
      return
    }
    const allowed =
      canPerform(PERMISSIONS.EXAMS_SETTINGS) ||
      canPerform(PERMISSIONS.EXAMS_MANAGE) ||
      canPerform(PERMISSIONS.SETTINGS_VIEW)
    if (!allowed) {
      setDenied(true)
      setLoading(false)
      return
    }
    ;(async () => {
      try {
        const [s, g, c] = await Promise.all([
          getExaminationSettings(),
          listGradingScheme(),
          getCampuses(true),
        ])
        setSetting(s)
        setPassPct(String(s.defaultPassingPercentage))
        setDecimals(String(s.percentageDecimals))
        setScheme(g)
        setCampuses(c.filter((x) => x.isActive))
        if (c[0]) setCampusId(c[0].id)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    })()
  }, [router])

  useEffect(() => {
    if (!campusId) return
    ;(async () => {
      try {
        const sessions = await listExamSessions(Number(campusId))
        setExamSessions(sessions)
        const r = await listRemarkRules()
        setRules(r)
      } catch {
        /* ignore */
      }
    })()
  }, [campusId])

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    )
  }

  if (denied) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-gray-700">
        You do not have permission to manage examination settings.
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Examination settings</h1>
        <p className="text-sm text-gray-600">
          Default pass %, grading scheme, and class-teacher remark rules (School IQ → Pak Wattan).
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['defaults', 'Defaults'],
            ['grading', 'Grading scheme'],
            ['remarks', 'Remark rules'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              tab === id ? 'bg-emerald-700 text-white' : 'bg-gray-100'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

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

      {tab === 'defaults' && (
        <div className="space-y-3 rounded-2xl border bg-white p-4 shadow-sm">
          <label className="block text-sm">
            Default passing %
            <input
              type="number"
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={passPct}
              onChange={(e) => setPassPct(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            Percentage decimals (0–2)
            <input
              type="number"
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={decimals}
              onChange={(e) => setDecimals(e.target.value)}
            />
          </label>
          {canEditSettings && (
          <button
            type="button"
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
            onClick={async () => {
              try {
                setError('')
                const saved = await updateExaminationSettings({
                  defaultPassingPercentage: Number(passPct),
                  percentageDecimals: Number(decimals),
                })
                setSetting(saved)
                setSuccess('Defaults saved. New papers use this pass %.')
              } catch (e) {
                setError((e as Error).message)
              }
            }}
          >
            Save defaults
          </button>
          )}
          {setting && (
            <p className="text-xs text-gray-500">Active setting id: {setting.id || 'defaults (unsaved)'}</p>
          )}
        </div>
      )}

      {tab === 'grading' && (
        <div className="space-y-4 rounded-2xl border bg-white p-4 shadow-sm">
          <div className="flex flex-wrap gap-2">
            <input
              className="rounded-lg border px-3 py-2 text-sm"
              placeholder="Grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
            />
            <input
              type="number"
              className="w-24 rounded-lg border px-3 py-2 text-sm"
              placeholder="Min %"
              value={minPct}
              onChange={(e) => setMinPct(e.target.value)}
            />
            <input
              type="number"
              className="w-24 rounded-lg border px-3 py-2 text-sm"
              placeholder="Max %"
              value={maxPct}
              onChange={(e) => setMaxPct(e.target.value)}
            />
            <input
              type="number"
              className="w-20 rounded-lg border px-3 py-2 text-sm"
              placeholder="GPA"
              value={gpa}
              onChange={(e) => setGpa(e.target.value)}
            />
            <label className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={isPass} onChange={(e) => setIsPass(e.target.checked)} />
              Pass
            </label>
            {canEditSettings && (
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
              onClick={async () => {
                try {
                  await createGradingItem({
                    grade,
                    minPercentage: Number(minPct),
                    maxPercentage: Number(maxPct),
                    gradePoint: gpa === '' ? null : Number(gpa),
                    isPass,
                    sortOrder: scheme.length,
                  })
                  setScheme(await listGradingScheme())
                  setSuccess('Grade band added.')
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
                <th className="px-3 py-2">Grade</th>
                <th className="px-3 py-2">Range</th>
                <th className="px-3 py-2">GPA</th>
                <th className="px-3 py-2">Pass</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {scheme.map((s) => (
                <tr key={s.id}>
                  <td className="px-3 py-2 font-semibold">{s.grade}</td>
                  <td className="px-3 py-2">
                    {s.minPercentage}–{s.maxPercentage}%
                  </td>
                  <td className="px-3 py-2">{s.gradePoint ?? '—'}</td>
                  <td className="px-3 py-2">{s.isPass ? 'Yes' : 'No'}</td>
                  <td className="px-3 py-2 text-right">
                    {canEditSettings && (
                    <button
                      type="button"
                      className="text-rose-600"
                      onClick={async () => {
                        await deleteGradingItem(s.id)
                        setScheme(await listGradingScheme())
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

      {tab === 'remarks' && (
        <div className="space-y-4 rounded-2xl border bg-white p-4 shadow-sm">
          <select
            className="rounded-lg border px-3 py-2 text-sm"
            value={campusId}
            onChange={(e) => setCampusId(e.target.value ? Number(e.target.value) : '')}
          >
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-2">
            <select
              className="rounded-lg border px-3 py-2 text-sm"
              value={ruleSessionId}
              onChange={(e) => setRuleSessionId(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Exam session</option>
              {examSessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} · {s.gradeName}
                </option>
              ))}
            </select>
            <input
              type="number"
              className="w-28 rounded-lg border px-3 py-2 text-sm"
              placeholder="Failed subjects"
              value={failedCount}
              onChange={(e) => setFailedCount(e.target.value)}
            />
            <input
              type="number"
              className="w-24 rounded-lg border px-3 py-2 text-sm"
              placeholder="Min %"
              value={ruleMin}
              onChange={(e) => setRuleMin(e.target.value)}
            />
            <input
              type="number"
              className="w-24 rounded-lg border px-3 py-2 text-sm"
              placeholder="Max %"
              value={ruleMax}
              onChange={(e) => setRuleMax(e.target.value)}
            />
            <input
              className="min-w-[180px] flex-1 rounded-lg border px-3 py-2 text-sm"
              placeholder="Remark text"
              value={remarkText}
              onChange={(e) => setRemarkText(e.target.value)}
            />
            {canEditSettings && (
            <button
              type="button"
              className="rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white"
              onClick={async () => {
                if (!ruleSessionId) return
                try {
                  await createRemarkRule({
                    examSessionId: Number(ruleSessionId),
                    failedSubjectCount: Number(failedCount),
                    minPercentage: Number(ruleMin),
                    maxPercentage: Number(ruleMax),
                    remarkText,
                  })
                  setRules(await listRemarkRules())
                  setSuccess('Remark rule added.')
                } catch (e) {
                  setError((e as Error).message)
                }
              }}
            >
              Add rule
            </button>
            )}
          </div>
          <ul className="space-y-2 text-sm">
            {rules.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2"
              >
                <span>
                  {r.examSessionTitle} · fail≥{r.failedSubjectCount} · {r.minPercentage}–
                  {r.maxPercentage}% · {r.remarkText}
                </span>
                {canEditSettings && (
                <button
                  type="button"
                  className="text-rose-600"
                  onClick={async () => {
                    await deleteRemarkRule(r.id)
                    setRules(await listRemarkRules())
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
    </div>
  )
}
