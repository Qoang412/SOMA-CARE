import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { login } from '../services/auth'
import type { AuthUser } from '../services/auth'

interface LoginProps {
  onLogin: (user: AuthUser) => void
}

function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const user = await login(email.trim(), password)
      onLogin(user)
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message

        setError(
          Array.isArray(message)
            ? message.join(', ')
            : message || 'Unable to sign in. Check your credentials and try again.',
        )
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-screen">
      <section className="login-card">
        <div className="login-brand">
          <div className="login-brand-logo">S</div>
          <div>
            <h1>SOMA-CARE</h1>
            <p>School & Family Connect</p>
          </div>
        </div>

        <div className="eyebrow">WELCOME BACK</div>
        <h2>Sign in to your account</h2>
        <div className="gold-divider" />

        <p className="login-description">
          Connect with your school community and stay informed about education.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              minLength={8}
              maxLength={72}
              required
            />
          </div>

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <button
            className="login-button"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="login-footer">
          © {new Date().getFullYear()} SOMA-CARE. Supporting quality education.
        </div>
      </section>
    </main>
  )
}

export default Login
