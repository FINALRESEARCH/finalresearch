import { NextResponse, type NextRequest } from 'next/server'
import { adminSessionId } from '@/lib/qa/auth'
import { setQuestionStatus } from '@/lib/qa/data'
import { QUESTION_STATUSES, type QuestionStatus } from '@/lib/qa/shared'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessionId = await adminSessionId()
  if (!sessionId) return NextResponse.json({ ok: false }, { status: 401 })

  const { id } = await params
  let status: unknown
  try {
    status = (await request.json())?.status
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 })
  }
  if (!QUESTION_STATUSES.includes(status as QuestionStatus)) {
    return NextResponse.json({ ok: false }, { status: 400 })
  }

  const updated = await setQuestionStatus(sessionId, id, status as QuestionStatus)
  if (!updated) return NextResponse.json({ ok: false }, { status: 404 })
  return NextResponse.json({ ok: true })
}
