import { lazy, Suspense, useState, type FormEvent } from 'react'
import './App.css'

const LandingPage = lazy(() => import('./pages/LandingPage').then(({ LandingPage: page }) => ({ default: page })))
const WorkspacePage = lazy(() => import('./pages/WorkspacePage').then(({ WorkspacePage: page }) => ({ default: page })))

type SessionUser = {
  name: string
  email: string
  role: 'admin' | 'analyst'
}

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      let response: Response
      try {
        response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email, password }),
        })
      } catch {
        throw new Error('Cannot reach the authentication server. Start the backend and check its database connection.')
      }

      let result: {
        data?: SessionUser
        error?: string
      }
      try {
        result = (await response.json()) as typeof result
      } catch {
        if (response.status >= 500) {
          throw new Error('The authentication server is unavailable. Check that the backend and MongoDB are running.')
        }
        throw new Error('The authentication server returned an invalid response.')
      }

      if (!response.ok || !result.data) {
        if (response.status >= 500) {
          throw new Error(result.error ?? 'The authentication server is unavailable. Check that the backend and MongoDB are running.')
        }
        throw new Error(result.error ?? 'Unable to sign in. Check your credentials.')
      }

      window.location.assign(result.data.role === 'admin' ? '/admin' : '/analyst')
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Unable to sign in right now. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-layout">
      <aside className="brand-panel">
        <a className="brand-lockup" href="/" aria-label="Care Atlas home">
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span>CARE / ATLAS</span>
        </a>

        <div className="brand-copy">
          <p className="eyebrow">PUBLIC HEALTH · SPATIAL INTELLIGENCE</p>
          <h1>See where care<br />needs to reach.</h1>
          <p className="brand-description">
            A clearer view of healthcare access, one community at a time.
          </p>
        </div>

        <div className="map-art" aria-hidden="true">
          <div className="map-grid" />
          <div className="map-region region-one" />
          <div className="map-region region-two" />
          <div className="map-road road-one" />
          <div className="map-road road-two" />
          <div className="map-road road-three" />
          <span className="map-point point-one"><i /></span>
          <span className="map-point point-two"><i /></span>
          <span className="map-point point-three"><i /></span>
          <div className="map-label">
            <span className="map-label-dot" />
            <span>Community access view</span>
            <span className="map-label-caption">Illustrative map</span>
          </div>
          <span className="map-coordinate coordinate-one">18°31′ N</span>
          <span className="map-coordinate coordinate-two">73°51′ E</span>
        </div>

        <p className="brand-footer">SPATIAL ACCESSIBILITY WORKSPACE</p>
      </aside>

      <section className="login-panel" aria-labelledby="login-title">
        <div className="login-content">
          <a className="mobile-brand brand-lockup" href="/" aria-label="Care Atlas home">
            <span className="brand-mark" aria-hidden="true"><span /></span>
            <span>CARE / ATLAS</span>
          </a>

          <p className="eyebrow form-eyebrow">HEALTH ACCESS ANALYSIS</p>
          <h2 id="login-title">Welcome back</h2>
          <p className="form-intro">Sign in to your workspace.</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="email">Work email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="you@organization.org"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <div className="password-label-row">
              <label htmlFor="password">Password</label>
            </div>
            <div className="password-field">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                className="password-toggle"
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {error && <p className="form-error" role="alert">{error}</p>}

            <button className="submit-button" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
              {!isSubmitting && <span aria-hidden="true">↗</span>}
            </button>
          </form>

          <p className="access-note">
            Your role is assigned to your account by an administrator.
          </p>

          <p className="login-footer">CARE / ATLAS <span>·</span> SPATIAL HEALTH PLANNING</p>
        </div>
      </section>
    </main>
  )
}

export default function App() {
  const path = window.location.pathname.replace(/\/$/, '') || '/'

  return (
    <Suspense fallback={<main className="route-loading" role="status">Loading workspace…</main>}>
      {path === '/login' && <LoginPage />}
      {path === '/admin' && <WorkspacePage expectedRole="admin" />}
      {path === '/analyst' && <WorkspacePage expectedRole="analyst" />}
      {!['/login', '/admin', '/analyst'].includes(path) && <LandingPage />}
    </Suspense>
  )
}
