import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import ChatBot from '../components/ChatBot'
import VerifyBanner from '../components/VerifyBanner'
import ServiceBanner from '../components/ServiceBanner'
import ErrorBoundary from '../components/ErrorBoundary'
import { useAuth } from '../context/AuthContext'

const TOOLS = [
  { to: '/analyze', label: 'Message and Link', hint: 'Check a suspicious message or link' },
  { to: '/jobguard', label: 'JobGuard AI', hint: 'Check a job or internship offer' },
  { to: '/qr', label: 'QR Checker', hint: 'See where a QR code leads' },
  { to: '/screenshot', label: 'Screenshot Analyzer', hint: 'Read and check a chat screenshot' },
]

const SITE = 'CyberRakshak AI'
const TITLES: [string, string][] = [
  ['/analyze', 'Check a message or link'],
  ['/jobguard', 'JobGuard: check a job offer'],
  ['/qr', 'QR Safety Checker'],
  ['/screenshot', 'Screenshot Analyzer'],
  ['/emergency', 'Emergency Response Center'],
  ['/awareness/quiz', 'Scam safety quiz'],
  ['/awareness', 'Cyber Awareness Hub'],
  ['/community/report', 'Report to Community Watch'],
  ['/community', 'Community Watch'],
  ['/dashboard', 'Dashboard'],
  ['/my-reports', 'My Reports'],
  ['/privacy-center', 'Privacy Center'],
  ['/privacy', 'Privacy Policy'],
  ['/terms', 'Terms of Use'],
  ['/security', 'Security'],
  ['/admin', 'Administrator'],
  ['/login', 'Log in'],
  ['/register', 'Sign up'],
  ['/verify-email', 'Verify email'],
  ['/forgot-password', 'Forgot password'],
  ['/reset-password', 'Reset password'],
  ['/unavailable', 'Service unavailable'],
]

function titleFor(pathname: string): string {
  if (pathname === '/') return `${SITE} · Your Guardian in the Digital World`
  const hit = TITLES.find(([p]) => pathname === p || pathname.startsWith(p + '/'))
  return hit ? `${hit[1]} · ${SITE}` : `Page not found · ${SITE}`
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-2.5 py-2 text-sm transition-colors ${
    isActive ? 'bg-electric/20 text-cyan-glow' : 'text-slate-300 hover:text-white'
  }`

const mobileLink = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-3 py-2.5 text-sm ${isActive ? 'bg-electric/20 text-cyan-glow' : 'text-slate-200 hover:bg-white/5'}`

const menuItem = ({ isActive }: { isActive: boolean }) =>
  `block rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-electric/20' : 'hover:bg-white/5'}`

function Dropdown({ id, label, active, children, alignRight = false }: { id: string; label: ReactNode; active: boolean; children: (close: () => void) => ReactNode; alignRight?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  return (
    <div
      className="relative"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false)
          buttonRef.current?.focus()
        }
      }}
      onBlur={(e) => {
        // Close when keyboard focus moves outside the menu.
        if (open && !ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={`rounded-md px-2.5 py-2 text-sm transition-colors ${active ? 'bg-electric/20 text-cyan-glow' : 'text-slate-300 hover:text-white'}`}
      >
        {label} <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <ul id={id} className={`absolute top-full z-50 mt-2 w-72 rounded-xl border border-white/15 bg-navy-900/95 p-2 shadow-2xl backdrop-blur ${alignRight ? 'right-0' : 'left-0'}`}>
          {children(() => setOpen(false))}
        </ul>
      )}
    </div>
  )
}

export default function MainLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)
  const mainRef = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  // On every page change: set the tab title, and move keyboard and screen-reader focus to the new page.
  useEffect(() => {
    document.title = titleFor(pathname)
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    if (!window.location.hash) mainRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [pathname])

  async function handleLogout() {
    closeMenu()
    await logout()
    navigate('/')
  }

  const isAdmin = !!user && user.role === 'admin'
  const toolsActive = TOOLS.some((t) => pathname.startsWith(t.to))
  const accountActive = ['/dashboard', '/my-reports', '/privacy-center', '/security', '/admin'].some((p) => pathname.startsWith(p))

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-electric focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/80 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-2 p-4" aria-label="Main">
          <Link to="/" onClick={closeMenu} className="flex items-center gap-2 text-lg font-bold">
            <Logo />
            <span>Cyber<span className="text-gradient">Rakshak</span> AI</span>
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            <NavLink to="/" className={linkClass} end>Home</NavLink>

            <Dropdown id="tools-menu" label="Tools" active={toolsActive}>
              {(close) =>
                TOOLS.map((t) => (
                  <li key={t.to}>
                    <NavLink to={t.to} onClick={close} className={({ isActive }) => `block rounded-lg px-3 py-2 ${isActive ? 'bg-electric/20' : 'hover:bg-white/5'}`}>
                      <span className="block text-sm font-medium">{t.label}</span>
                      <span className="block text-xs text-slate-400">{t.hint}</span>
                    </NavLink>
                  </li>
                ))
              }
            </Dropdown>

            <NavLink to="/awareness" className={linkClass}>Learn</NavLink>
            <NavLink to="/community" className={linkClass}>Community</NavLink>
            <NavLink to="/emergency" className={linkClass}>Emergency</NavLink>

            {user ? (
              <Dropdown id="account-menu" label={<span className="inline-block max-w-[9rem] truncate align-bottom">{user.displayName}</span>} active={accountActive} alignRight>
                {(close) => (
                  <>
                    <li><NavLink to="/dashboard" onClick={close} className={menuItem}>Dashboard</NavLink></li>
                    <li><NavLink to="/my-reports" onClick={close} className={menuItem}>My Reports</NavLink></li>
                    <li><NavLink to="/security" onClick={close} className={menuItem}>Security</NavLink></li>
                    <li><NavLink to="/privacy-center" onClick={close} className={menuItem}>Privacy Center</NavLink></li>
                    {isAdmin && <li><NavLink to="/admin" onClick={close} className={menuItem}>Administrator</NavLink></li>}
                    <li>
                      <button type="button" onClick={() => { close(); void handleLogout() }} className="mt-1 block w-full rounded-lg border-t border-white/10 px-3 py-2 text-left text-sm hover:bg-white/5">
                        Log out
                      </button>
                    </li>
                  </>
                )}
              </Dropdown>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>Log in</NavLink>
                <Link to="/register" className="rounded-md bg-electric px-3 py-1.5 text-sm font-medium hover:bg-blue-500">Sign up</Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="rounded-md border border-white/20 px-3 py-2 text-lg leading-none lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span aria-hidden="true">{menuOpen ? '✕' : '☰'}</span>
          </button>
        </nav>

        {menuOpen && (
          <div id="mobile-menu" onKeyDown={(e) => e.key === 'Escape' && closeMenu()} className="max-h-[80vh] overflow-y-auto border-t border-white/10 px-4 pb-4 pt-2 lg:hidden">
            <NavLink to="/" end onClick={closeMenu} className={mobileLink}>Home</NavLink>
            <p className="px-3 pb-1 pt-3 text-xs uppercase tracking-wide text-slate-500">Tools</p>
            {TOOLS.map((t) => (
              <NavLink key={t.to} to={t.to} onClick={closeMenu} className={mobileLink}>{t.label}</NavLink>
            ))}
            <p className="px-3 pb-1 pt-3 text-xs uppercase tracking-wide text-slate-500">Learn and help</p>
            <NavLink to="/awareness" onClick={closeMenu} className={mobileLink}>Learn</NavLink>
            <NavLink to="/community" onClick={closeMenu} className={mobileLink}>Community</NavLink>
            <NavLink to="/emergency" onClick={closeMenu} className={mobileLink}>Emergency</NavLink>
            <p className="px-3 pb-1 pt-3 text-xs uppercase tracking-wide text-slate-500">Account</p>
            {user ? (
              <>
                <NavLink to="/dashboard" onClick={closeMenu} className={mobileLink}>Dashboard</NavLink>
                <NavLink to="/my-reports" onClick={closeMenu} className={mobileLink}>My Reports</NavLink>
                <NavLink to="/security" onClick={closeMenu} className={mobileLink}>Security</NavLink>
                <NavLink to="/privacy-center" onClick={closeMenu} className={mobileLink}>Privacy Center</NavLink>
                {isAdmin && <NavLink to="/admin" onClick={closeMenu} className={mobileLink}>Administrator</NavLink>}
                <button type="button" onClick={handleLogout} className="mt-2 w-full rounded-md border border-white/20 px-3 py-2.5 text-left text-sm hover:border-cyan-glow">
                  Log out ({user.displayName})
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={closeMenu} className={mobileLink}>Log in</NavLink>
                <NavLink to="/register" onClick={closeMenu} className={mobileLink}>Sign up</NavLink>
              </>
            )}
          </div>
        )}
      </header>
      <ServiceBanner />
      <VerifyBanner />

      <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 focus:outline-none">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <ChatBot />
      <footer className="border-t border-white/10 px-4 pb-28 pt-8 text-center text-xs text-slate-400 sm:pb-8">
        <p>CyberRakshak AI · Under construction · No tool can detect every scam.</p>
        <p className="mt-1">
          In India, if you have been defrauded, call <a href="tel:1930" className="underline hover:text-cyan-glow">1930</a> or visit{' '}
          <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer" className="underline hover:text-cyan-glow">cybercrime.gov.in</a>.
        </p>
        <nav aria-label="Legal and help" className="mt-3">
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2">
            <li><Link to="/privacy" className="underline hover:text-cyan-glow">Privacy Policy</Link></li>
            <li><Link to="/terms" className="underline hover:text-cyan-glow">Terms of Use</Link></li>
            <li><Link to="/privacy-center" className="underline hover:text-cyan-glow">Privacy Center</Link></li>
            <li><Link to="/emergency" className="underline hover:text-cyan-glow">Emergency help</Link></li>
          </ul>
        </nav>
      </footer>
    </div>
  )
}
