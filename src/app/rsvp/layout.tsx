import type { Metadata } from 'next'
import { siteConfig } from '@/lib/site'
import './rsvp.css'

export const metadata: Metadata = {
  title: 'RSVP — FINAL RESEARCH',
  // So the flyer in link previews resolves to the live site.
  metadataBase: new URL(`https://${siteConfig.domain}`),
}

export default function RsvpLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* The landing page pins body to 100vh; RSVP pages scroll. */}
      <style>{`html, body { height: auto; overflow: auto; }`}</style>
      <div className="fr-rsvp">{children}</div>
    </>
  )
}
