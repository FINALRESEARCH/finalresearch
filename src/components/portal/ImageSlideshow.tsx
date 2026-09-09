'use client'

import { useEffect, useRef, useState } from 'react'

export type SlideshowImage = {
  src: string
  alt: string
  lqip?: string
  width?: number
  height?: number
}

/**
 * Wraps Sanity's ~20px lqip thumbnail in an SVG that blurs it with
 * feGaussianBlur, so the blur is baked into the image data instead of being a
 * CSS `filter` on a live element. A CSS filter would put the placeholder on
 * its own composited layer, which WebKit declines to clip against an
 * ancestor's overflow and re-rasterizes a frame or two behind layout — both of
 * which leaked blurred pixels below the slide during a transition.
 * `edgeMode="duplicate"` plus the opaque alpha ramp keeps the blur from fading
 * out at the edges, so it needs no overscan to hide a transparent fringe.
 */
function blurredBackground(lqip: string) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 100 100" preserveAspectRatio="none">` +
    `<filter id="b" x="0" y="0" width="100%" height="100%">` +
    `<feGaussianBlur stdDeviation="8" edgeMode="duplicate"/>` +
    `<feComponentTransfer><feFuncA type="discrete" tableValues="1 1"/></feComponentTransfer>` +
    `</filter>` +
    `<image filter="url(#b)" x="0" y="0" width="100" height="100" preserveAspectRatio="none" xlink:href="${lqip}"/>` +
    `</svg>`
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`
}

/**
 * Same frame as a single fr-figure image, but the stage swipes/clicks
 * through a row of slides. Controls reuse the video player's text-button
 * chrome (fr-player__button/__time) so the two feel like one system.
 */
export function ImageSlideshow({
  slides,
  caption,
  widthPercent,
}: {
  slides: SlideshowImage[]
  caption?: string
  widthPercent: number
}) {
  const [index, setIndex] = useState(0)
  // Once a src has loaded, jumping back to it (browser cache) shouldn't
  // flash the blurred backdrop again before onLoad re-fires.
  const [loadedSrcs, setLoadedSrcs] = useState<Set<string>>(new Set())
  // Without this, a failed fetch (session lapsed, asset check flaked) never
  // fires onLoad — the backdrop would sit there looking stuck forever.
  const [erroredSrcs, setErroredSrcs] = useState<Set<string>>(new Set())
  // Whether this slide was already decoded when we navigated to it. A cached
  // slide paints immediately and needs no backdrop at all; one that has to
  // load keeps its backdrop for as long as we're on it, where it agrees with
  // the image in front of it and can't disagree at the edges. Deciding once,
  // on arrival, avoids tearing the backdrop away mid-fade.
  const [arrival, setArrival] = useState({ index: 0, cached: false })
  const touchStartX = useRef<number | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const count = slides.length

  // A cached image can finish loading before React attaches the onLoad
  // listener below — the event fires and is missed, so the backdrop
  // would sit there forever. `complete` catches that already-done case.
  useEffect(() => {
    const el = imgRef.current
    if (el?.complete && el.naturalWidth > 0) {
      setLoadedSrcs((prev) => (prev.has(el.src) ? prev : new Set(prev).add(el.src)))
    }
  }, [index])

  if (count === 0) return null

  function go(delta: number) {
    setIndex((i) => (i + delta + count) % count)
  }

  const current = slides[index]
  const isLoaded = loadedSrcs.has(current.src)
  const isErrored = erroredSrcs.has(current.src)

  // Derived-during-render rather than in an effect: an effect would settle a
  // frame late, which is exactly the window this is about.
  if (arrival.index !== index) setArrival({ index, cached: isLoaded })
  const showBackdrop = !!current.lqip && !isErrored && !arrival.cached

  return (
    <figure
      className="fr-figure"
      style={{ '--fr-figure-width': `${widthPercent}%` } as never}
    >
      <div
        className="fr-slideshow__stage"
        style={{
          // The stage holds its own box from Sanity's stored dimensions, so a
          // slide that hasn't decoded yet doesn't collapse it to nothing —
          // each <img> is a fresh element with no intrinsic size to lend.
          aspectRatio:
            current.width && current.height
              ? `${current.width} / ${current.height}`
              : '16 / 9',
          ...(showBackdrop && current.lqip
            ? { backgroundImage: blurredBackground(current.lqip) }
            : null),
        }}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return
          const delta = e.changedTouches[0].clientX - touchStartX.current
          touchStartX.current = null
          // A real swipe already navigated — suppress the synthetic click
          // that would otherwise fire right after and double-advance.
          if (Math.abs(delta) < 40) return
          e.preventDefault()
          go(delta < 0 ? 1 : -1)
        }}
      >
        {/* Proxied bytes: Next's optimizer would need a public URL. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          // A fresh element per slide: reusing one leaves Safari repainting
          // all but its last, fractional row, which keeps the previous
          // slide's pixels until something forces a full repaint.
          key={current.src}
          ref={imgRef}
          className={`fr-slideshow__image${
            // Only hide the loading image when there's a blurred stand-in
            // behind it; otherwise the stage would go blank mid-transition.
            !isLoaded && showBackdrop ? ' fr-slideshow__image--loading' : ''
          }`}
          src={current.src}
          alt={current.alt}
          style={isErrored ? { display: 'none' } : undefined}
          onLoad={() =>
            setLoadedSrcs((prev) =>
              prev.has(current.src) ? prev : new Set(prev).add(current.src),
            )
          }
          onError={() =>
            setErroredSrcs((prev) =>
              prev.has(current.src) ? prev : new Set(prev).add(current.src),
            )
          }
        />
        {isErrored && (
          <div className="fr-slideshow__error">Couldn&apos;t load this image</div>
        )}
        <button
          type="button"
          className="fr-slideshow__hitzone fr-slideshow__hitzone--prev"
          onClick={() => go(-1)}
          aria-label="Previous slide"
        />
        <button
          type="button"
          className="fr-slideshow__hitzone fr-slideshow__hitzone--next"
          onClick={() => go(1)}
          aria-label="Next slide"
        />
      </div>

      <div className="fr-player__controls fr-slideshow__controls">
        <button
          type="button"
          className="fr-player__button"
          onClick={() => go(-1)}
          disabled={count < 2}
          aria-label="Previous slide"
        >
          PREV
        </button>
        <span className="fr-player__time">
          {index + 1} / {count}
        </span>
        <button
          type="button"
          className="fr-player__button"
          onClick={() => go(1)}
          disabled={count < 2}
          aria-label="Next slide"
        >
          NEXT
        </button>
      </div>

      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}
