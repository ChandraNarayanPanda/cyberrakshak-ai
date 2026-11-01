import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import ChatBot from '../components/ChatBot'
import { useAuth } from '../context/AuthContext'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-2.5 py-2 text-sm transition-colors ${
    isActive ? 'bg-electric/20 text-cyan-glow' : 'text-slate-300 hover:text-white'
  }`

export default function MainLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-electric focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/80 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 p-4" aria-label="Main">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold">
            <Logo />
            <span>Cyber<span className="text-gradient">Rakshak</span> AI</span>
          </Link>
          <div className="flex flex-wrap items-center gap-1">
            <NavLink to="/" className={linkClass} end>Home</NavLink>
            <NavLink to="/analyze" className={linkClass}>Analyze</NavLink>
            <NavLink to="/jobguard" className={linkClass}>JobGuard</NavLink>
            <NavLink to="/qr" className={linkClass}>QR Checker</NavLink>
            <NavLink to="/emergency" className={linkClass}>Emergency</NavLink>
            {user ? (
              <>
                <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>
                <NavLink to="/my-reports" className={linkClass}>My Reports</NavLink>
                <span className="hidden max-w-[12rem] truncate px-2 text-sm text-slate-400 2xl:inline" title={user.displayName}>Hi, {user.displayName}</span>
                <button type="button" onClick={handleLogout} className="rounded-md border border-white/20 px-3 py-1.5 text-sm hover:border-cyan-glow hover:text-cyan-glow">
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>Log in</NavLink>
                <Link to="/register" className="rounded-md bg-electric px-3 py-1.5 text-sm font-medium hover:bg-blue-500">Sign up</Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <ChatBot />
      <footer className="border-t border-white/10 px-4 py-8 text-center text-xs text-slate-500">
        <p>CyberRakshak AI · Under construction · No tool can detect every scam.</p>
        <p className="mt-1">In India, if you have been defrauded, call 1930 or visit cybercrime.gov.in.</p>
        <p className="mt-2"><Link to="/privacy-center" className="underline hover:text-cyan-glow">Privacy Center</Link></p>
      </footer>
    </div>
  )
}





