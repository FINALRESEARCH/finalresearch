import { defineField, defineType } from 'sanity'

/**
 * One Q&A per event. /qa shows the session with the latest date; the speaker
 * reads and answers questions at /qa/admin with this session's passcode.
 */
export const qaSession = defineType({
  name: 'qaSession',
  title: 'Q&A session',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      description: 'Shown at the top of /qa and in reply email subjects.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'speaker',
      type: 'string',
      description: 'For your records; not shown on /qa.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'date',
      type: 'date',
      description: '/qa always shows the session with the latest date.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'status',
      type: 'string',
      description: 'Closed keeps /qa up but stops new questions. The speaker can still answer.',
      initialValue: 'open',
      options: {
        list: [
          { title: 'Open', value: 'open' },
          { title: 'Closed', value: 'closed' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'passcode',
      type: 'string',
      description:
        'Unlocks /qa/admin for this session. At least 8 characters, unique per session. Give it to the speaker and hosts. Only ever read on the server.',
      validation: (rule) => rule.required().min(8),
    }),
  ],
  orderings: [{ title: 'Date', name: 'dateDesc', by: [{ field: 'date', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', date: 'date', status: 'status' },
    prepare({ title, date, status }) {
      return {
        title: title || 'Untitled',
        subtitle: `${date || ''}${status === 'closed' ? ' — CLOSED' : ''}`,
      }
    },
  },
})
