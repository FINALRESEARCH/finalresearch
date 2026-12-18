import 'server-only'

import { timingSafeEqual } from 'node:crypto'
import { defineQuery } from 'next-sanity'
import { sanityClient } from '@/sanity/lib/client'
import { newPrivateId } from '@/sanity/privateIds'
import type { Question, QuestionStatus } from './shared'

/**
 * Projections are explicit everywhere. `passcode` is read only by
 * findSessionByPasscode, whose result never leaves the server.
 */

export type QaSession = {
  _id: string
  title: string
  speaker: string
  status: 'open' | 'closed'
}

const SESSION_FIELDS = `_id, title, speaker, status`

const currentSessionQuery = defineQuery(`
  *[_type == "qaSession" && defined(date)] | order(date desc)[0]{ ${SESSION_FIELDS} }
`)

const sessionByIdQuery = defineQuery(`
  *[_type == "qaSession" && _id == $id][0]{ ${SESSION_FIELDS} }
`)

const sessionPasscodesQuery = defineQuery(`
  *[_type == "qaSession" && defined(passcode)]{ _id, passcode }
`)

const questionsQuery = defineQuery(`
  *[_type == "qaQuestion" && session._ref == $sessionId] | order(askedAt desc){
    _id, question, name, email, status, askedAt
  }
`)

const questionSessionQuery = defineQuery(`
  *[_type == "qaQuestion" && _id == $id][0].session._ref
`)

/** The one /qa shows: the session with the latest date. */
export function getCurrentSession(): Promise<QaSession | null> {
  return sanityClient.fetch(currentSessionQuery)
}

export function getSession(id: string): Promise<QaSession | null> {
  return sanityClient.fetch(sessionByIdQuery, { id })
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

/**
 * Compares against every session in constant time rather than querying by
 * passcode, so response time says nothing about how close a guess was.
 */
export async function findSessionByPasscode(passcode: string): Promise<string | null> {
  const sessions: { _id: string; passcode: string }[] = await sanityClient.fetch(
    sessionPasscodesQuery,
  )
  let match: string | null = null
  for (const session of sessions) {
    if (constantTimeEquals(passcode, session.passcode)) match = session._id
  }
  return match
}

export function listQuestions(sessionId: string): Promise<Question[]> {
  return sanityClient.fetch(questionsQuery, { sessionId })
}

export async function createQuestion(input: {
  sessionId: string
  question: string
  name: string | null
  email: string
  ipHash: string
}): Promise<void> {
  await sanityClient.create({
    _id: newPrivateId(),
    _type: 'qaQuestion',
    session: { _type: 'reference', _ref: input.sessionId, _weak: true },
    question: input.question,
    name: input.name || undefined,
    email: input.email,
    status: 'open',
    askedAt: new Date().toISOString(),
    ipHash: input.ipHash,
  })
}

/**
 * Checks the question belongs to the caller's session first, so an admin of
 * one event can't touch another event's questions by ID.
 */
export async function setQuestionStatus(
  sessionId: string,
  questionId: string,
  status: QuestionStatus,
): Promise<boolean> {
  const owner: string | null = await sanityClient.fetch(questionSessionQuery, { id: questionId })
  if (owner !== sessionId) return false

  const patch = sanityClient.patch(questionId).set({ status })
  if (status === 'answered') patch.set({ answeredAt: new Date().toISOString() })
  else patch.unset(['answeredAt'])
  await patch.commit()
  return true
}
