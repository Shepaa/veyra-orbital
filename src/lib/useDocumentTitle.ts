import { useEffect } from 'react'

const SITE = 'Veyra Orbital'
const DEFAULT_TITLE = `${SITE} — A week above the world`

/** Sets the tab title for a page; `null` restores the site default. */
export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    document.title = title ? `${title} — ${SITE}` : DEFAULT_TITLE
  }, [title])
}
