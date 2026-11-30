import type { Metadata } from 'next'
import Image from 'next/image'
import { LumaCheckout } from '@/components/rsvp/LumaCheckout'
import { hasEnded, mapsUrl, nextEvent, whenInline } from '@/lib/events'

// Re-rendered every minute, so once an event ends the page moves on to the
// next one (or says there's nothing coming up) without a deploy.
export const revalidate = 60

export function generateMetadata(): Metadata {
  const event = nextEvent()
  if (!event) return {}
  const description = `${whenInline(event.when)}, ${event.place}`
  return {
    title: `RSVP: ${event.name}`,
    description,
    openGraph: {
      title: event.name,
      description,
      ...(event.flyer && { images: [{ url: event.flyer.src, width: event.flyer.width, height: event.flyer.height, alt: event.flyer.alt }] }),
    },
  }
}

export default function RsvpPage() {
  const event = nextEvent()

  if (!event) {
    return (
      <main className="fr-rsvp__event">
        <p>No upcoming events.</p>
      </main>
    )
  }

  // Can still be true between the event ending and the next re-render.
  const ended = hasEnded(event)

  return (
    // One narrow column at every size: flyer, then details and the button,
    // then the description.
    <main className="fr-rsvp__event">
      {event.flyer && (
        <Image
          className="fr-rsvp__flyer"
          src={event.flyer.src}
          width={event.flyer.width}
          height={event.flyer.height}
          alt={event.flyer.alt}
          quality={90}
          // The column is full width on phones and capped at 480px above.
          sizes="(max-width: 512px) 100vw, 480px"
          priority
        />
      )}

      <div className="fr-rsvp__details">
        <h1>{event.name}</h1>
        <p>
          {event.when.split('\n').map((line) => (
            <span key={line}>
              {line}
              <br />
            </span>
          ))}
          {event.address ? (
            <a className="fr-rsvp__link" href={mapsUrl(event.address)} target="_blank" rel="noopener noreferrer">
              {event.place}
            </a>
          ) : (
            event.place
          )}
          {event.price && (
            <>
              <br />
              {event.price}
            </>
          )}
        </p>

        {ended ? (
          <p className="fr-rsvp__dim">This event has ended.</p>
        ) : event.closed ? (
          <p className="fr-rsvp__dim">RSVPs are closed.</p>
        ) : (
          <LumaCheckout
            className="fr-rsvp__button"
            eventId={event.lumaEventId}
            ticketTypeId={event.lumaTicketTypeId}
          >
            RSVP
          </LumaCheckout>
        )}
      </div>

      {event.about && (
        <div className="fr-rsvp__about">
          {event.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      )}
    </main>
  )
}
