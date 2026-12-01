import type { Metadata } from 'next'
import { adminSessionId } from '@/lib/qa/auth'
import { getSession, listQuestions } from '@/lib/qa/data'
import { AdminUnlock } from '@/components/qa/AdminUnlock'
import { Dashboard } from '@/components/qa/Dashboard'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Q&A admin — FINAL RESEARCH',
}

export default async function QaAdminPage() {
  const sessionId = await adminSessionId()
  // A deleted session leaves a valid cookie pointing nowhere: ask again.
  const session = sessionId ? await getSession(sessionId) : null

  if (!session) {
    return (
      <main className="fr-qa__page">
        <AdminUnlock />
      </main>
    )
  }

  const questions = await listQuestions(session._id)

  return <Dashboard title={session.title} initialQuestions={questions} />
}
