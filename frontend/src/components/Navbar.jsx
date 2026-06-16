import { Link, useNavigate, useLocation } from 'react-router-dom'

export default function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = JSON.parse(localStorage.getItem('sat_user') || '{}')

  function logout() {
    localStorage.removeItem('sat_token')
    localStorage.removeItem('sat_user')
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <span className="nav-logo">🛡️</span>
        <span className="nav-title">SmartAuthTracker</span>
      </div>
      <div className="nav-links">
        <Link to="/" className={location.pathname === '/' ? 'nav-link active' : 'nav-link'}>
          Home
        </Link>
        <Link to="/profile" className={location.pathname === '/profile' ? 'nav-link active' : 'nav-link'}>
          Profile
        </Link>
      </div>
      <div className="nav-user">
        <span className="nav-username">👤 {user.username}</span>
        <button className="btn-logout" onClick={logout}>Logout</button>
      </div>
    </nav>
  )
}
