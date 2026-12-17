import { api, ApiError } from './client'

export interface TeacherProfile {
  id: number
  name: string
  fatherName?: string
  email: string
  phone?: string | null
  campusId: number
  campusName?: string | null
  isActive: boolean
}

export async function getTeachers(campusId?: number, isActive?: boolean): Promise<TeacherProfile[]> {
  try {
    const q = new URLSearchParams()
    if (campusId) q.set('campusId', String(campusId))
    if (isActive !== undefined) q.set('isActive', String(isActive))
    const qs = q.toString()
    return await api.get<TeacherProfile[]>(`/api/teachers${qs ? `?${qs}` : ''}`)
  } catch (error) {
    const apiError = error as ApiError
    throw new Error(apiError.message || 'Unable to load teachers.')
  }
}

export async function createTeacher(data: {
  name: string
  fatherName: string
  email: string
  campusId: number
  phone?: string
  gender?: number
  dateOfBirth?: string
  joiningDate?: string
}): Promise<{ id: number }> {
  try {
    return await api.post<{ id: number }>('/api/teachers', {
      ...data,
      gender: data.gender === 1 ? 'Female' : data.gender === 2 ? 'Other' : 'Male',
      dateOfBirth: data.dateOfBirth ?? '1990-01-01',
      joiningDate: data.joiningDate ?? new Date().toISOString().slice(0, 10),
    })
  } catch (error) {
    const apiError = error as ApiError
    throw new Error(apiError.message || 'Unable to create teacher.')
  }
}
