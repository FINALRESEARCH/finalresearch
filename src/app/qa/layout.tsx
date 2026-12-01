import type { Metadata } from 'next'
import './qa.css'

export const metadata: Metadata = {
  title: 'Q&A — FINAL RESEARCH',
  // Reached by QR code at the event; nothing here for search engines.
  robots: { index: false, follow: false },
}

export default function QaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* The landing page pins body to 100vh; Q&A pages scroll. */}
      <style>{`html, body { height: auto; overflow: auto; }`}</style>
      <div className="fr-qa">{children}</div>
    </>
  )
}
