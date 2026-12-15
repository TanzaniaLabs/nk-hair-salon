import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  SALON_NAME,
  type BraiderPhoto,
  type BraiderProfile,
  type SalonState,
  type ServiceItem,
} from '@/data/salon'
import {
  addBraiderPortfolioPhoto,
  braiderLogin,
  braiderLogout,
  deleteBraiderPortfolioPhoto,
  getBraiderSession,
  uploadMediaFile,
} from '@/lib/storage'

type BraiderPortalModalProps = {
  open: boolean
  braiders: BraiderProfile[]
  services: ServiceItem[]
  initialBraiderId: string
  onStateUpdated: (nextState: SalonState) => void
  onClose: () => void
}

export function BraiderPortalModal({
  open,
  braiders,
  services,
  initialBraiderId,
  onStateUpdated,
  onClose,
}: BraiderPortalModalProps) {
  const [selectedBraiderId, setSelectedBraiderId] = useState(initialBraiderId)
  const [pin, setPin] = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [checkingSession, setCheckingSession] = useState(false)

  const [caption, setCaption] = useState('')
  const [serviceTag, setServiceTag] = useState(services[0]?.name || 'Knotless Braids')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    setSelectedBraiderId(initialBraiderId)
    setAuthError(null)
    setStatusMsg(null)
    setSelectedFile(null)
    setPreviewUrl(null)
    setCheckingSession(true)
    getBraiderSession()
      .then((res) => setAuthenticated(res.authenticated))
      .finally(() => setCheckingSession(false))

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, initialBraiderId])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  if (!open) return null

  const activeBraider =
    braiders.find((b) => b.id === selectedBraiderId) ?? braiders[0]

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAuthError(null)
    try {
      await braiderLogin(selectedBraiderId, pin)
      setAuthenticated(true)
      setPin('')
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid stylist PIN')
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedFile || !activeBraider) return
    setUploading(true)
    setStatusMsg(null)
    setAuthError(null)
    try {
      const uploaded = await uploadMediaFile(selectedFile)
      const photo: BraiderPhoto = {
        id: `bp_${Date.now().toString(36)}`,
        url: uploaded.url,
        mediaId: uploaded.id,
        caption: caption.trim() || `${serviceTag} by ${activeBraider.name}`,
        serviceTag,
        createdAt: new Date().toISOString(),
      }
      const nextState = await addBraiderPortfolioPhoto(activeBraider.id, photo)
      onStateUpdated(nextState)
      setCaption('')
      setSelectedFile(null)
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
      setStatusMsg('Picture posted to your profile!')
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to upload photo')
    } finally {
      setUploading(false)
    }
  }

  const handleDeletePhoto = async (photo: BraiderPhoto) => {
    if (!activeBraider) return
    const nextState = await deleteBraiderPortfolioPhoto(activeBraider.id, photo.id, photo.mediaId)
    onStateUpdated(nextState)
    setStatusMsg('Photo removed from profile')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="braider-portal-title"
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] bg-white p-6 shadow-2xl sm:my-8 sm:rounded-[2rem] md:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9a533e]">
              {SALON_NAME} · Stylist Portal
            </p>
            <h2 id="braider-portal-title" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Post work to profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stylist portal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-black/60 hover:text-black"
          >
            ✕
          </button>
        </div>

        {checkingSession ? (
          <p className="py-8 text-center text-xs text-black/50">Checking stylist access...</p>
        ) : !authenticated ? (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {authError && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {authError}
              </div>
            )}
            <div>
              <label htmlFor="portal-braider" className="block text-xs font-medium text-black/70">
                Select your profile
              </label>
              <select
                id="portal-braider"
                value={selectedBraiderId}
                onChange={(e) => setSelectedBraiderId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-base sm:text-sm"
              >
                {braiders.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} — {b.role}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="stylist-pin" className="block text-xs font-medium text-black/70">
                Stylist PIN
              </label>
              <input
                id="stylist-pin"
                type="password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter stylist PIN"
                className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-base sm:text-sm"
              />
              <p className="mt-1.5 text-[11px] text-black/45">
                Default team PIN: <code className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-black">NKTeam2026!</code>
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2.5 text-xs font-medium text-black/60"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white"
              >
                Unlock Profile Upload
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-6 space-y-6">
            {authError && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {authError}
              </div>
            )}
            {statusMsg && (
              <div className="rounded-xl bg-[#e7f7ec] px-4 py-3 text-xs font-medium text-[#1b6f3d]">
                {statusMsg}
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-black/70">Posting as</label>
                  <select
                    value={selectedBraiderId}
                    onChange={(e) => setSelectedBraiderId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-base sm:text-sm"
                  >
                    {braiders.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-black/70">Style tag</label>
                  <select
                    value={serviceTag}
                    onChange={(e) => setServiceTag(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-base sm:text-sm"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-black/70">Choose picture</label>
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={handleFileChange}
                  className="mt-1.5 block w-full rounded-xl border border-dashed border-black/25 bg-[#f5f5f7] px-3.5 py-3 text-xs"
                />
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="mt-3 h-40 w-full rounded-2xl object-cover"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-black/70">Caption</label>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="e.g. Medium knotless braids in 1B · clean parting"
                  className="mt-1.5 w-full rounded-xl border border-black/15 px-3.5 py-2.5 text-base sm:text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await braiderLogout()
                    setAuthenticated(false)
                  }}
                  className="text-xs text-black/50 hover:text-black"
                >
                  Lock stylist session
                </button>
                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white disabled:opacity-50"
                >
                  {uploading ? 'Uploading...' : 'Post to Profile'}
                </button>
              </div>
            </form>

            {(activeBraider?.portfolio?.length ?? 0) > 0 && (
              <div className="border-t border-black/[0.08] pt-5">
                <p className="text-xs font-semibold text-black/70">
                  {activeBraider.name}&apos;s posted pictures ({activeBraider.portfolio?.length})
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2.5">
                  {activeBraider.portfolio?.map((photo) => (
                    <div key={photo.id} className="group relative overflow-hidden rounded-xl">
                      <img
                        src={photo.url}
                        alt={photo.caption}
                        className="h-24 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(photo)}
                        className="absolute top-1.5 right-1.5 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-medium text-white"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
