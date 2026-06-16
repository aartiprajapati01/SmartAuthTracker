import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import OTPModal from '../components/OTPModal'
import { extractError } from '../utils'

function detectBrowserInfo() {
  const ua = navigator.userAgent.toLowerCase()
  const isMobile = /mobile|iphone|ipod|android.*mobile|blackberry|windows phone/i.test(navigator.userAgent)
  const isTablet = /ipad|android(?!.*mobile)/i.test(navigator.userAgent)

  let browser = 'other'
  let label = 'Browser'
  let icon = '🌐'

  if (/edg\/|edge\/|msie|trident\//.test(ua)) {
    browser = 'microsoft'
    label = 'Microsoft Edge / IE'
    icon = '🔵'
  } else if (/chrome/.test(ua) && !/chromium/.test(ua)) {
    browser = 'chrome'
    label = 'Google Chrome'
    icon = '🟡'
  } else if (/firefox/.test(ua)) {
    browser = 'other'
    label = 'Mozilla Firefox'
    icon = '🦊'
  } else if (/safari/.test(ua)) {
    browser = 'other'
    label = 'Safari'
    icon = '🧭'
  }

  const device = isMobile ? 'mobile' : isTablet ? 'tablet' : 'desktop'
  return { browser, label, icon, device }
}

function MobileTimeNotice({ device }) {
  if (device !== 'mobile') return null
  const now = new Date()
  const h = now.getUTCHours()
  const inWindow = h >= 10 && h < 13
  return (
    <div className={`browser-badge mobile-warning`}>
      📱 Mobile device detected — access allowed 10:00 AM – 1:00 PM UTC
      {inWindow
        ? <span style={{color:'#4ade80',marginLeft:'auto'}}>✓ Within window</span>
        : <span style={{color:'#f87171',marginLeft:'auto'}}>✗ Outside window</span>
      }
    </div>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [otpState, setOtpState] = useState(null)
  const { browser, label, icon, device } = detectBrowserInfo()

  const emailRef = useRef()
  const passwordRef = useRef()

  function finishLogin(data) {
    localStorage.setItem('sat_token', data.access_token)
    localStorage.setItem('sat_user', JSON.stringify({ username: data.username }))
    navigate('/')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const email = emailRef.current.value.trim()
    const password = passwordRef.current.value
    if (!email) { setError('Email is required'); return }
    if (!password) { setError('Password is required'); return }

    setLoading(true)
    try {
      const res = await api.post('/auth/login', { email, password })
      if (res.data.requires_otp) {
        setOtpState({
          pendingToken: res.data.pending_token,
          message: res.data.message,
          devOtp: res.data.dev_otp,
        })
      } else {
        finishLogin(res.data)
      }
    } catch (err) {
      setError(extractError(err, 'Login failed. Please try again.'))
    } finally { setLoading(false) }
  }

  const badgeClass = browser === 'microsoft' ? 'microsoft' : browser === 'chrome' ? 'chrome' : 'other'

  return (
    <div className="auth-page">
      {otpState && (
        <OTPModal
          pendingToken={otpState.pendingToken}
          message={otpState.message}
          devOtp={otpState.devOtp}
          onSuccess={finishLogin}
          onClose={() => setOtpState(null)}
        />
      )}
      <div className="auth-card">
        <div className="auth-logo">🛡️</div>
        <h2>Sign In</h2>
        <p className="auth-subtitle">SmartAuthTracker</p>

        <MobileTimeNotice device={device} />

        <div className={`browser-badge ${badgeClass}`}>
          <span>{icon}</span>
          <span>{label}</span>
          <span style={{marginLeft:'auto', fontSize:'0.78rem', opacity:0.8}}>
            {browser === 'microsoft' ? '→ Direct access' : '→ OTP required'}
          </span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Email</label>
            <input ref={emailRef} type="email" name="email" placeholder="john@example.com" autoComplete="email" />
          </div>
          <div className="field">
            <label>Password</label>
            <input ref={passwordRef} type="password" name="password" placeholder="Your password" autoComplete="current-password" />
          </div>
          {error && <p className="err">{error}</p>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        <p className="auth-link">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  )
}
