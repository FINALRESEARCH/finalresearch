import { NextResponse, type NextRequest } from 'next/server'

import { createQuestion, getCurrentSession } from '@/lib/qa/data'
import { clientIp, hashIp } from '@/lib/qa/auth'
import { consumeSubmission } from '@/lib/qa/ratelimit'
import { NAME_MAX, QUESTION_MAX, isEmail } from '@/lib/qa/shared'

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status })
}

/** Public: submits a question to the session /qa currently shows. */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return fail('Something went wrong. Try again.', 400)
  }

  const text = (key: string) => (typeof body[key] === 'string' ? (body[key] as string).trim() : '')

  // Honeypot: a field people never see. Bots that fill it get a fake success.
  if (text('website')) return NextResponse.json({ ok: true })

  const question = text('question')
  const name = text('name')
  const email = text('email')

  if (!question) return fail('Write a question first.', 400)
  if (question.length > QUESTION_MAX) return fail(`Keep it under ${QUESTION_MAX} characters.`, 400)
  if (name.length > NAME_MAX) return fail('That name is too long.', 400)
  if (!isEmail(email)) return fail('Check your email address.', 400)

  const ip = clientIp(request)
  if (!(await consumeSubmission(ip))) {
    return fail('Too many questions from this network. Try again in a few minutes.', 429)
  }

  const session = await getCurrentSession()
  // The client sends the session it was showing; if /qa has since moved on
  // to another event, don't file the question under the wrong one.
  if (!session || session._id !== text('sessionId')) {
    return fail('This Q&A has ended. Reload the page.', 409)
  }
  if (session.status !== 'open') return fail('Questions are closed.', 409)

  try {
    await createQuestion({
      sessionId: session._id,
      question,
      name: name || null,
      email,
      ipHash: hashIp(ip),
    })
  } catch (error) {
    console.error('[qa] failed to save question', error)
    return fail('Something went wrong. Try again.', 500)
  }

  return NextResponse.json({ ok: true })
}
