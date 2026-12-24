/** Legacy general permissions still unlock their action permissions. */
export const PERMISSION_BUNDLES: Record<string, string[]> = {
  'users.update': ['users.reset_password'],
  'photo_gallery.manage': ['photo_gallery.create', 'photo_gallery.update', 'photo_gallery.delete'],
  'notifications.manage': ['notifications.create', 'notifications.update', 'notifications.delete'],
  'courses.manage': [
    'courses.create',
    'courses.update',
    'courses.delete',
    'grades.create',
    'grades.update',
    'grades.delete',
    'sessions.create',
    'sessions.update',
    'sessions.delete',
  ],
  'sections.manage': ['sections.create', 'sections.update', 'sections.delete'],
  'payments.manage': ['payments.create', 'payments.update', 'payments.delete'],
  'fees.manage': [
    'fees.heads',
    'fees.structures',
    'fees.settings',
    'fees.generate',
    'fees.verify',
    'fees.concessions',
  ],
  'fees.collect': ['fees.verify'],
  'attendance.reports': ['attendance.reports.export'],
  'exams.manage': [
    'exams.session.create',
    'exams.paper.create',
    'exams.datesheet.publish',
    'exams.results.publish',
    'exams.settings',
  ],
  'faculty.manage': [
    'faculty.verify',
    'faculty.reject',
    'faculty.activate',
    'faculty.campus_access',
    'faculty.delete',
    'faculty.export',
  ],
  'talent_hunt.manage': ['talent_hunt.update', 'talent_hunt.delete', 'talent_hunt.export'],
  'campuses.manage': ['campuses.create', 'campuses.update', 'campuses.delete'],
  'admissions.manage': ['admissions.update', 'admissions.delete'],
  'registrations.manage': ['registrations.update', 'registrations.reject', 'registrations.delete'],
  'settings.manage': ['settings.update'],
  'permissions.manage': ['permissions.create', 'permissions.update', 'permissions.delete'],
  'attendance.manage': [
    'attendance.settings',
    'attendance.campus.create',
    'attendance.campus.update',
    'attendance.campus.delete',
    'attendance.group.manage',
    'attendance.staff.assign',
    'attendance.staff.transfer',
    'attendance.staff.remove',
    'attendance.staff.clear_device',
    'attendance.calendar.manage',
  ],
  'attendance.verify': [
    'attendance.approve',
    'attendance.leave',
    'attendance.absent',
    'attendance.reject',
    'attendance.delete',
  ],
  'student_attendance.manage': [
    'student_attendance.settings',
    'student_attendance.calendar',
    'student_attendance.assign',
  ],
}

export function permissionGranted(granted: string[], permission: string): boolean {
  const set = new Set(granted.map((item) => item.toLowerCase()))
  const wanted = permission.toLowerCase()
  if (set.has(wanted)) return true
  return Object.entries(PERMISSION_BUNDLES).some(
    ([bundle, actions]) =>
      set.has(bundle.toLowerCase()) && actions.some((action) => action.toLowerCase() === wanted)
  )
}
