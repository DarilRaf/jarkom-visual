import { NavLink } from 'react-router-dom'

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 text-sm ${isActive ? 'bg-slate-800 text-amber-300' : 'text-slate-300 hover:text-slate-50'}`

export function Header() {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 sm:gap-4 border-b border-slate-800 bg-slate-950 px-4">
      <NavLink to="/" className="font-bold tracking-tight text-slate-50">
        <span className="text-amber-300">jarkom</span>.visual
      </NavLink>
      <nav className="flex gap-1">
        <NavLink to="/layers" className={linkCls}>
          Peta Layer
        </NavLink>
        <NavLink to="/journey" className={linkCls}>
          Journey
        </NavLink>
        <NavLink to="/lab" className={linkCls}>
          Lab
        </NavLink>
        <NavLink to="/exam" className={linkCls}>
          Ujian
        </NavLink>
      </nav>
      <nav className="ml-auto">
        <a
          href="https://github.com/DarilRaf/jarkom-visual"
          target="_blank"
          rel="noreferrer"
          className="hidden text-sm text-slate-400 hover:text-slate-100 sm:inline"
        >
          GitHub
        </a>
      </nav>
    </header>
  )
}
