import { useEffect, useState } from 'react'
import { DashboardPage } from './DashboardPage'
import './WorkspacePage.css'

type WorkspaceRole = 'admin' | 'analyst'

interface SessionUser {
  name: string
  email: string
  role: WorkspaceRole
}

interface WorkspacePageProps {
  expectedRole: WorkspaceRole
}

export function WorkspacePage({ expectedRole }: WorkspacePageProps) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [isChecking, setIsChecking] = useState(true)
  const [hasError, setHasError] = useState(false)
  useEffect(() => {
    let active = true

    async function verifySession() {
      try {
        const response = await fetch('/api/auth/me', { credentials: 'include' })
        if (!response.ok) {
          window.location.replace('/login')
          return
        }

        const result = (await response.json()) as { data?: SessionUser }
        if (!result.data) {
          window.location.replace('/login')
          return
        }

        if (result.data.role !== expectedRole) {
          window.location.replace(result.data.role === 'admin' ? '/admin' : '/analyst')
          return
        }

        if (active) setUser(result.data)
      } catch {
        if (active) setHasError(true)
      } finally {
        if (active) setIsChecking(false)
      }
    }

    void verifySession()
    return () => {
      active = false
    }
  }, [expectedRole])

  async function handleSignOut() {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    } finally {
      window.location.replace('/')
    }
  }

  if (isChecking) {
    return (
      <main className="workspace-state">
        <p>Verifying your workspace access…</p>
      </main>
    )
  }

  if (hasError) {
    return (
      <main className="workspace-state">
        <p className="workspace-kicker">CARE / ATLAS</p>
        <h1>We couldn’t verify your session.</h1>
        <p>Check that the API is running, then sign in again.</p>
        <a className="workspace-button" href="/login">Return to sign in</a>
      </main>
    )
  }

  if (!user) return null

  return <DashboardPage user={user} role={expectedRole} onSignOut={handleSignOut} />
}