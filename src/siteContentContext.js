import { createContext, useContext } from 'react'
import { defaultSiteContent } from './data/siteContent'

export const SiteContentContext = createContext({
  content: defaultSiteContent,
  error: '',
  loading: true,
  setContent: () => undefined,
})

export function useSiteContent() {
  return useContext(SiteContentContext)
}
