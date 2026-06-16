import { useEffect, useState } from 'react'
import api from '../api'

function browserIcon(b) {
  return b === 'chrome' ? '🟡' : b === 'microsoft' ? '🔵' : b === 'firefox' ? '🦊' : b === 'safari' ? '🧭' : '🌐'
}

function deviceIcon(d) {
  return d === 'mobile' ? '📱' : d === 'tablet' ? '📟' : '🖥️'
}

function osIcon(os) {
  const o = os.toLowerCase()
  if (o.includes('windows')) return '🪟'
  if (o.includes('macos')) return '🍎'
  if (o.includes('android')) return '🤖'
  if (o.includes('ios')) return '📱'
  if (o.includes('linux')) return '🐧'
  return '💻'
}

export default function Profile() {
  const [profile, setProfile] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/profile/me'),
      api.get('/profile/login-history'),
    ]).then(([pRes, hRes]) => {
      setProfile(pRes.data)
      setHistory(hRes.data.history || [])
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="page">
        <div className="empty-state"><div className="empty-icon">⏳</div><p>Loading profile…</p></div>
      </div>
    )
  }

  const successCount = history.filter(h => h.status === 'success').length
  const deniedCount = history.filter(h => h.status === 'denied').length
  const pendingCount = history.filter(h => h.status === 'otp_pending').length

  return (
    <div className="page">
      <div className="page-header">
        <h1>My Profile</h1>
        <p>Account details and login security history</p>
      </div>

      {/* Profile header */}
      <div className="profile-header">
        <div className="avatar">👤</div>
        <div className="profile-info">
          <h2>{profile?.username}</h2>
          <p>📧 {profile?.email}</p>
          {profile?.created_at && (
            <p style={{marginTop:'0.2rem', fontSize:'0.8rem'}}>
              Member since {new Date(profile.created_at).toLocaleDateString()}
            </p>
          )}
        </div>
        <div style={{marginLeft:'auto', display:'flex', flexDirection:'column', gap:'0.5rem', alignItems:'flex-end'}}>
          <div style={{display:'flex', gap:'1rem'}}>
            <div style={{textAlign:'center'}}>
              <div style={{fontSize:'1.4rem', fontWeight:700, color:'var(--success)'}}>{successCount}</div>
              <div style={{fontSize:'0.75rem', color:'var(--text-muted)'}}>Successful</div>
            </div>
            <div style={{textAlign:'center'}}>
              <div style={{fontSize:'1.4rem', fontWeight:700, color:'var(--danger)'}}>{deniedCount}</div>
              <div style={{fontSize:'0.75rem', color:'var(--text-muted)'}}>Denied</div>
            </div>
            <div style={{textAlign:'center'}}>
              <div style={{fontSize:'1.4rem', fontWeight:700, color:'var(--warning)'}}>{pendingCount}</div>
              <div style={{fontSize:'0.75rem', color:'var(--text-muted)'}}>OTP Pending</div>
            </div>
          </div>
        </div>
      </div>

      {/* Auth policy info */}
      <div className="cards-grid" style={{marginBottom:'1.5rem'}}>
        <div className="stat-card">
          <div className="stat-icon">🟡</div>
          <div className="stat-label">Chrome Browser</div>
          <div className="stat-value" style={{fontSize:'0.95rem'}}>OTP via Email</div>
          <div className="stat-sub">Email verification required every login</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🔵</div>
          <div className="stat-label">Microsoft Edge / IE</div>
          <div className="stat-value" style={{fontSize:'0.95rem'}}>Direct Access</div>
          <div className="stat-sub">No additional verification needed</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📱</div>
          <div className="stat-label">Mobile Devices</div>
          <div className="stat-value" style={{fontSize:'0.95rem'}}>10 AM – 1 PM UTC</div>
          <div className="stat-sub">Time-restricted access window</div>
        </div>
      </div>

      {/* Login history table */}
      <div className="history-card">
        <div className="history-card-header">
          <h3>Login History</h3>
          <span className="history-count">{history.length} records</span>
        </div>
        {history.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <p>No login history found</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date & Time (UTC)</th>
                  <th>Browser</th>
                  <th>OS</th>
                  <th>Device</th>
                  <th>IP Address</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map(h => (
                  <tr key={h.id}>
                    <td style={{fontFamily:'monospace', fontSize:'0.8rem', whiteSpace:'nowrap'}}>
                      {new Date(h.timestamp).toUTCString().replace(' GMT', '')}
                    </td>
                    <td>
                      <span style={{display:'flex', alignItems:'center', gap:'0.4rem'}}>
                        {browserIcon(h.browser)}
                        <span style={{textTransform:'capitalize'}}>{h.browser}</span>
                      </span>
                    </td>
                    <td>
                      <span style={{display:'flex', alignItems:'center', gap:'0.4rem'}}>
                        {osIcon(h.os)} {h.os}
                      </span>
                    </td>
                    <td>
                      <span className="device-chip">
                        {deviceIcon(h.device_type)}
                        <span style={{textTransform:'capitalize'}}>{h.device_type}</span>
                      </span>
                    </td>
                    <td style={{fontFamily:'monospace', fontSize:'0.8rem'}}>{h.ip_address}</td>
                    <td>
                      <div>
                        <span className={`badge ${h.status === 'success' ? 'success' : h.status === 'denied' ? 'denied' : 'pending'}`}>
                          {h.status === 'success' ? '✓' : h.status === 'denied' ? '✗' : '⏳'}
                          {' '}{h.status === 'otp_pending' ? 'OTP Pending' : h.status}
                        </span>
                        {h.denial_reason && (
                          <div style={{fontSize:'0.72rem', color:'var(--danger)', marginTop:'0.2rem', maxWidth:'180px', lineHeight:1.3}}>
                            {h.denial_reason}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
