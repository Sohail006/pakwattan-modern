// Authentication API endpoints and utilities
import { api, ApiError } from './client';
import { normalizeRoleName, userHasMenuRole } from '@/lib/roles';
import { permissionGranted } from '@/lib/permissions/bundles';

export interface LoginRequest {
  /** Username or email (API field name remains `email` for compatibility) */
  email: string
  password: string
  /** @deprecated Ignored by API — role is taken from the account */
  userType?: string
}

export interface GuardianInfo {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  whatsApp?: string;
  relation: string;
  address?: string;
  cnic?: string;
  occupation?: string;
  students?: StudentBasicInfo[];
}

export interface StudentBasicInfo {
  id: number;
  name: string;
  email: string;
  phone?: string;
}

export interface LoginResponse {
  token: string;
  refreshToken?: string;
  expiresIn: number;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
    profileImageUrl?: string;
    isActive: boolean;
  };
  guardian?: GuardianInfo; // If user is a guardian
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  userType?: string;
  dateOfBirth?: string;
}

export interface RegisterResponse {
  userId: string;
  email: string;
  message: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  token: string;
  expiresIn: number;
}

/**
 * Login with username/email and password. Role is returned from the account.
 */
export async function login(credentials: LoginRequest): Promise<LoginResponse> {
  try {
    const payload = {
      email: credentials.email.trim(),
      password: credentials.password,
    }

    const response = await api.post<LoginResponse>('/api/auth/login', payload)
    
    // Store token if login successful
    if (response.token) {
      api.setAuthToken(response.token);
      // Also store user info and guardian info from response for easy access
      if (typeof window !== 'undefined') {
        localStorage.setItem('user_info', JSON.stringify(response.user));
        if (response.refreshToken) {
          localStorage.setItem('refresh_token', response.refreshToken);
        }
        if (response.guardian) {
          localStorage.setItem('guardian_info', JSON.stringify(response.guardian));
        }
      }
    }
    
    return response;
  } catch (error) {
    // Check if it's an ApiError from the client
    if (error && typeof error === 'object' && 'message' in error) {
      const apiError = error as ApiError;
      const errorMessage = apiError.message || 'Unable to sign in. Please verify your email and password, then try again.';
      if (process.env.NODE_ENV === 'development') {
        console.error('[Auth] Login error:', errorMessage);
      }
      throw new Error(errorMessage);
    }
    // Handle other errors (network, etc.)
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Sign in failed. Please verify your credentials and try again.');
  }
}

/**
 * Register new user
 */
export async function register(data: RegisterRequest): Promise<RegisterResponse> {
  try {
    const response = await api.post<RegisterResponse>('/api/auth/register', data);
    return response;
  } catch (error) {
    const apiError = error as ApiError;
    throw new Error(apiError.message || 'Unable to complete registration. Please review all fields and try again. If the problem persists, contact support.');
  }
}

export interface UserProfile {
  name: string
  fatherName: string
  mobile: string
  whatsApp: string
  email: string
  profileImageUrl?: string | null
  requireFatherName: boolean
  requireMobile: boolean
  requireWhatsApp: boolean
}

export const PROFILE_UPDATED_EVENT = 'pakwattan-profile-updated'

function normalizeProfile(raw: Record<string, unknown>): UserProfile {
  return {
    name: String(raw.name ?? raw.Name ?? ''),
    fatherName: String(raw.fatherName ?? raw.FatherName ?? ''),
    mobile: String(raw.mobile ?? raw.Mobile ?? ''),
    whatsApp: String(raw.whatsApp ?? raw.WhatsApp ?? ''),
    email: String(raw.email ?? raw.Email ?? ''),
    profileImageUrl: (raw.profileImageUrl ?? raw.ProfileImageUrl ?? null) as string | null,
    requireFatherName: Boolean(raw.requireFatherName ?? raw.RequireFatherName),
    requireMobile: Boolean(raw.requireMobile ?? raw.RequireMobile),
    requireWhatsApp: Boolean(raw.requireWhatsApp ?? raw.RequireWhatsApp),
  }
}

/** Keep the signed-in header name and photo in sync after a profile save. */
export function applyProfileToStoredUser(profile: UserProfile): void {
  if (typeof window === 'undefined') return
  const current = getCurrentUser()
  if (!current) return

  const parts = profile.name.trim().split(/\s+/).filter(Boolean)
  const firstName = parts[0] || String(current.firstName ?? '')
  const lastName = parts.length > 1 ? parts.slice(1).join(' ') : ''

  localStorage.setItem(
    'user_info',
    JSON.stringify({
      ...current,
      firstName,
      lastName,
      profileImageUrl: profile.profileImageUrl || undefined,
    })
  )
  window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT))
}

export async function getMyProfile(): Promise<UserProfile> {
  try {
    const raw = await api.get<Record<string, unknown>>('/api/auth/profile')
    return normalizeProfile(raw)
  } catch (error) {
    const apiError = error as ApiError
    throw new Error(apiError.message || 'Unable to load your profile. Please try again.')
  }
}

export async function updateMyProfile(data: {
  name: string
  fatherName: string
  mobile: string
  whatsApp: string
}): Promise<UserProfile> {
  try {
    const raw = await api.put<Record<string, unknown>>('/api/auth/profile', {
      name: data.name,
      fatherName: data.fatherName,
      mobile: data.mobile,
      whatsApp: data.whatsApp,
    })
    const profile = normalizeProfile(raw)
    applyProfileToStoredUser(profile)
    return profile
  } catch (error) {
    const apiError = error as ApiError
    throw new Error(apiError.message || 'Unable to update your profile. Please try again.')
  }
}

export async function uploadMyProfileImage(file: File): Promise<UserProfile> {
  try {
    const formData = new FormData()
    formData.append('file', file)
    const raw = await api.postFormData<Record<string, unknown>>('/api/auth/profile-image', formData)
    const profile = normalizeProfile(raw)
    applyProfileToStoredUser(profile)
    return profile
  } catch (error) {
    const apiError = error as ApiError
    throw new Error(
      apiError.message ||
        'Unable to upload your profile picture. Use a JPG, PNG, or WebP image up to 5 MB.'
    )
  }
}

/**
 * Change password for the currently signed-in user
 */
export async function changeMyPassword(data: {
  currentPassword: string
  newPassword: string
}): Promise<{ message: string }> {
  try {
    return await api.post<{ message: string }>('/api/auth/change-password', {
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    })
  } catch (error) {
    const apiError = error as ApiError
    throw new Error(
      apiError.message ||
        'Unable to change password. Check your current password and try again.'
    )
  }
}

export const SESSION_ENDED_NOTICE =
  'Please sign in again. Your previous session ended.';

/** Clear stored sign-in data without leaving the current page. */
export function clearAuthStorage(): void {
  api.removeAuthToken();
  if (typeof window !== 'undefined') {
    localStorage.removeItem('user_info');
    localStorage.removeItem('guardian_info');
    localStorage.removeItem('refresh_token');
  }
}

/**
 * Logout user (clear token)
 */
export function logout(): void {
  clearAuthStorage();
  if (typeof window !== 'undefined') {
    window.location.href = '/login';
  }
}

/** End an expired session and send the user to login with a clear message. */
export function redirectToLoginAfterSessionEnd(): void {
  clearAuthStorage();
  if (typeof window === 'undefined') return;
  sessionStorage.setItem('pakwattan_auth_notice', SESSION_ENDED_NOTICE);
  if (window.location.pathname.startsWith('/login')) {
    window.location.replace('/login?reason=session');
    return;
  }
  window.location.href = '/login?reason=session';
}

/**
 * Refresh authentication token
 */
export async function refreshToken(refreshTokenValue: string): Promise<LoginResponse> {
  try {
    const response = await api.post<LoginResponse>('/api/auth/refresh', { refreshToken: refreshTokenValue });
    
    if (response.token) {
      api.setAuthToken(response.token);
      // Store refresh token if provided
      if (response.refreshToken && typeof window !== 'undefined') {
        localStorage.setItem('refresh_token', response.refreshToken);
      }
      // Update user info if provided
      if (response.user && typeof window !== 'undefined') {
        localStorage.setItem('user_info', JSON.stringify(response.user));
        if (response.guardian) {
          localStorage.setItem('guardian_info', JSON.stringify(response.guardian));
        }
      }
    }
    
    return response;
  } catch (error) {
    const apiError = error as ApiError;
    throw new Error(apiError.message || 'Unable to refresh your session. Please sign in again to continue.');
  }
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem('auth_token');
}

/**
 * Get current user info from token (basic implementation)
 * For production, decode JWT or fetch from /api/auth/me endpoint
 * 
 * This function tries to get user info from:
 * 1. Stored user_info from login response (most reliable)
 * 2. JWT token payload (fallback)
 */
export function getCurrentUser(): Record<string, unknown> | null {
  if (typeof window === 'undefined') return null;
  
  // First, try to get user info from login response (most reliable)
  const storedUserInfo = localStorage.getItem('user_info');
  if (storedUserInfo) {
    try {
      const userInfo = JSON.parse(storedUserInfo);
      // Ensure it has roles array
      if (userInfo && typeof userInfo === 'object' && Array.isArray(userInfo.roles)) {
        return userInfo;
      }
    } catch {
      // Fall through to JWT decoding
    }
  }

  // Fallback: Decode JWT token
  const token = localStorage.getItem('auth_token');
  if (!token) return null;

  try {
    // Basic JWT decode (without verification - for client-side only)
    const payload = JSON.parse(atob(token.split('.')[1]));
    
    // Extract roles from JWT claims
    // ASP.NET Identity uses ClaimTypes.Role which maps to:
    // "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"
    const roleClaimType = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
    let roles: string[] = [];
    
    // Method 1: Check if roles exist as a simple array (if API adds them)
    if (payload.roles && Array.isArray(payload.roles)) {
      roles = payload.roles;
    }
    // Method 2: Check ASP.NET Identity claim type (single role)
    else if (payload[roleClaimType]) {
      const role = payload[roleClaimType];
      roles = Array.isArray(role) ? role : [role];
    }
    // Method 3: Check if role exists as simple 'role' key
    else if (payload.role) {
      roles = Array.isArray(payload.role) ? payload.role : [payload.role];
    }
    // Method 4: Extract all role-related claims (handle multiple roles)
    else {
      // Look for any key containing 'role' (case insensitive)
      Object.keys(payload).forEach(key => {
        const lowerKey = key.toLowerCase();
        if (lowerKey.includes('role') || lowerKey === 'role') {
          const roleValue = payload[key];
          if (typeof roleValue === 'string') {
            roles.push(roleValue);
          } else if (Array.isArray(roleValue)) {
            roles.push(...roleValue.filter(r => typeof r === 'string'));
          }
        }
      });
      
      // Also check for multiple claims with the same claim type (JWT standard)
      // Some JWT libraries handle multiple claims differently
      // Check all keys that might be role claims
      const allKeys = Object.keys(payload);
      allKeys.forEach(key => {
        if (key === roleClaimType || key.endsWith('/role')) {
          const value = payload[key];
          if (typeof value === 'string' && !roles.includes(value)) {
            roles.push(value);
          }
        }
      });
    }
    
    // Return payload with extracted roles
    return {
      ...payload,
      roles: roles.length > 0 ? roles : []
    };
  } catch {
    return null;
  }
}

/**
 * Get user roles from current user
 * Helper function to extract roles consistently
 */
export function getUserRoles(): string[] {
  const user = getCurrentUser();
  if (!user || typeof user !== 'object') return [];
  
  const roles = (user as Record<string, unknown>).roles;
  if (Array.isArray(roles)) {
    return roles.filter((r): r is string => typeof r === 'string');
  }
  
  return [];
}

/**
 * Get user permissions from current user
 * Helper function to extract permissions from JWT token
 */
export function getUserPermissions(): string[] {
  if (typeof window === 'undefined') return [];
  
  const token = localStorage.getItem('auth_token');
  if (!token) return [];
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    // JWT may emit permissions as a comma-joined string and/or repeated "permission" claims.
    const raw =
      payload.permissions ??
      payload.perm ??
      payload.permission ??
      payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/permission'];

    if (Array.isArray(raw)) {
      return raw.filter((p): p is string => typeof p === 'string' && p.length > 0);
    }
    if (typeof raw === 'string' && raw.trim()) {
      return raw.split(',').map((p) => p.trim()).filter(Boolean);
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Check if user has a specific permission
 * @param permission - Permission name (e.g., 'users.create')
 * @returns true if user has the permission
 */
export function hasPermission(permission: string): boolean {
  const permissions = getUserPermissions();
  const roles = getUserRoles();
  
  // Admin always has all permissions (system protection)
  if (roles.some((r) => normalizeRoleName(r) === 'admin')) {
    return true;
  }
  
  return permissionGranted(permissions, permission);
}

/**
 * Check if user has any of the specified permissions
 * @param permissions - Array of permission names
 * @returns true if user has at least one of the permissions
 */
export function hasAnyPermission(...permissions: string[]): boolean {
  const userPermissions = getUserPermissions();
  const roles = getUserRoles();
  
  if (roles.some((r) => normalizeRoleName(r) === 'admin')) {
    return true;
  }
  
  return permissions.some((p) => permissionGranted(userPermissions, p));
}

/**
 * Check if user has all of the specified permissions
 * @param permissions - Array of permission names
 * @returns true if user has all of the permissions
 */
export function hasAllPermissions(...permissions: string[]): boolean {
  const userPermissions = getUserPermissions();
  const roles = getUserRoles();
  
  if (roles.some((r) => normalizeRoleName(r) === 'admin')) {
    return true;
  }
  
  return permissions.every((p) => permissionGranted(userPermissions, p));
}

/**
 * Check if user can perform an action.
 * A provided permission is checked directly. Role is only used when no permission is given.
 */
export function canPerform(permission?: string, allowedRoles?: string[]): boolean {
  const roles = getUserRoles();
  
  if (roles.some((r) => normalizeRoleName(r) === 'admin')) {
    return true;
  }

  if (permission) {
    return hasPermission(permission);
  }
  
  if (allowedRoles && allowedRoles.some((allowed) => userHasMenuRole(roles, allowed))) {
    return true;
  }
  
  return false;
}

/** True when the user has at least one of the listed action permissions. */
export function canPerformAny(...permissions: string[]): boolean {
  const roles = getUserRoles();
  if (roles.some((r) => normalizeRoleName(r) === 'admin')) {
    return true;
  }
  return permissions.some((permission) => hasPermission(permission));
}

