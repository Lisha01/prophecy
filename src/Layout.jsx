import { NavLink, Outlet } from 'react-router-dom'
import {
  MagnifyingGlass,
  Database,
  Plus,
  CubeFocus,
  Clock,
  Pulse,
  TreeStructure,
  DownloadSimple,
  Buildings,
  Question,
} from '@phosphor-icons/react'

const primaryNav = [
  { icon: MagnifyingGlass, label: 'Search', to: '/search' },
  { icon: Database, label: 'Metadata', to: '/metadata' },
  { icon: Plus, label: 'New', to: '/projects/new' },
  { icon: CubeFocus, label: 'Projects', to: '/projects' },
  { icon: Clock, label: 'Recent', to: '/recent' },
  { icon: Pulse, label: 'Activity', to: '/activity' },
  { icon: TreeStructure, label: 'Lineage', to: '/lineage' },
  { icon: DownloadSimple, label: 'Downloads', to: '/downloads' },
]

const footerNav = [
  { icon: Buildings, label: 'Organization', to: '/org' },
  { icon: Question, label: 'Help', to: '/help' },
]

function Logomark() {
  return (
    <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-amber-400 via-orange-500 to-primary-500">
      <div className="h-3 w-3 rounded-sm bg-white/90" />
    </div>
  )
}

function NavItem({ icon: Icon, label, to }) {
  return (
    <NavLink
      to={to}
      aria-label={label}
      className={({ isActive }) =>
        `flex h-10 w-10 items-center justify-center rounded-md transition-colors ${
          isActive
            ? 'bg-primary-500 text-white'
            : 'text-neutral-400 hover:bg-white/5 hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <Icon size={22} weight={isActive ? 'fill' : 'regular'} />
      )}
    </NavLink>
  )
}

function Sidebar() {
  return (
    <aside className="flex h-screen w-[52px] shrink-0 flex-col items-center justify-between bg-ink-900 py-3">
      <div className="flex flex-col items-center gap-6">
        <div className="px-1">
          <Logomark />
        </div>
        <nav className="flex flex-col items-center gap-2">
          {primaryNav.map((item) => (
            <NavItem key={item.label} {...item} />
          ))}
        </nav>
      </div>
      <div className="flex flex-col items-center gap-6">
        <nav className="flex flex-col items-center gap-2">
          {footerNav.map((item) => (
            <NavItem key={item.label} {...item} />
          ))}
        </nav>
        <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-primary-300 to-primary-600 text-xs font-semibold text-white ring-1 ring-black/10">
          AS
        </div>
      </div>
    </aside>
  )
}

export default function Layout() {
  return (
    <div className="flex h-screen w-full bg-white">
      <Sidebar />
      <main className="flex flex-1 flex-col overflow-hidden">
        <Outlet />
      </main>
    </div>
  )
}
