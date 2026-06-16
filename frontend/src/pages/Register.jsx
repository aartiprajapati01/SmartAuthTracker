import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import { extractError } from '../utils'

export default function Register() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const usernameRef = useRef()
  const emailRef = useRef()
  const passwordRef = useRef()

  async function handleSubmit(e) {
    e.preventDefault()
    setError(''); setSuccess('')

    // Read directly from DOM — catches browser autofill that skips React onChange
    const username = usernameRef.current.value.trim()
    const email = emailRef.current.value.trim()
    const password = passwordRef.current.value

    if (!username) { setError('Username is required'); return }
    if (username.length < 3) { setError('Username must be at least 3 characters'); return }
    if (!email) { setError('Email is required'); return }
    if (!email.includes('@')) { setError('Enter a valid email address'); return }
    if (!password) { setError('Password is required'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return }

    setLoading(true)
    try {
      await api.post('/auth/register', { username, email, password })
      setSuccess('Account created! Redirecting to login…')
      setTimeout(() => navigate('/login'), 1500)
    } catch (err) {
      setError(extractError(err, 'Registration failed. Please try again.'))
    } finally { setLoading(false) }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">🛡️</div>
        <h2>Create Account</h2>
        <p className="auth-subtitle">Join SmartAuthTracker</p>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Username</label>
            <input
              ref={usernameRef}
              type="text"
              name="username"
              placeholder="johndoe"
              autoComplete="username"
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input
              ref={emailRef}
              type="email"
              name="email"
              placeholder="john@example.com"
              autoComplete="email"
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              ref={passwordRef}
              type="password"
              name="password"
              placeholder="Min 6 characters"
              autoComplete="new-password"
            />
          </div>
          {error && <p className="err">{error}</p>}
          {success && <p className="success-msg">{success}</p>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>
        <p className="auth-link">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
