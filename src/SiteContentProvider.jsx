import { useEffect, useState } from 'react'
import { defaultSiteContent } from './data/siteContent'
import { SiteContentContext } from './siteContentContext'

let pendingSiteContentRequest

function requestSiteContent() {
  if (pendingSiteContentRequest) return pendingSiteContentRequest

  const request = fetch('/api/site-content')
    .then(async (response) => {
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not load website content.')
      if (!result.content || typeof result.content !== 'object') {
        throw new Error('The website content response was invalid.')
      }
      return result.content
    })
  pendingSiteContentRequest = request
  void request.then(
    () => {
      if (pendingSiteContentRequest === request) pendingSiteContentRequest = undefined
    },
    () => {
      if (pendingSiteContentRequest === request) pendingSiteContentRequest = undefined
    },
  )
  return request
}

export function SiteContentProvider({ children }) {
  const [content, setContent] = useState(defaultSiteContent)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (window.location.pathname.startsWith('/admin')) return undefined

    let active = true

    async function loadContent() {
      try {
        const siteContent = await requestSiteContent()
        if (active) {
          setContent(siteContent)
          setError('')
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Could not load website content.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadContent()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const favicon = document.querySelector('link[rel="icon"]')
    if (favicon && content.global?.favicon) favicon.href = content.global.favicon
  }, [content.global?.favicon])

  return (
    <SiteContentContext.Provider value={{ content, error, loading, setContent }}>
      {children}
    </SiteContentContext.Provider>
  )
}
