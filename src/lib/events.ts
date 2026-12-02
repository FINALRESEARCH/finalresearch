// Events for /rsvp, which shows the next one. Luma is the backend:
// registration, the suggested donation, payments, confirmation emails,
// reminders, capacity and check-in all live on the Luma event. This file only
// holds what our page shows and the Luma event ID its RSVP button opens.
//
// Without Luma Plus there's no API, so details are typed here as well as in
// Luma. Adding an event or closing RSVPs early is a commit and a deploy.
//
// To add one: create the event in Luma (for a suggested donation, give it a
// paid ticket with flexible pricing and allow $0), then copy the ID from
// Manage → More → Embed. It starts with "evt-".

export type RsvpEvent = {
  name: string
  // Shown as written, so it reads the way the poster does. \n breaks the
  // line on the event page; lists and link previews join lines with commas.
  when: string
  // With a timezone offset. Once it has passed, /rsvp moves on to the next
  // event.
  endsAt: string
  // Shown as written.
  place: string
  // The full postal address, for a Maps link on the place. Include
  // province/state and postcode: "…, Brooklyn" alone can match a Brooklyn in
  // another country. Leave it out to keep the address private: Luma sends it
  // to guests once they register.
  address?: string
  // Shown under the details, e.g. "Suggested donation $10". Luma's checkout
  // is what actually sets the price; keep the two in step.
  price?: string
  // Paragraphs under the details.
  about?: string[]
  lumaEventId: string
  // Opens checkout on this ticket ("ttype-…") instead of the first one.
  lumaTicketTypeId?: string
  // The flyer, in public/. src is a WebP pre-sized for the page (1200px wide,
  // shown unoptimized so it skips Vercel Image Optimization); share is the
  // full JPG for link previews. Width and height are src's pixel size, so the
  // page reserves the space before it loads. Alt describes the flyer; the
  // details are already text.
  flyer?: { src: string; share: string; width: number; height: number; alt: string }
  // Closes RSVPs on our page right away. Close it in Luma too, or the event's
  // Luma page still takes registrations.
  closed?: boolean
}

export const EVENTS: RsvpEvent[] = [
  {
    name: 'SESSION WITH ROMINA MALTA: THE NATURE OF MAKING',
    when: 'Thu Dec 10 2026\n7PM DOORS\n7:45 TALK START',
    endsAt: '2026-12-10T23:00:00-05:00',
    place: '83 Walnut Ave. Toronto',
    address: '83 Walnut Ave, Toronto, ON, Canada',
    about: [
      'FINAL RESEARCH presents SESSION, an initiative with the goal of creating a space for global design discourse through live lecture, platforming people and practices that critically engage with design and research.',
      'Our guest is Romina Malta, an Argentina-based graphic designer and artist whose practice spans illustration, editorial and worldbuilding. Rooted in a functional approach to negative space, her work combines digital and analog methods including drawing, painting, scanning and printing. Little accidents, low-fidelity qualities and spontaneous results arising from medium shifts are embraced as key aspects of the process. Play and intuition are central, with letterforms treated as visual forms as much as written language.',
      'Doors open at 7 and talks begin at 7:45. There will be time for Q&A throughout the event and social after the presentation.',
      'Our guest speakers are joining us virtually from around the world. A $10 donation is suggested to cover costs and labour. This event will be filmed. By attending, you consent to being captured on camera.',
    ],
    lumaEventId: 'evt-wVnJdblrhvc62mf',
    flyer: {
      src: '/events/rominamalta.webp',
      share: '/events/rominamalta.jpg',
      width: 1200,
      height: 816,
      alt: 'Flyer: a hand-drawn outline of a hand reaching across the title, set in condensed caps on grainy photocopied paper.',
    },
  },
]

export const hasEnded = (event: Pick<RsvpEvent, 'endsAt'>, now = Date.now()) =>
  now >= Date.parse(event.endsAt)

// /rsvp shows one event: the next one that hasn't ended.
export const nextEvent = (now = Date.now()) =>
  EVENTS.filter((e) => !hasEnded(e, now)).sort(
    (a, b) => Date.parse(a.endsAt) - Date.parse(b.endsAt),
  )[0]

// The when line on one line, for lists and link previews.
export const whenInline = (when: string) => when.split('\n').join(', ')

export const mapsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
