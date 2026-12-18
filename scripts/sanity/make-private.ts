/**
 * Moves every document with a public ID (`abc`, `drafts.abc`) to a private one
 * (`private.abc`, `drafts.private.abc`) and repoints all references, in one
 * transaction. Idempotent: rerun it any time check-public.ts reports leftovers.
 * See src/sanity/privateIds.ts for why.
 *
 * Dry run (default): prints what would move.
 *   node --env-file=.env.local ./node_modules/.bin/tsx scripts/sanity/make-private.ts
 * Apply. Writes a full JSON backup to ./backups/ first:
 *   node --env-file=.env.local ./node_modules/.bin/tsx scripts/sanity/make-private.ts --apply
 *
 * Skipped: Sanity's own documents (sanity.* assets, system.*), and anything
 * whose ID already has a dot.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import type { SanityDocument } from 'next-sanity'
import { sanityClient } from '../../src/sanity/lib/client'
import {
  changedFields,
  isPrivateId,
  rewriteRefs,
  stripSystemFields,
  toPrivateId,
} from '../../src/sanity/privateIds'

const apply = process.argv.includes('--apply')
const client = sanityClient.withConfig({ perspective: 'raw' })

const baseId = (id: string) => id.replace(/^drafts\./, '')

async function main() {
  const all = await client.fetch<SanityDocument[]>(
    '*[!(_type match "sanity.*") && !(_type match "system.*")]',
  )

  const toMove = all.filter((doc) => !isPrivateId(baseId(doc._id)))
  if (toMove.length === 0) {
    console.log('Nothing to move: every document already has a private ID.')
    return
  }

  // References always point at the base ID, never at drafts.
  const idMap = new Map<string, string>()
  for (const doc of toMove) {
    const base = baseId(doc._id)
    idMap.set(base, toPrivateId(base))
  }
  const publishedAfter = new Set(
    all.filter((d) => !d._id.startsWith('drafts.')).map((d) => toPrivateId(d._id)),
  )

  const moving = new Set(toMove.map((d) => d._id))
  const patches = all
    .filter((doc) => !moving.has(doc._id))
    .map((doc) => ({ doc, fields: changedFields(doc, rewriteRefs(doc, idMap, publishedAfter)) }))
    .filter(({ fields }) => Object.keys(fields).length > 0)

  const byType = new Map<string, number>()
  for (const doc of toMove) byType.set(doc._type, (byType.get(doc._type) ?? 0) + 1)
  console.log(`${toMove.length} documents to move:`)
  for (const [type, n] of [...byType].sort()) console.log(`  ${type.padEnd(20)} ${n}`)
  console.log(`${patches.length} other documents need references repointed.`)

  if (!apply) {
    console.log('\nDry run. Pass --apply to move them.')
    return
  }

  await mkdir('backups', { recursive: true })
  const backupPath = `backups/sanity-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
  await writeFile(backupPath, JSON.stringify(all, null, 2))
  console.log(`\nBackup: ${backupPath} (${all.length} documents)`)

  const tx = client.transaction()
  for (const doc of toMove) {
    tx.createOrReplace({
      ...stripSystemFields(rewriteRefs(doc, idMap, publishedAfter)),
      _id: toPrivateId(doc._id),
    })
  }
  for (const { doc, fields } of patches) {
    tx.patch(doc._id, (p) => p.ifRevisionId(doc._rev).set(fields))
  }
  for (const doc of toMove) tx.delete(doc._id)

  const result = await tx.commit({ visibility: 'sync' })
  console.log(`Done. Transaction ${result.transactionId}.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
