'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function AdminUnlock() {
  const router = useRouter()
  const [passcode, setPasscode] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending || !passcode.trim()) return
    setPending(true)
    setError(null)
    try {
      const response = await fetch('/api/qa/admin/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      })
      const data = await response.json()
      if (data.ok) return router.refresh()
      setError(data.error || 'Incorrect passcode')
    } catch {
      setError('Something went wrong. Try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="fr-qa__form" onSubmit={submit}>
      <h1>Q&amp;A</h1>
      <label className="fr-qa__field">
        <span className="fr-qa__label">PASSCODE</span>
        <input
          type="password"
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          autoFocus
        />
      </label>
      <div className="fr-qa__submit">
        <button type="submit" className="fr-qa__button" disabled={pending}>
          {pending ? 'CHECKING' : 'ENTER'}
        </button>
        <p className="fr-qa__status" role="status" aria-live="polite">
          {error}
        </p>
      </div>
    </form>
  )
}
