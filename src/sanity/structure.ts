import type { StructureResolver } from 'sanity/structure'

export const structure: StructureResolver = (S) =>
  S.list()
    .title('FINAL RESEARCH')
    .items([
      S.listItem()
        .title('Projects')
        .child(
          S.documentTypeList('clientPortal')
            .title('Projects')
            .defaultOrdering([{ field: 'projectCode.current', direction: 'asc' }]),
        ),
      S.listItem()
        .title('Pages')
        .child(S.documentTypeList('portalPage').title('Pages')),
      S.divider(),
      S.listItem()
        .title('Activity')
        .child(
          S.documentTypeList('portalEvent')
            .title('Activity')
            .defaultOrdering([{ field: 'at', direction: 'desc' }]),
        ),
      S.divider(),
      S.listItem()
        .title('Q&A')
        .child(
          S.documentTypeList('qaSession')
            .title('Q&A sessions')
            .defaultOrdering([{ field: 'date', direction: 'desc' }])
            .child((sessionId) =>
              S.list()
                .title('Session')
                .items([
                  S.listItem()
                    .title('Settings')
                    .child(S.document().schemaType('qaSession').documentId(sessionId)),
                  S.listItem()
                    .title('Questions')
                    .child(
                      S.documentTypeList('qaQuestion')
                        .title('Questions')
                        .filter('_type == "qaQuestion" && session._ref == $sessionId')
                        .params({ sessionId })
                        .defaultOrdering([{ field: 'askedAt', direction: 'desc' }]),
                    ),
                ]),
            ),
        ),
      S.divider(),
      S.listItem()
        .title('Invoices')
        .child(
          S.documentTypeList('invoice')
            .title('Invoices')
            .defaultOrdering([{ field: 'number', direction: 'desc' }]),
        ),
      S.listItem()
        .title('Invoice Settings')
        .id('invoiceSettings')
        .child(
          // Private ID: see src/sanity/privateIds.ts.
          S.document().schemaType('invoiceSettings').documentId('private.invoiceSettings'),
        ),
    ])
