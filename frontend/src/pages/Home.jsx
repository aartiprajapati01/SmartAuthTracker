import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'

export default function Home() {
  const [profile, setProfile] = useState(null)
  const [history, setHistory] = useState([])
  const stored = JSON.parse(localStorage.getItem('sat_user') || '{}')

  useEffect(() => {
    api.get('/auth/me').then(r => setProfile(r.data)).catch(() => {})
    api.get('/profile/login-history').then(r => setHistory(r.data.history || [])).catch(() => {})
  }, [])

  const lastLogin = history.find(h => h.status === 'success')
  const successCount = history.filter(h => h.status === 'success').length
  const deniedCount = history.filter(h => h.status === 'denied').length

  function browserIcon(b) {
    return b === 'chrome' ? '🟡' : b === 'microsoft' ? '🔵' : '🌐'
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Welcome back, {stored.username || profile?.username || '…'} 👋</h1>
        <p>Your account activity and security summary</p>
      </div>

      <div className="cards-grid">
        <div className="stat-card accent">
          <div className="stat-icon">✅</div>
          <div className="stat-label">Successful Logins</div>
          <div className="stat-value">{successCount}</div>
          <div className="stat-sub">Last 25 sessions</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🚫</div>
          <div className="stat-label">Denied Attempts</div>
          <div className="stat-value">{deniedCount}</div>
          <div className="stat-sub">Mobile time restriction</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🌐</div>
          <div className="stat-label">Last Login Browser</div>
          <div className="stat-value" style={{fontSize:'1rem'}}>
            {lastLogin ? `${browserIcon(lastLogin.browser)} ${lastLogin.browser}` : '—'}
          </div>
          <div className="stat-sub">{lastLogin ? lastLogin.device_type : 'No sessions yet'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📍</div>
          <div className="stat-label">Last IP Address</div>
          <div className="stat-value" style={{fontSize:'1rem', fontFamily:'monospace'}}>
            {lastLogin?.ip_address || '—'}
          </div>
          <div className="stat-sub">
            {lastLogin
              ? new Date(lastLogin.timestamp).toLocaleString()
              : 'No sessions yet'}
          </div>
        </div>
      </div>

      <div className="history-card">
        <div className="history-card-header">
          <h3>Recent Login Activity</h3>
          <Link to="/profile" style={{fontSize:'0.85rem', color:'var(--primary)', textDecoration:'none'}}>
            View full history →
          </Link>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Browser</th>
                <th>Device</th>
                <th>IP Address</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr className="loading-row"><td colSpan={5}>No login history yet</td></tr>
              ) : history.slice(0, 5).map(h => (
                <tr key={h.id}>
                  <td style={{fontFamily:'monospace', fontSize:'0.82rem'}}>{new Date(h.timestamp).toLocaleString()}</td>
                  <td>{browserIcon(h.browser)} {h.browser}</td>
                  <td className="device-chip">
                    {h.device_type === 'mobile' ? '📱' : h.device_type === 'tablet' ? '📟' : '🖥️'} {h.device_type}
                  </td>
                  <td style={{fontFamily:'monospace', fontSize:'0.82rem'}}>{h.ip_address}</td>
                  <td>
                    <span className={`badge ${h.status === 'success' ? 'success' : h.status === 'denied' ? 'denied' : 'pending'}`}>
                      {h.status === 'success' ? '✓' : h.status === 'denied' ? '✗' : '⏳'} {h.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
