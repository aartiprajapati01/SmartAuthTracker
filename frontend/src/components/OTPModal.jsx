import { useState, useEffect } from 'react'
import api from '../api'

const RESEND_COOLDOWN = 30

export default function OTPModal({ pendingToken, message, devOtp, onSuccess, onClose }) {
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resendSeconds, setResendSeconds] = useState(RESEND_COOLDOWN)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (resendSeconds <= 0) return
    const t = setTimeout(() => setResendSeconds(s => s - 1), 1000)
    return () => clearTimeout(t)
  }, [resendSeconds])

  async function handleVerify(e) {
    e.preventDefault()
    if (otp.length !== 6) { setError('Please enter the 6-digit OTP'); return }
    setError(''); setLoading(true)
    try {
      const res = await api.post('/auth/verify-login-otp', { pending_token: pendingToken, otp_code: otp })
      onSuccess(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid OTP. Please try again.')
      setOtp('')
    } finally { setLoading(false) }
  }

  async function handleResend() {
    setResending(true); setError('')
    try {
      const res = await api.post('/auth/resend-login-otp', { pending_token: pendingToken })
      setResendSeconds(RESEND_COOLDOWN)
      if (res.data.dev_otp) {
        setError('')
        alert(`[DEV] New OTP: ${res.data.dev_otp}`)
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to resend OTP')
    } finally { setResending(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-icon">📧</div>
        <h3>Verify Your Identity</h3>
        <p className="modal-desc">
          {message}<br />
          {devOtp && <><strong style={{color: '#fbbf24'}}>[DEV] OTP: {devOtp}</strong></>}
        </p>
        <form onSubmit={handleVerify}>
          <input
            className="otp-input"
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="000000"
            value={otp}
            onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            onKeyDown={e => {
              const allowed = ['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Enter']
              if (!allowed.includes(e.key) && !/^[0-9]$/.test(e.key)) e.preventDefault()
            }}
            autoFocus
          />
          {error && <p className="err">{error}</p>}
          <div className="modal-actions">
            <button type="submit" className="btn-primary" disabled={loading || otp.length !== 6}>
              {loading ? 'Verifying…' : 'Verify & Login'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={resendSeconds > 0 || resending}
              onClick={handleResend}
            >
              {resending ? 'Sending…' : resendSeconds > 0 ? `Resend OTP (${resendSeconds}s)` : 'Resend OTP'}
            </button>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
