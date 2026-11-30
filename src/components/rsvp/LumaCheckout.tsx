'use client'

import Script from 'next/script'

declare global {
  interface Window {
    luma?: { initCheckout: () => void }
  }
}

/**
 * Opens Luma's checkout overlay (registration, suggested donation, payment)
 * on top of our page. The look of the button is ours; the overlay is Luma's
 * and can't be styled, though it follows the event's theme set in Luma.
 *
 * It's a link to the event's Luma page underneath, so it still works before
 * the script loads, without JS, or if the embed ever breaks.
 */
export function LumaCheckout({
  eventId,
  ticketTypeId,
  className,
  children,
}: {
  eventId: string
  ticketTypeId?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <>
      <a
        href={`https://luma.com/event/${eventId}`}
        className={className}
        data-luma-action="checkout"
        data-luma-event-id={eventId}
        {...(ticketTypeId && { 'data-luma-ticket-type': ticketTypeId })}
      >
        {children}
      </a>
      {/* The script scans the page for buttons once, when it loads. React
          renders this one after a client-side navigation, so wire it up again
          each time (safe to repeat, per Luma). onReady runs on every mount,
          onLoad only on the first. */}
      <Script
        id="luma-checkout"
        src="https://embed.lu.ma/checkout-button.js"
        strategy="afterInteractive"
        onReady={() => window.luma?.initCheckout()}
      />
    </>
  )
}
