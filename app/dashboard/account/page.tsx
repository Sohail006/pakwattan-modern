'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  KeyRound,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  User,
  Camera,
} from 'lucide-react'
import {
  changeMyPassword,
  getCurrentUser,
  getMyProfile,
  isAuthenticated,
  updateMyProfile,
  uploadMyProfileImage,
  applyProfileToStoredUser,
  type UserProfile,
} from '@/lib/api/auth'
import DashboardHero from '@/components/dashboard/DashboardHero'
import {
  maskPakistanPhoneNumber,
  validatePakistanPhoneNumber,
} from '@/lib/utils'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

function profileImageSrc(url?: string | null): string {
  if (!url) return ''
  if (url.startsWith('http') || url.startsWith('blob:') || url.startsWith('data:')) return url
  return url.startsWith('/') ? url : `/${url}`
}

export default function AccountPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [ready, setReady] = useState(false)
  const [userLabel, setUserLabel] = useState('')
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [name, setName] = useState('')
  const [fatherName, setFatherName] = useState('')
  const [mobile, setMobile] = useState('')
  const [whatsApp, setWhatsApp] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)
  const [imageSaving, setImageSaving] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const applyProfile = (next: UserProfile) => {
    setProfile(next)
    setName(next.name)
    setFatherName(next.fatherName)
    setMobile(next.mobile ? maskPakistanPhoneNumber(next.mobile) : '')
    setWhatsApp(next.whatsApp ? maskPakistanPhoneNumber(next.whatsApp) : '')
    setPreviewUrl(profileImageSrc(next.profileImageUrl))
    setUserLabel(next.name || next.email || 'Your account')
  }

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/login')
      return
    }
    const user = getCurrentUser()
    const firstName = typeof user?.firstName === 'string' ? user.firstName : ''
    const lastName = typeof user?.lastName === 'string' ? user.lastName : ''
    const email = typeof user?.email === 'string' ? user.email : ''
    const localName = [firstName, lastName].filter(Boolean).join(' ').trim()
    setUserLabel(localName || email || 'Your account')

    let cancelled = false
    getMyProfile()
      .then((loaded) => {
        if (!cancelled) {
          applyProfile(loaded)
          applyProfileToStoredUser(loaded)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setProfileError(err instanceof Error ? err.message : 'Unable to load your profile.')
        }
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })

    return () => {
      cancelled = true
    }
  }, [router])

  const onProfileSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setProfileError(null)
    setProfileSuccess(null)

    const trimmedName = name.trim()
    const trimmedFather = fatherName.trim()
    if (trimmedName.length < 2) {
      setProfileError('Enter your full name.')
      return
    }
    if (profile?.requireFatherName && trimmedFather.length < 2) {
      setProfileError('Enter your father name.')
      return
    }

    const mobileCheck = validatePakistanPhoneNumber(mobile, Boolean(profile?.requireMobile))
    if (!mobileCheck.valid) {
      setProfileError(mobileCheck.error || 'Enter a valid mobile number.')
      return
    }
    const whatsAppCheck = validatePakistanPhoneNumber(whatsApp, Boolean(profile?.requireWhatsApp))
    if (!whatsAppCheck.valid) {
      setProfileError(whatsAppCheck.error || 'Enter a valid WhatsApp number.')
      return
    }

    setProfileSaving(true)
    try {
      const saved = await updateMyProfile({
        name: trimmedName,
        fatherName: trimmedFather,
        mobile,
        whatsApp,
      })
      applyProfile(saved)
      setProfileSuccess('Profile updated successfully.')
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to update your profile.')
    } finally {
      setProfileSaving(false)
    }
  }

  const onImageSelected = async (file: File | undefined) => {
    if (!file) return
    setProfileError(null)
    setProfileSuccess(null)

    if (!ALLOWED_IMAGE_TYPES.includes(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setProfileError('Use a JPG, PNG, or WebP image.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setProfileError('Profile picture must be 5 MB or smaller.')
      return
    }

    const localPreview = URL.createObjectURL(file)
    setPreviewUrl(localPreview)
    setImageSaving(true)
    try {
      const saved = await uploadMyProfileImage(file)
      applyProfile(saved)
      setProfileSuccess('Profile picture updated successfully.')
    } catch (err) {
      setPreviewUrl(profileImageSrc(profile?.profileImageUrl))
      setProfileError(err instanceof Error ? err.message : 'Unable to upload your profile picture.')
    } finally {
      URL.revokeObjectURL(localPreview)
      setImageSaving(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const current = currentPassword
    const next = newPassword.trim()
    const confirm = confirmPassword.trim()

    if (!current) {
      setError('Enter your current password.')
      return
    }
    if (next.length < 6) {
      setError('New password must be at least 6 characters.')
      return
    }
    if (next !== confirm) {
      setError('New password and confirmation do not match.')
      return
    }
    if (current === next) {
      setError('New password must be different from your current password.')
      return
    }

    setSaving(true)
    try {
      const result = await changeMyPassword({
        currentPassword: current,
        newPassword: next,
      })
      setSuccess(result.message || 'Password changed successfully.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to change password. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <DashboardHero
        title="My profile"
        subtitle={`Update your details and login password for ${userLabel}.`}
      />

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="inline-flex rounded-xl bg-primary-50 p-2.5 text-primary-700">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-josefin text-lg font-bold text-gray-900">Personal details</h2>
            <p className="mt-1 text-sm text-gray-600">
              Update your name, father name, mobile, WhatsApp number, and profile picture.
            </p>
          </div>
        </div>

        {profileError && (
          <div
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{profileError}</span>
          </div>
        )}

        {profileSuccess && (
          <div
            className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900"
            role="status"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}

        <div className="mb-5 flex flex-col items-center gap-3 sm:flex-row sm:items-center">
          <div className="relative h-24 w-24 overflow-hidden rounded-full border border-gray-200 bg-gray-100">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt={name || 'Profile picture'} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-gray-400">
                <User className="h-10 w-10" />
              </div>
            )}
            {imageSaving && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <Loader2 className="h-6 w-6 animate-spin text-white" />
              </div>
            )}
          </div>
          <div className="text-center sm:text-left">
            <input
              ref={fileInputRef}
              id="profilePicture"
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              className="sr-only"
              onChange={(e) => onImageSelected(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={imageSaving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
            >
              <Camera className="h-4 w-4" />
              {previewUrl ? 'Change picture' : 'Upload picture'}
            </button>
            <p className="mt-2 text-xs text-gray-500">JPG, PNG, or WebP. Maximum 5 MB.</p>
          </div>
        </div>

        <form onSubmit={onProfileSubmit} className="space-y-4">
          <div>
            <label htmlFor="profileName" className="mb-1.5 block text-sm font-semibold text-gray-700">
              Name
            </label>
            <input
              id="profileName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              maxLength={150}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>

          <div>
            <label htmlFor="fatherName" className="mb-1.5 block text-sm font-semibold text-gray-700">
              Father name{profile?.requireFatherName ? '' : ' (optional)'}
            </label>
            <input
              id="fatherName"
              type="text"
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              autoComplete="off"
              maxLength={150}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-primary-500"
              required={Boolean(profile?.requireFatherName)}
            />
          </div>

          <div>
            <label htmlFor="mobile" className="mb-1.5 block text-sm font-semibold text-gray-700">
              Mobile{profile?.requireMobile ? '' : ' (optional)'}
            </label>
            <input
              id="mobile"
              type="tel"
              inputMode="numeric"
              value={mobile}
              onChange={(e) => setMobile(maskPakistanPhoneNumber(e.target.value))}
              autoComplete="tel"
              placeholder="03XX-XXXXXXX"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-primary-500"
              required={Boolean(profile?.requireMobile)}
            />
          </div>

          <div>
            <label htmlFor="whatsApp" className="mb-1.5 block text-sm font-semibold text-gray-700">
              WhatsApp number{profile?.requireWhatsApp ? '' : ' (optional)'}
            </label>
            <input
              id="whatsApp"
              type="tel"
              inputMode="numeric"
              value={whatsApp}
              onChange={(e) => setWhatsApp(maskPakistanPhoneNumber(e.target.value))}
              autoComplete="tel"
              placeholder="03XX-XXXXXXX"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-primary-500"
              required={Boolean(profile?.requireWhatsApp)}
            />
          </div>

          {profile?.email && (
            <p className="text-sm text-gray-600">
              Signed in as <span className="font-semibold text-gray-800">{profile.email}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={profileSaving}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary-700 px-4 text-sm font-bold text-white transition hover:bg-primary-800 disabled:opacity-60"
          >
            {profileSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <User className="h-4 w-4" />
                Save profile
              </>
            )}
          </button>
        </form>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="inline-flex rounded-xl bg-amber-50 p-2.5 text-amber-700">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-josefin text-lg font-bold text-gray-900">Change password</h2>
            <p className="mt-1 text-sm text-gray-600">
              Enter your current password, then choose a new one. Other devices will be signed out.
            </p>
          </div>
        </div>

        {error && (
          <div
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900"
            role="status"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="currentPassword" className="mb-1.5 block text-sm font-semibold text-gray-700">
              Current password
            </label>
            <input
              id="currentPassword"
              type={showPasswords ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>

          <div>
            <label htmlFor="newPassword" className="mb-1.5 block text-sm font-semibold text-gray-700">
              New password
            </label>
            <input
              id="newPassword"
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="At least 6 characters"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-primary-500"
              required
              minLength={6}
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold text-gray-700">
              Confirm new password
            </label>
            <input
              id="confirmPassword"
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Re-enter new password"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-transparent focus:ring-2 focus:ring-primary-500"
              required
              minLength={6}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showPasswords ? 'Hide passwords' : 'Show passwords'}
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary-700 px-4 text-sm font-bold text-white transition hover:bg-primary-800 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                Update password
              </>
            )}
          </button>
        </form>
      </section>
    </div>
  )
}
