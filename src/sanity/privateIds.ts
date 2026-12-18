/**
 * Keeps documents out of anonymous reads on a public dataset.
 *
 * The production dataset is public, because private datasets need a paid
 * Sanity plan. Any document whose `_id` contains a `.` is still invisible to
 * anonymous queries: that's the same rule that hides `drafts.*`. So every
 * document we own gets the `private.` prefix:
 *
 * - Studio: drafts are already hidden, and the Publish action
 *   (src/sanity/actions/privatePublish.ts) publishes to `private.<id>`.
 * - API writes (portal events, Q&A questions, invoices) use newPrivateId().
 * - scripts/sanity/make-private.ts moves anything that slipped through, and
 *   scripts/sanity/check-public.ts reports what an anonymous query can see.
 *
 * Uploaded images and files (sanity.imageAsset / sanity.fileAsset) can't be
 * moved. Their files are public on cdn.sanity.io on every plan anyway.
 *
 * Shared by the Studio bundle and Node scripts, so this file can't import
 * server-only code.
 */

export const PRIVATE_PREFIX = 'private.'

const DRAFTS_PREFIX = 'drafts.'

/** True if anonymous queries can't read this ID. */
export function isPrivateId(id: string): boolean {
  return id.includes('.')
}

/** `abc` → `private.abc`, `drafts.abc` → `drafts.private.abc`. Already-private IDs pass through. */
export function toPrivateId(id: string): string {
  if (id.startsWith(DRAFTS_PREFIX)) {
    const base = id.slice(DRAFTS_PREFIX.length)
    return isPrivateId(base) ? id : `${DRAFTS_PREFIX}${PRIVATE_PREFIX}${base}`
  }
  return isPrivateId(id) ? id : `${PRIVATE_PREFIX}${id}`
}

/** A fresh ID for documents created through the API. */
export function newPrivateId(): string {
  return `${PRIVATE_PREFIX}${crypto.randomUUID()}`
}

type Json = unknown

/**
 * Returns a copy of `value` with every reference whose `_ref` is a key of
 * `idMap` pointed at the mapped ID. `published` lists IDs that exist as
 * published documents after the move. A pending `_strengthenOnPublish` ref
 * pointing at one of them is resolved the way Studio's own publish would.
 */
export function rewriteRefs<T extends Json>(
  value: T,
  idMap: ReadonlyMap<string, string>,
  published: ReadonlySet<string> = new Set(),
): T {
  if (Array.isArray(value)) {
    return value.map((item) => rewriteRefs(item, idMap, published)) as T
  }
  if (value === null || typeof value !== 'object') return value

  const obj = value as Record<string, Json>
  const out: Record<string, Json> = {}
  for (const [key, child] of Object.entries(obj)) {
    out[key] = rewriteRefs(child, idMap, published)
  }

  if (typeof obj._ref === 'string' && idMap.has(obj._ref)) {
    const target = idMap.get(obj._ref)!
    out._ref = target
    const strengthen = obj._strengthenOnPublish as { weak?: boolean } | undefined
    if (strengthen && published.has(target)) {
      delete out._strengthenOnPublish
      if (!strengthen.weak) delete out._weak
    }
  }
  return out as T
}

/** Top-level fields whose value changed, for a minimal `set` patch. */
export function changedFields(
  before: Record<string, Json>,
  after: Record<string, Json>,
): Record<string, Json> {
  const changed: Record<string, Json> = {}
  for (const key of Object.keys(after)) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) changed[key] = after[key]
  }
  return changed
}

/** System fields the Content Lake sets itself; never copy them onto a new ID. */
export function stripSystemFields<T extends Record<string, Json>>(doc: T): T {
  const { _rev, _updatedAt, ...rest } = doc
  void _rev
  void _updatedAt
  return rest as T
}
