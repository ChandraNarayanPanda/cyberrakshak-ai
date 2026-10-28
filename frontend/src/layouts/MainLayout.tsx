import { NavLink, Outlet } from 'react-router-dom'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-2 rounded-md text-sm ${
    isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
  }`

export default function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800">
        <nav className="max-w-6xl mx-auto flex items-center justify-between p-4">
          <span className="text-lg font-bold">
            🛡️ Cyber<span className="text-cyan-300">Rakshak</span> AI
          </span>
          <div className="flex gap-2">
            <NavLink to="/" className={linkClass} end>Home</NavLink>
            <NavLink to="/analyze" className={linkClass}>Analyze</NavLink>
            <NavLink to="/emergency" className={linkClass}>Emergency</NavLink>
          </div>
        </nav>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full p-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-800 p-4 text-center text-xs text-slate-500">
        CyberRakshak AI · Under construction · No tool can detect every scam.
      </footer>
    </div>
  )
}