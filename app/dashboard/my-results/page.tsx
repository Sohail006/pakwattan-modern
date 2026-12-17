'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getCurrentUser } from '@/lib/api/auth'
import { api, ApiError } from '@/lib/api/client'

type Envelope<T> = { success: boolean; data?: T; error?: string }

type PaperResult = {
  id: number
  name: string
  courseName: string
  examDate: string
  totalMarks: number
  passingMarks: number
  marksObtained?: number | null
  grade?: string | null
  isMarksEntered: boolean
}

type SessionResult = {
  id: number
  title: string
  examType?: string | null
  papers: PaperResult[]
}

type PortalItem = {
  studentId: number
  studentName: string
  results: SessionResult[]
}

export default function MyResultsPage() {
  const router = useRouter()
  const [items, setItems] = useState<PortalItem[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const user = getCurrentUser()
    if (!user) {
      router.replace('/login')
      return
    }
    ;(async () => {
      try {
        const res = await api.get<Envelope<PortalItem[]>>('/api/exams/portal/my-results')
        if (!res.success) throw new Error(res.error || 'Failed to load results')
        setItems(res.data || [])
      } catch (e) {
        setError((e as ApiError).message || (e as Error).message)
      } finally {
        setLoading(false)
      }
    })()
  }, [router])

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My exam results</h1>
        <p className="text-sm text-gray-600">
          Only sessions with published results are shown (School IQ publish gate).
        </p>
      </div>
      {loading && <p className="text-sm text-gray-500">Loading…</p>}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}
      {!loading && items.length === 0 && !error && (
        <p className="text-sm text-gray-500">No published results yet.</p>
      )}
      {items.map((item) => (
        <div key={item.studentId} className="space-y-3">
          <h2 className="font-semibold text-gray-900">{item.studentName}</h2>
          {item.results.length === 0 && (
            <p className="text-sm text-gray-500">No published sessions for this student.</p>
          )}
          {item.results.map((session) => (
            <div
              key={session.id}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
            >
              <div className="border-b bg-gray-50 px-4 py-3">
                <div className="font-medium">{session.title}</div>
                {session.examType && (
                  <div className="text-xs text-gray-500">{session.examType}</div>
                )}
              </div>
              <table className="min-w-full text-sm">
                <thead className="text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-2">Subject</th>
                    <th className="px-4 py-2">Marks</th>
                    <th className="px-4 py-2">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {session.papers.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2">{p.name || p.courseName}</td>
                      <td className="px-4 py-2">
                        {p.isMarksEntered
                          ? `${p.marksObtained} / ${p.totalMarks}`
                          : '—'}
                      </td>
                      <td className="px-4 py-2">{p.grade || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
