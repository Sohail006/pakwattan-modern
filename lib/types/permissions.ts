// Permission Types and Definitions

export interface Permission {
  id: number;
  name: string; // e.g., "users.create"
  displayName: string; // e.g., "Create Users"
  category: string; // e.g., "Users", "Students", "News"
  description?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface RolePermission {
  id: number;
  roleName: string; // "Admin", "Staff", "Teacher", etc.
  permissionId: number;
  permission?: Permission;
  isGranted: boolean;
}

export interface UserPermission {
  id: number;
  userId: string;
  permissionId: number;
  permission?: Permission;
  isGranted: boolean;
  grantedBy?: string;
  grantedByUser?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  grantedAt: string;
}

export interface PermissionCategory {
  name: string;
  displayName: string;
  permissions: Permission[];
}

export interface AssignPermissionRequest {
  permissionId: number;
  isGranted: boolean;
}

export interface BulkAssignPermissionRequest {
  permissionIds: number[];
  isGranted: boolean;
}

// Permission Name Constants (for type safety)
export const PERMISSIONS = {
  // User Management
  USERS_VIEW: 'users.view',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',
  USERS_ACTIVATE: 'users.activate',
  USERS_DEACTIVATE: 'users.deactivate',
  USERS_ASSIGN_ROLE: 'users.assign_role',
  USERS_REMOVE_ROLE: 'users.remove_role',
  USERS_RESET_PASSWORD: 'users.reset_password',
  
  // Student Management
  STUDENTS_VIEW: 'students.view',
  STUDENTS_CREATE: 'students.create',
  STUDENTS_UPDATE: 'students.update',
  STUDENTS_DELETE: 'students.delete',
  STUDENTS_EXPORT: 'students.export',
  STUDENTS_IMPORT: 'students.import',
  
  // Guardian Management
  GUARDIANS_VIEW: 'guardians.view',
  GUARDIANS_CREATE: 'guardians.create',
  GUARDIANS_UPDATE: 'guardians.update',
  GUARDIANS_DELETE: 'guardians.delete',
  
  // Teacher Management
  TEACHERS_VIEW: 'teachers.view',
  TEACHERS_CREATE: 'teachers.create',
  TEACHERS_UPDATE: 'teachers.update',
  TEACHERS_DELETE: 'teachers.delete',
  
  // News Management
  NEWS_VIEW: 'news.view',
  NEWS_CREATE: 'news.create',
  NEWS_UPDATE: 'news.update',
  NEWS_DELETE: 'news.delete',
  NEWS_PUBLISH: 'news.publish',

  // Video Gallery
  VIDEO_GALLERY_VIEW: 'video_gallery.view',
  VIDEO_GALLERY_CREATE: 'video_gallery.create',
  VIDEO_GALLERY_UPDATE: 'video_gallery.update',
  VIDEO_GALLERY_DELETE: 'video_gallery.delete',

  // Photo Gallery
  PHOTO_GALLERY_VIEW: 'photo_gallery.view',
  PHOTO_GALLERY_MANAGE: 'photo_gallery.manage',
  PHOTO_GALLERY_CREATE: 'photo_gallery.create',
  PHOTO_GALLERY_UPDATE: 'photo_gallery.update',
  PHOTO_GALLERY_DELETE: 'photo_gallery.delete',
  
  // Events Management
  EVENTS_VIEW: 'events.view',
  EVENTS_CREATE: 'events.create',
  EVENTS_UPDATE: 'events.update',
  EVENTS_DELETE: 'events.delete',

  // Notifications
  NOTIFICATIONS_VIEW: 'notifications.view',
  NOTIFICATIONS_MANAGE: 'notifications.manage',
  NOTIFICATIONS_CREATE: 'notifications.create',
  NOTIFICATIONS_UPDATE: 'notifications.update',
  NOTIFICATIONS_DELETE: 'notifications.delete',

  // Courses & Grades
  COURSES_VIEW: 'courses.view',
  COURSES_MANAGE: 'courses.manage',
  COURSES_CREATE: 'courses.create',
  COURSES_UPDATE: 'courses.update',
  COURSES_DELETE: 'courses.delete',
  GRADES_CREATE: 'grades.create',
  GRADES_UPDATE: 'grades.update',
  GRADES_DELETE: 'grades.delete',
  SESSIONS_CREATE: 'sessions.create',
  SESSIONS_UPDATE: 'sessions.update',
  SESSIONS_DELETE: 'sessions.delete',

  // Sections
  SECTIONS_VIEW: 'sections.view',
  SECTIONS_MANAGE: 'sections.manage',
  SECTIONS_CREATE: 'sections.create',
  SECTIONS_UPDATE: 'sections.update',
  SECTIONS_DELETE: 'sections.delete',

  // Fees & Payments
  PAYMENTS_VIEW: 'payments.view',
  PAYMENTS_MANAGE: 'payments.manage',
  PAYMENTS_CREATE: 'payments.create',
  PAYMENTS_UPDATE: 'payments.update',
  PAYMENTS_DELETE: 'payments.delete',
  FEES_VIEW: 'fees.view',
  FEES_MANAGE: 'fees.manage',
  FEES_COLLECT: 'fees.collect',
  FEES_HEADS: 'fees.heads',
  FEES_STRUCTURES: 'fees.structures',
  FEES_SETTINGS: 'fees.settings',
  FEES_GENERATE: 'fees.generate',
  FEES_VERIFY: 'fees.verify',
  FEES_CONCESSIONS: 'fees.concessions',

  EXAMS_VIEW: 'exams.view',
  EXAMS_MANAGE: 'exams.manage',
  EXAMS_MARKS: 'exams.marks',
  EXAMS_SESSION_CREATE: 'exams.session.create',
  EXAMS_PAPER_CREATE: 'exams.paper.create',
  EXAMS_DATESHEET_PUBLISH: 'exams.datesheet.publish',
  EXAMS_RESULTS_PUBLISH: 'exams.results.publish',
  EXAMS_SETTINGS: 'exams.settings',

  // Pakians Faculty
  FACULTY_VIEW: 'faculty.view',
  FACULTY_MANAGE: 'faculty.manage',
  FACULTY_VERIFY: 'faculty.verify',
  FACULTY_REJECT: 'faculty.reject',
  FACULTY_ACTIVATE: 'faculty.activate',
  FACULTY_CAMPUS_ACCESS: 'faculty.campus_access',
  FACULTY_DELETE: 'faculty.delete',
  FACULTY_EXPORT: 'faculty.export',

  // Talent Hunt
  TALENT_HUNT_VIEW: 'talent_hunt.view',
  TALENT_HUNT_MANAGE: 'talent_hunt.manage',
  TALENT_HUNT_UPDATE: 'talent_hunt.update',
  TALENT_HUNT_DELETE: 'talent_hunt.delete',
  TALENT_HUNT_EXPORT: 'talent_hunt.export',

  // Campuses
  CAMPUSES_VIEW: 'campuses.view',
  CAMPUSES_MANAGE: 'campuses.manage',
  CAMPUSES_CREATE: 'campuses.create',
  CAMPUSES_UPDATE: 'campuses.update',
  CAMPUSES_DELETE: 'campuses.delete',
  
  // Admissions Management
  ADMISSIONS_VIEW: 'admissions.view',
  ADMISSIONS_MANAGE: 'admissions.manage',
  ADMISSIONS_APPROVE: 'admissions.approve',
  ADMISSIONS_REJECT: 'admissions.reject',
  ADMISSIONS_UPDATE: 'admissions.update',
  ADMISSIONS_DELETE: 'admissions.delete',
  
  // Registration Management
  REGISTRATIONS_VIEW: 'registrations.view',
  REGISTRATIONS_MANAGE: 'registrations.manage',
  REGISTRATIONS_APPROVE: 'registrations.approve',
  REGISTRATIONS_UPDATE: 'registrations.update',
  REGISTRATIONS_REJECT: 'registrations.reject',
  REGISTRATIONS_DELETE: 'registrations.delete',
  
  // Contact Messages
  CONTACTS_VIEW: 'contacts.view',
  CONTACTS_RESPOND: 'contacts.respond',
  CONTACTS_DELETE: 'contacts.delete',
  
  // Model Papers
  TEST_SYLLABUS_VIEW: 'test_syllabus.view',
  TEST_SYLLABUS_CREATE: 'test_syllabus.create',
  TEST_SYLLABUS_UPDATE: 'test_syllabus.update',
  TEST_SYLLABUS_DELETE: 'test_syllabus.delete',
  
  // Jobs Management
  JOBS_VIEW: 'jobs.view',
  JOBS_CREATE: 'jobs.create',
  JOBS_UPDATE: 'jobs.update',
  JOBS_DELETE: 'jobs.delete',
  JOBS_IMPORT: 'jobs.import',
  
  // Settings Management
  SETTINGS_VIEW: 'settings.view',
  SETTINGS_MANAGE: 'settings.manage',
  SETTINGS_UPDATE: 'settings.update',
  SETTINGS_ADMISSION: 'settings.admission',
  
  // Permissions Management (Admin only)
  PERMISSIONS_VIEW: 'permissions.view',
  PERMISSIONS_MANAGE: 'permissions.manage',
  PERMISSIONS_ASSIGN: 'permissions.assign',
  PERMISSIONS_CREATE: 'permissions.create',
  PERMISSIONS_UPDATE: 'permissions.update',
  PERMISSIONS_DELETE: 'permissions.delete',
  
  // Activity Logs
  ACTIVITY_LOGS_VIEW: 'activity_logs.view',
  
  // Reports
  REPORTS_VIEW: 'reports.view',
  REPORTS_GENERATE: 'reports.generate',
  REPORTS_EXPORT: 'reports.export',
  REPORTS_NO_ATTENDANCE: 'reports.no_attendance',
  REPORTS_ATTENDANCE_REGISTER: 'reports.attendance_register',

  // Staff Attendance (geo check-in — separate from student class attendance)
  ATTENDANCE_VIEW: 'attendance.view',
  ATTENDANCE_MARK: 'attendance.mark',
  ATTENDANCE_MANAGE: 'attendance.manage',
  ATTENDANCE_VERIFY: 'attendance.verify',
  ATTENDANCE_REPORTS: 'attendance.reports',
  ATTENDANCE_REPORTS_EXPORT: 'attendance.reports.export',
  ATTENDANCE_APPROVE: 'attendance.approve',
  ATTENDANCE_LEAVE: 'attendance.leave',
  ATTENDANCE_ABSENT: 'attendance.absent',
  ATTENDANCE_REJECT: 'attendance.reject',
  ATTENDANCE_DELETE: 'attendance.delete',
  ATTENDANCE_SETTINGS: 'attendance.settings',
  ATTENDANCE_CAMPUS_CREATE: 'attendance.campus.create',
  ATTENDANCE_CAMPUS_UPDATE: 'attendance.campus.update',
  ATTENDANCE_CAMPUS_DELETE: 'attendance.campus.delete',
  ATTENDANCE_GROUP_MANAGE: 'attendance.group.manage',
  ATTENDANCE_STAFF_ASSIGN: 'attendance.staff.assign',
  ATTENDANCE_STAFF_TRANSFER: 'attendance.staff.transfer',
  ATTENDANCE_STAFF_REMOVE: 'attendance.staff.remove',
  ATTENDANCE_STAFF_CLEAR_DEVICE: 'attendance.staff.clear_device',
  ATTENDANCE_CALENDAR_MANAGE: 'attendance.calendar.manage',

  // Student class attendance (School IQ rules; campus-scoped)
  STUDENT_ATTENDANCE_VIEW: 'student_attendance.view',
  STUDENT_ATTENDANCE_MARK: 'student_attendance.mark',
  STUDENT_ATTENDANCE_MANAGE: 'student_attendance.manage',
  STUDENT_ATTENDANCE_REPORTS: 'student_attendance.reports',
  STUDENT_ATTENDANCE_SETTINGS: 'student_attendance.settings',
  STUDENT_ATTENDANCE_CALENDAR: 'student_attendance.calendar',
  STUDENT_ATTENDANCE_ASSIGN: 'student_attendance.assign',
  
  // Dashboard Access
  STAFF_DASHBOARD_ACCESS: 'dashboard.staff',
  ADMIN_DASHBOARD_ACCESS: 'dashboard.admin',
  TEACHER_DASHBOARD_ACCESS: 'dashboard.teacher',
  STUDENT_DASHBOARD_ACCESS: 'dashboard.student',
  PARENT_DASHBOARD_ACCESS: 'dashboard.parent',
} as const;

export type PermissionName = typeof PERMISSIONS[keyof typeof PERMISSIONS];

// Permission Categories
export const PERMISSION_CATEGORIES = {
  USERS: 'Users',
  STUDENTS: 'Students',
  GUARDIANS: 'Guardians',
  TEACHERS: 'Teachers',
  NEWS: 'News',
  VIDEO_GALLERY: 'Video Gallery',
  PHOTO_GALLERY: 'Photo Gallery',
  EVENTS: 'Events',
  NOTIFICATIONS: 'Notifications',
  COURSES: 'Courses',
  SECTIONS: 'Sections',
  PAYMENTS: 'Payments',
  STUDENT_FEES: 'Student Fees',
  EXAMS: 'Exams',
  FACULTY: 'Pakians Faculty',
  TALENT_HUNT: 'Talent Hunt',
  CAMPUSES: 'Campuses',
  ADMISSIONS: 'Admissions',
  REGISTRATIONS: 'Registrations',
  CONTACTS: 'Contacts',
  TEST_SYLLABUS: 'Model Papers',
  JOBS: 'Jobs',
  SETTINGS: 'Settings',
  PERMISSIONS: 'Permissions',
  ACTIVITY_LOGS: 'Activity Logs',
  REPORTS: 'Reports',
  ATTENDANCE: 'Staff Attendance',
  STUDENT_ATTENDANCE: 'Student Attendance',
} as const;

