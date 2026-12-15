import { Link, NavLink } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { BookOpen, Briefcase, LayoutGrid, Route } from 'lucide-react'
import ThemeToggle from './ThemeToggle'
import PhoneButton from './PhoneButton'
import SyncStatus from './SyncStatus'

const ONGLETS = [
  { to: '/', label: 'Mon parcours', icone: Route, end: true },
  { to: '/modules', label: 'Modules', icone: LayoutGrid },
  { to: '/codex', label: 'Codex', icone: BookOpen },
  { to: '/objectif', label: 'Mon objectif', icone: Briefcase },
]

/**
 * En-tête des écrans principaux : marque, navigation par onglets, titre de la page.
 * Le bouton de thème est discret et séparé de la navigation (priorité différente).
 */
export default function AppHeader({ title, subtitle }) {
  return (
    <header className="mb-8">
      <div className="flex items-center justify-between gap-4">
        <Link to="/" className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight min-w-0">
          <img
            src={import.meta.env.BASE_URL + 'icon.svg'}
            alt=""
            width="32"
            height="32"
            className="w-8 h-8 rounded-lg"
          />
          <span className="hidden sm:inline">Legendary DevOps</span>
        </Link>
        <div className="flex items-center gap-1">
          <SyncStatus />
          <PhoneButton />
          <ThemeToggle subtle />
          <Link
            to="/parametres"
            aria-label="Paramètres"
            title="Paramètres"
            data-testid="lien-parametres"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
          >
            <Settings size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <nav
        aria-label="Navigation principale"
        className="mt-3 flex gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {ONGLETS.map(({ to, label, icone: Icone, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              'inline-flex items-center gap-2 px-2 sm:px-4 py-2.5 whitespace-nowrap shrink-0 text-[13px] sm:text-sm -mb-px border-b-2 font-semibold transition-colors ' +
              (isActive
                ? 'border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300 dark:text-slate-400 dark:hover:text-white dark:hover:border-slate-600')
            }
          >
            <Icone size={16} aria-hidden="true" className="hidden sm:block" />
            {label}
          </NavLink>
        ))}
      </nav>
      <h1 className="text-3xl font-extrabold mt-8">{title}</h1>
      {subtitle && <p className="muted mt-1 max-w-prose">{subtitle}</p>}
    </header>
  )
}
