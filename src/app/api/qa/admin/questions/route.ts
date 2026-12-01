import { NextResponse } from 'next/server'
import { adminSessionId } from '@/lib/qa/auth'
import { listQuestions } from '@/lib/qa/data'

/** Polled by the dashboard while it's open. */
export async function GET() {
  const sessionId = await adminSessionId()
  if (!sessionId) return NextResponse.json({ ok: false }, { status: 401 })
  const questions = await listQuestions(sessionId)
  return NextResponse.json({ ok: true, questions })
}
