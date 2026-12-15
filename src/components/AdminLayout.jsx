import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import { cx, Button } from './ui.jsx'
import { useStore } from '../store.jsx'
import { initials } from '../lib/format.js'

const NAV = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/people', label: 'People & cohorts' },
  { to: '/admin/opportunities', label: 'Internships & learnerships' },
  { to: '/admin/courses', label: 'Courses & assessments' },
  { to: '/admin/bursaries', label: 'Bursaries' },
  { to: '/admin/coaching', label: 'Coaching' },
  { to: '/admin/notifications', label: 'Notifications' },
  { to: '/admin/reports', label: 'Reports' },
]

export default function AdminLayout() {
  const { state, signOut, resetDemo } = useStore()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const openFlags = state.flags.filter((f) => f.status === 'open').length

  const menu = (
    <nav className="flex flex-col gap-1 px-3" aria-label="Admin sections">
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.end}
          onClick={() => setOpen(false)}
          className={({ isActive }) => cx('flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors', isActive ? 'bg-globe text-white' : 'text-white/80 hover:bg-white/10')}
        >
          {n.label}
          {n.to === '/admin/coaching' && openFlags > 0 && <span className="rounded-full bg-ochre px-1.5 text-xs font-bold text-navy">{openFlags}</span>}
        </NavLink>
      ))}
    </nav>
  )

  const sidebar = (
    <div className="flex h-full flex-col bg-navy py-6 text-white">
      <div className="mb-8 px-6">
        <div className="text-xl font-extrabold tracking-[0.18em]">AWRISE</div>
        <span className="mt-1 inline-block rounded bg-white/15 px-2 py-0.5 text-[10px] font-bold tracking-widest">ADMIN PORTAL</span>
      </div>
      {menu}
      <div className="mt-auto space-y-3 px-6 pt-8">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-ochre text-sm font-extrabold text-navy">{initials(state.session?.name || 'A')}</span>
          <div className="text-xs leading-tight">
            <div className="font-bold">{state.session?.name}</div>
            <div className="text-white/60">Programme administrator</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => { signOut(); nav('/signin') }}>Sign out</Button>
          <Button size="sm" variant="ghost" className="!text-white/70 hover:!bg-white/10" title="Restore the original sample data" onClick={() => { if (confirm('Restore the original sample data? Your changes in this browser will be lost.')) resetDemo() }}>Reset demo</Button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen md:grid md:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-screen md:block">{sidebar}</aside>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy px-4 py-3 text-white md:hidden">
        <span className="font-extrabold tracking-[0.18em]">AWRISE <span className="ml-1 text-[10px] tracking-widest text-white/70">ADMIN</span></span>
        <button type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-lg px-3 py-1.5 text-sm font-semibold ring-1 ring-white/30">Menu</button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setOpen(false)}>
          <div className="h-full w-72 max-w-[85vw]" onClick={(e) => e.stopPropagation()}>{sidebar}</div>
        </div>
      )}
      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-8">
        <Outlet />
        <p className="mt-10 text-center text-xs text-mute">AWRISE LMS · Admin prototype · sample data only · changes are saved in this browser</p>
      </main>
    </div>
  )
}
