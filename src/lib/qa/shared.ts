// Shared by the /qa form, the admin dashboard and the API routes. No
// server-only imports here: the browser bundles this file.

export const QUESTION_MAX = 1000
export const NAME_MAX = 80
export const EMAIL_MAX = 200

export type QuestionStatus = 'open' | 'answered' | 'hidden'
export const QUESTION_STATUSES: QuestionStatus[] = ['open', 'answered', 'hidden']

export type Question = {
  _id: string
  question: string
  name: string | null
  email: string
  status: QuestionStatus
  askedAt: string
}

// Loose on purpose (relay addresses like Hide My Email's are unusual but
// valid). The characters excluded are the ones that would break out of a
// mailto: link.
const EMAIL_PATTERN = /^[^\s@?&#<>"',;]+@[^\s@?&#<>"',;]+\.[^\s@?&#<>"',;]+$/

export function isEmail(value: string): boolean {
  return value.length <= EMAIL_MAX && EMAIL_PATTERN.test(value)
}
