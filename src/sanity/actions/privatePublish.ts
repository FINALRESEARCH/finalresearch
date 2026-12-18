import { useCallback, useState } from 'react'
import { useClient, type DocumentActionComponent, type SanityDocument } from 'sanity'
import { useRouter } from 'sanity/router'

import { apiVersion } from '../env'
import {
  changedFields,
  isPrivateId,
  rewriteRefs,
  stripSystemFields,
  toPrivateId,
} from '../privateIds'

/**
 * Wraps Studio's Publish so a new document is published as `private.<id>`, not
 * `<id>`. Anonymous queries can't read IDs that contain a dot (see
 * src/sanity/privateIds.ts).
 *
 * A document that already has a private ID uses the stock action unchanged.
 * Otherwise, in one transaction, this:
 *   1. writes the draft to `private.<id>`,
 *   2. deletes `drafts.<id>` (and `<id>` if a public copy exists),
 *   3. repoints every reference to `<id>` at the new ID.
 * Then it opens the new document.
 *
 * Validation and "nothing to publish" still come from the stock action:
 * its `disabled` state and title are passed through unchanged.
 */
export function withPrivatePublish(Publish: DocumentActionComponent): DocumentActionComponent {
  const PrivatePublish: DocumentActionComponent = (props) => {
    // Hooks run unconditionally, before the early return.
    const stock = Publish(props)
    const client = useClient({ apiVersion })
    const router = useRouter()
    const [publishing, setPublishing] = useState(false)

    const { id, type, draft, published, onComplete } = props

    const onHandle = useCallback(async () => {
      if (!draft) return
      setPublishing(true)
      try {
        const newId = toPrivateId(id)
        const idMap = new Map([[id, newId]])
        const nowPublished = new Set([newId])

        const referencing = await client.fetch<SanityDocument[]>(
          '*[references($id)]',
          { id },
          { perspective: 'raw' },
        )

        const tx = client.transaction()
        tx.createOrReplace({
          ...stripSystemFields(draft as SanityDocument),
          _id: newId,
          _type: type,
        })
        for (const doc of referencing) {
          if (doc._id === id || doc._id === draft._id) continue
          const fields = changedFields(doc, rewriteRefs(doc, idMap, nowPublished))
          if (Object.keys(fields).length > 0) {
            tx.patch(doc._id, (p) => p.ifRevisionId(doc._rev).set(fields))
          }
        }
        tx.delete(draft._id)
        if (published) tx.delete(id)

        await tx.commit({ visibility: 'sync' })
        router.navigateIntent('edit', { id: newId, type })
      } catch (error) {
        console.error('[privatePublish] failed', error)
        window.alert(
          `Publishing failed, so nothing was changed.\n\n${error instanceof Error ? error.message : String(error)}`,
        )
      } finally {
        setPublishing(false)
        onComplete()
      }
    }, [client, draft, id, onComplete, published, router, type])

    if (!stock || isPrivateId(id)) return stock

    return {
      ...stock,
      label: publishing ? 'Publishing…' : stock.label,
      disabled: stock.disabled || publishing || !draft,
      onHandle,
    }
  }

  PrivatePublish.action = Publish.action
  PrivatePublish.displayName = 'PrivatePublish'
  return PrivatePublish
}
