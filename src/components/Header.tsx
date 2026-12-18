import { NavLink } from 'react-router-dom'

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 text-sm ${isActive ? 'bg-slate-800 text-amber-300' : 'text-slate-300 hover:text-slate-50'}`

export function Header() {
  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-slate-800 bg-slate-950 px-4">
      <NavLink to="/" className="font-bold tracking-tight text-slate-50">
        <span className="text-amber-300">jarkom</span>.visual
      </NavLink>
      <nav className="flex gap-1">
        <NavLink to="/layers" className={linkCls}>
          Peta Layer
        </NavLink>
        <span className="cursor-not-allowed rounded-md px-3 py-1.5 text-sm text-slate-600" title="Menyusul di M1">
          Journey
        </span>
        <span className="cursor-not-allowed rounded-md px-3 py-1.5 text-sm text-slate-600" title="Menyusul di M3">
          Lab
        </span>
      </nav>
    </header>
  )
}
