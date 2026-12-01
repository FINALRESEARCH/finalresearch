import { defineField, defineType } from 'sanity'

/**
 * Written by /api/qa/questions, triaged at /qa/admin. Editable here too, so a
 * host can fix status or delete spam from the Studio.
 */
export const qaQuestion = defineType({
  name: 'qaQuestion',
  title: 'Question',
  type: 'document',
  fields: [
    defineField({
      name: 'session',
      type: 'reference',
      to: [{ type: 'qaSession' }],
      // Weak, so deleting a session never gets blocked by its questions.
      weak: true,
      readOnly: true,
    }),
    defineField({ name: 'question', type: 'text', rows: 4, readOnly: true }),
    defineField({ name: 'name', type: 'string', readOnly: true }),
    defineField({ name: 'email', type: 'string', readOnly: true }),
    defineField({
      name: 'status',
      type: 'string',
      initialValue: 'open',
      options: {
        list: [
          { title: 'Open', value: 'open' },
          { title: 'Answered', value: 'answered' },
          { title: 'Hidden', value: 'hidden' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
    }),
    defineField({ name: 'askedAt', type: 'datetime', readOnly: true }),
    defineField({ name: 'answeredAt', type: 'datetime', readOnly: true }),
    defineField({
      name: 'ipHash',
      title: 'IP hash',
      type: 'string',
      readOnly: true,
      description: 'Salted hash, not the address itself. For spotting spam.',
    }),
  ],
  orderings: [{ title: 'Newest', name: 'askedAtDesc', by: [{ field: 'askedAt', direction: 'desc' }] }],
  preview: {
    select: { question: 'question', name: 'name', status: 'status', session: 'session.title' },
    prepare({ question, name, status, session }) {
      return {
        title: question || '—',
        subtitle: [name || 'Anonymous', status?.toUpperCase(), session].filter(Boolean).join(' — '),
      }
    },
  },
})
