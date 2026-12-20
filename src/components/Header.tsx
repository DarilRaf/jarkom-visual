import { NavLink } from 'react-router-dom'

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 rounded-md border-2 px-2 py-1 text-sm font-bold whitespace-nowrap sm:px-2.5 ${
    isActive ? 'border-ink bg-hi shadow-[2px_2px_0_0_var(--color-ink)]' : 'border-transparent text-ink-2 hover:border-ink hover:bg-card'
  }`

export function Header() {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b-2 border-ink bg-paper px-3 sm:gap-5 sm:px-4">
      <NavLink to="/" className="shrink-0 -rotate-2 rounded-md border-2 border-ink bg-ink px-1.5 py-0.5 font-display text-sm font-extrabold text-paper">
        jarkom<span className="text-hi">.visual</span>
      </NavLink>
      <nav className="-my-1 flex min-w-0 gap-0.5 overflow-x-auto py-1 sm:gap-1">
        <NavLink to="/layers" className={linkCls}>
          Peta<span className="hidden sm:inline"> Layer</span>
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
          className="hidden font-mono text-xs text-muted underline decoration-2 underline-offset-4 hover:text-ink sm:inline"
        >
          GitHub ↗
        </a>
      </nav>
    </header>
  )
}
