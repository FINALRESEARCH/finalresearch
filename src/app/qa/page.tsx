import { getCurrentSession } from '@/lib/qa/data'
import { QaForm } from '@/components/qa/QaForm'

// Opening or closing a session in the Studio takes effect on the next load.
export const dynamic = 'force-dynamic'

export default async function QaPage() {
  const session = await getCurrentSession()

  if (!session) {
    return (
      <main className="fr-qa__page">
        <p className="fr-qa__dim">No Q&amp;A right now.</p>
      </main>
    )
  }

  return (
    <main className="fr-qa__page">
      <h1>
        Q&amp;A
        <br />
        {session.title}
      </h1>

      {session.status === 'open' ? (
        <QaForm sessionId={session._id} />
      ) : (
        <p className="fr-qa__dim">Questions are closed.</p>
      )}
    </main>
  )
}
