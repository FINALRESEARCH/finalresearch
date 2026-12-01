'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Question, QuestionStatus } from '@/lib/qa/shared'

const POLL_MS = 5000

const TABS: { status: QuestionStatus; label: string }[] = [
  { status: 'open', label: 'OPEN' },
  { status: 'answered', label: 'ANSWERED' },
  { status: 'hidden', label: 'HIDDEN' },
]

/**
 * Opens the speaker's own mail app with the reply addressed and the question
 * quoted, so the answer comes from their real inbox and no mail service is
 * involved.
 */
function replyHref(q: Question, title: string): string {
  const greeting = q.name ? `Hi ${q.name},` : 'Hi,'
  const body = `${greeting}\n\n\n\n—\nYou asked at ${title}:\n\n${q.question}`
  const query = `subject=${encodeURIComponent(`Your question at ${title}`)}&body=${encodeURIComponent(body)}`
  return `mailto:${q.email}?${query}`
}

function askedAt(iso: string): string {
  const date = new Date(iso)
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  if (date.toDateString() === new Date().toDateString()) return time
  return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`
}

export function Dashboard({
  title,
  initialQuestions,
}: {
  title: string
  initialQuestions: Question[]
}) {
  const router = useRouter()
  const [questions, setQuestions] = useState(initialQuestions)
  const [tab, setTab] = useState<QuestionStatus>('open')
  const [offline, setOffline] = useState(false)
  // Questions that arrive while the page is open fade in; the first load
  // doesn't.
  const seen = useRef(new Set(initialQuestions.map((q) => q._id)))
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  // Local status changes win over a poll that started before them.
  const pendingEdits = useRef(new Map<string, QuestionStatus>())

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/qa/admin/questions', { cache: 'no-store' })
      if (response.status === 401) return router.refresh()
      const data = await response.json()
      if (!data.ok) throw new Error()
      const incoming: Question[] = data.questions.map((q: Question) => {
        const edit = pendingEdits.current.get(q._id)
        return edit ? { ...q, status: edit } : q
      })
      const arrived = incoming.filter((q) => !seen.current.has(q._id)).map((q) => q._id)
      arrived.forEach((id) => seen.current.add(id))
      if (arrived.length) setFresh((prev) => new Set([...prev, ...arrived]))
      setQuestions(incoming)
      setOffline(false)
    } catch {
      setOffline(true)
    }
  }, [router])

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    const interval = setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [refresh])

  async function move(id: string, status: QuestionStatus) {
    const previous = questions.find((q) => q._id === id)?.status
    pendingEdits.current.set(id, status)
    setQuestions((qs) => qs.map((q) => (q._id === id ? { ...q, status } : q)))
    try {
      const response = await fetch(`/api/qa/admin/questions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!response.ok) throw new Error()
    } catch {
      if (previous) setQuestions((qs) => qs.map((q) => (q._id === id ? { ...q, status: previous } : q)))
      setOffline(true)
    } finally {
      pendingEdits.current.delete(id)
    }
  }

  async function logOut() {
    await fetch('/api/qa/admin/logout', { method: 'POST' })
    router.refresh()
  }

  const counts = Object.fromEntries(
    TABS.map(({ status }) => [status, questions.filter((q) => q.status === status).length]),
  ) as Record<QuestionStatus, number>
  // Open questions oldest first, in the order they were asked; the rest
  // newest first.
  const visible = questions
    .filter((q) => q.status === tab)
    .sort((a, b) =>
      tab === 'open' ? a.askedAt.localeCompare(b.askedAt) : b.askedAt.localeCompare(a.askedAt),
    )

  return (
    <main className="fr-qa__admin">
      <header className="fr-qa__bar">
        <h1>Q&amp;A — {title}</h1>
        <div className="fr-qa__bar-end">
          {offline && <span className="fr-qa__dim">Offline, retrying</span>}
          <button type="button" className="fr-qa__control" onClick={logOut}>
            (log out)
          </button>
        </div>
      </header>

      <nav className="fr-qa__tabs" aria-label="Filter questions">
        {TABS.map(({ status, label }) => (
          <button
            key={status}
            type="button"
            className="fr-qa__tab"
            aria-pressed={tab === status}
            onClick={() => setTab(status)}
          >
            {label} <span className="fr-qa__num">{counts[status]}</span>
          </button>
        ))}
      </nav>

      {visible.length === 0 ? (
        <p className="fr-qa__dim fr-qa__empty">
          {tab === 'open' ? 'No open questions. New ones appear here as they come in.' : 'None yet.'}
        </p>
      ) : (
        <ol className="fr-qa__list">
          {visible.map((q) => (
            <li key={q._id} className="fr-qa__item" data-fresh={fresh.has(q._id) || undefined}>
              <p className="fr-qa__question">{q.question}</p>
              <p className="fr-qa__dim fr-qa__meta">
                {q.name || 'Anonymous'} · {q.email} · {askedAt(q.askedAt)}
              </p>
              <div className="fr-qa__actions">
                {q.status !== 'hidden' && (
                  <a className="fr-qa__control" href={replyHref(q, title)}>
                    (reply by email)
                  </a>
                )}
                {q.status === 'open' && (
                  <>
                    <button type="button" className="fr-qa__control" onClick={() => move(q._id, 'answered')}>
                      (mark answered)
                    </button>
                    <button type="button" className="fr-qa__control" onClick={() => move(q._id, 'hidden')}>
                      (hide)
                    </button>
                  </>
                )}
                {q.status !== 'open' && (
                  <button type="button" className="fr-qa__control" onClick={() => move(q._id, 'open')}>
                    (move to open)
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </main>
  )
}
