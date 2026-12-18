/**
 * Lists what an anonymous visitor can read from the dataset (no token). It
 * should be nothing but uploaded images and files. Exits 1 if anything else is
 * readable; fix that with scripts/sanity/make-private.ts --apply.
 *
 *   node --env-file=.env.local ./node_modules/.bin/tsx scripts/sanity/check-public.ts
 */
import { createClient } from 'next-sanity'
import { apiVersion, dataset, projectId } from '../../src/sanity/env'

const anonymous = createClient({ projectId, dataset, apiVersion, useCdn: false })

async function main() {
  const visible = await anonymous.fetch<{ _id: string; _type: string }[]>(
    '*[!(_type match "sanity.*")]{ _id, _type }',
  )
  const assets = await anonymous.fetch<number>('count(*[_type match "sanity.*"])')

  console.log(`Anonymous reads: ${visible.length} documents, plus ${assets} asset records.`)
  if (visible.length === 0) {
    console.log('OK: no content is publicly readable.')
    return
  }
  for (const doc of visible) console.log(`  ${doc._type.padEnd(20)} ${doc._id}`)
  console.log('\nRun scripts/sanity/make-private.ts --apply to move these.')
  process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
