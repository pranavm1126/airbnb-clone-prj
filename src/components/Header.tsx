import { Menu, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Header() {
  const { user } = useAuth()
  return (
    <header className="site-header">
      <Link to="/" className="brand" aria-label="Stayfinder home">
        <span className="brand-mark">s</span>
        <span>stayfinder</span>
      </Link>
      <Link to="/" className="header-center">Find your next stay</Link>
      <nav className="header-actions" aria-label="Main navigation">
        {user ? (
          <>
            <Link to="/dashboard" className="host-link">{user.role === 'host' ? 'Host dashboard' : 'My trips'}</Link>
            <Link to="/dashboard" className="profile-menu" aria-label="Open dashboard">
              <Menu size={18} /><UserRound size={20} /><span className="sr-only">Open dashboard</span>
            </Link>
          </>
        ) : (
          <>
            <Link to="/auth?mode=register" className="host-link">Become a host</Link>
            <Link to="/auth" className="profile-menu" aria-label="Sign in">
              <Menu size={18} /><UserRound size={20} />
            </Link>
          </>
        )}
      </nav>
    </header>
  )
}
