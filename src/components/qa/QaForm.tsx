'use client'

import { useEffect, useRef, useState } from 'react'
import { NAME_MAX, QUESTION_MAX, EMAIL_MAX, isEmail } from '@/lib/qa/shared'

// Name and email are remembered so asking a second question is one field.
const STORAGE_KEY = 'fr-qa-asker'

export function QaForm({ sessionId }: { sessionId: string }) {
  const [question, setQuestion] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const questionRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      if (typeof saved.name === 'string') setName(saved.name)
      if (typeof saved.email === 'string') setEmail(saved.email)
    } catch {}
  }, [])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    if (!question.trim()) return setError('Write a question first.')
    if (!isEmail(email.trim())) return setError('Check your email address.')

    setPending(true)
    setError(null)
    try {
      const website = new FormData(event.currentTarget).get('website')
      const response = await fetch('/api/qa/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, question, name, email, website }),
      })
      const data = await response.json()
      if (!data.ok) return setError(data.error || 'Something went wrong. Try again.')

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ name: name.trim(), email: email.trim() }))
      } catch {}
      setQuestion('')
      setSent(true)
    } catch {
      setError('Something went wrong. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  function askAnother() {
    setSent(false)
    // After the form re-renders.
    requestAnimationFrame(() => questionRef.current?.focus())
  }

  if (sent) {
    return (
      <div className="fr-qa__sent" role="status">
        <p>Sent. Thank you.</p>
        <button type="button" className="fr-qa__control" onClick={askAnother}>
          (ask another question)
        </button>
      </div>
    )
  }

  const remaining = QUESTION_MAX - question.length

  return (
    <form className="fr-qa__form" onSubmit={submit} noValidate>
      <label className="fr-qa__field">
        <span className="fr-qa__label">
          QUESTION
          {/* Only once it matters, so the label stays quiet otherwise. */}
          {remaining < 200 && <span className="fr-qa__count">{remaining}</span>}
        </span>
        <textarea
          ref={questionRef}
          name="question"
          rows={5}
          maxLength={QUESTION_MAX}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          required
        />
      </label>

      <label className="fr-qa__field">
        <span className="fr-qa__label">NAME (OPTIONAL)</span>
        <input
          name="name"
          type="text"
          autoComplete="name"
          maxLength={NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <label className="fr-qa__field">
        <span className="fr-qa__label">EMAIL</span>
        {/* autocomplete="email" is what makes Safari offer Hide My Email. */}
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={EMAIL_MAX}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </label>

      {/* Honeypot. Hidden from people and screen readers; bots fill it in. */}
      <input
        className="fr-qa__trap"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />

      <div className="fr-qa__submit">
        <button type="submit" className="fr-qa__button" disabled={pending}>
          {pending ? 'SENDING' : 'SEND'}
        </button>
        <p className="fr-qa__status" role="status" aria-live="polite">
          {error}
        </p>
      </div>
    </form>
  )
}
