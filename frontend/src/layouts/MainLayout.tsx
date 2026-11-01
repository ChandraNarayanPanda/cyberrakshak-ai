import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import ChatBot from '../components/ChatBot'
import { useAuth } from '../context/AuthContext'

const TOOLS = [
  { to: '/analyze', label: 'Message and Link', hint: 'Check a suspicious message or link' },
  { to: '/jobguard', label: 'JobGuard AI', hint: 'Check a job or internship offer' },
  { to: '/qr', label: 'QR Checker', hint: 'See where a QR code leads' },
  { to: '/screenshot', label: 'Screenshot Analyzer', hint: 'Read and check a chat screenshot' },
]

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-2.5 py-2 text-sm transition-colors ${
    isActive ? 'bg-electric/20 text-cyan-glow' : 'text-slate-300 hover:text-white'
  }`

const mobileLink = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-3 py-2.5 text-sm ${isActive ? 'bg-electric/20 text-cyan-glow' : 'text-slate-200 hover:bg-white/5'}`

export default function MainLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [toolsOpen, setToolsOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const toolsRef = useRef<HTMLDivElement>(null)

  const closeAll = () => {
    setToolsOpen(false)
    setMenuOpen(false)
  }

  useEffect(() => {
    if (!toolsOpen) return
    function onDown(e: MouseEvent) {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) setToolsOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [toolsOpen])

  async function handleLogout() {
    closeAll()
    await logout()
    navigate('/')
  }

  const toolsActive = TOOLS.some((t) => pathname.startsWith(t.to))

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-electric focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/80 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-2 p-4" aria-label="Main">
          <Link to="/" onClick={closeAll} className="flex items-center gap-2 text-lg font-bold">
            <Logo />
            <span>Cyber<span className="text-gradient">Rakshak</span> AI</span>
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            <NavLink to="/" className={linkClass} end>Home</NavLink>

            <div className="relative" ref={toolsRef} onKeyDown={(e) => e.key === 'Escape' && setToolsOpen(false)}>
              <button
                type="button"
                aria-expanded={toolsOpen}
                aria-controls="tools-menu"
                onClick={() => setToolsOpen((o) => !o)}
                className={`rounded-md px-2.5 py-2 text-sm transition-colors ${toolsActive ? 'bg-electric/20 text-cyan-glow' : 'text-slate-300 hover:text-white'}`}
              >
                Tools <span aria-hidden="true">▾</span>
              </button>
              {toolsOpen && (
                <ul id="tools-menu" className="absolute left-0 top-full z-50 mt-2 w-72 rounded-xl border border-white/15 bg-navy-900/95 p-2 shadow-2xl backdrop-blur">
                  {TOOLS.map((t) => (
                    <li key={t.to}>
                      <NavLink to={t.to} onClick={closeAll} className={({ isActive }) => `block rounded-lg px-3 py-2 ${isActive ? 'bg-electric/20' : 'hover:bg-white/5'}`}>
                        <span className="block text-sm font-medium">{t.label}</span>
                        <span className="block text-xs text-slate-400">{t.hint}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <NavLink to="/awareness" className={linkClass}>Learn</NavLink>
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

          <button
            type="button"
            className="rounded-md border border-white/20 px-3 py-2 text-lg leading-none md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
          </button>
        </nav>

        {menuOpen && (
          <div id="mobile-menu" className="max-h-[80vh] overflow-y-auto border-t border-white/10 px-4 pb-4 pt-2 md:hidden">
            <NavLink to="/" end onClick={closeAll} className={mobileLink}>Home</NavLink>
            <p className="px-3 pb-1 pt-3 text-xs uppercase tracking-wide text-slate-500">Tools</p>
            {TOOLS.map((t) => (
              <NavLink key={t.to} to={t.to} onClick={closeAll} className={mobileLink}>{t.label}</NavLink>
            ))}
            <p className="px-3 pb-1 pt-3 text-xs uppercase tracking-wide text-slate-500">Help</p>
            <NavLink to="/awareness" onClick={closeAll} className={mobileLink}>Learn</NavLink>
            <NavLink to="/emergency" onClick={closeAll} className={mobileLink}>Emergency</NavLink>
            <p className="px-3 pb-1 pt-3 text-xs uppercase tracking-wide text-slate-500">Account</p>
            {user ? (
              <>
                <NavLink to="/dashboard" onClick={closeAll} className={mobileLink}>Dashboard</NavLink>
                <NavLink to="/my-reports" onClick={closeAll} className={mobileLink}>My Reports</NavLink>
                <NavLink to="/privacy-center" onClick={closeAll} className={mobileLink}>Privacy Center</NavLink>
                <button type="button" onClick={handleLogout} className="mt-2 w-full rounded-md border border-white/20 px-3 py-2.5 text-left text-sm hover:border-cyan-glow">
                  Log out ({user.displayName})
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={closeAll} className={mobileLink}>Log in</NavLink>
                <NavLink to="/register" onClick={closeAll} className={mobileLink}>Sign up</NavLink>
              </>
            )}
          </div>
        )}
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

