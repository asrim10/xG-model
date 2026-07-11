'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

const NAV_ITEMS = [
  {
    label: 'Model Dashboard',
    href: '/',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
      </svg>
    ),
  },
  {
    label: 'Game Analysis',
    href: '/games',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
      </svg>
    ),
  },
]

export default function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={`${
        collapsed ? 'w-16' : 'w-56'
      } hidden lg:flex flex-col shrink-0`}
      style={{ background: 'var(--clr-surface-card)', borderRight: '3px solid var(--clr-border)' }}
    >
      {/* Logo */}
      <div className="h-14 flex items-center gap-2.5 px-4" style={{ borderBottom: '3px solid var(--clr-border)' }}>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="shrink-0"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <span className="inline-flex items-center justify-center w-8 h-8 text-black font-bold text-base brutal-sm" style={{ background: 'var(--clr-accent-green)' }}>
            ⚽
          </span>
        </button>
        {!collapsed && (
          <span className="text-sm font-bold uppercase tracking-wide" style={{ color: 'var(--clr-text-primary)' }}>xG Model</span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-2 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 text-sm font-bold uppercase tracking-wider transition-none ${
                isActive
                  ? 'text-black border-2'
                  : 'border-2 border-transparent'
              }`}
              style={{
                background: isActive ? 'var(--clr-accent-green)' : 'transparent',
                borderColor: isActive ? 'var(--clr-border)' : 'transparent',
                color: isActive ? '#000' : 'var(--clr-text-secondary)',
              }}
              onMouseEnter={(e) => { if (!isActive) { e.currentTarget.style.background = 'var(--clr-surface-elevated)'; e.currentTarget.style.borderColor = 'var(--clr-border)'; } }}
              onMouseLeave={(e) => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; } }}
              title={collapsed ? item.label : undefined}
            >
              <span className="shrink-0">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="px-3 py-3" style={{ borderTop: '3px solid var(--clr-border)' }}>
        {!collapsed && (
          <div className="text-[10px] px-1 leading-relaxed uppercase font-bold" style={{ color: 'var(--clr-text-tertiary)' }}>
            Ultimate v1.0
            <br />
            <span style={{ color: 'var(--clr-accent-green)' }}>500K</span> shots
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full mt-2 flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-bold border-2 transition-none"
          style={{
            color: 'var(--clr-text-tertiary)',
            borderColor: 'var(--clr-border)',
            background: 'transparent',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--clr-text-primary)'; e.currentTarget.style.background = 'var(--clr-surface-elevated)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--clr-text-tertiary)'; e.currentTarget.style.background = 'transparent'; }}
        >
          <svg className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          {!collapsed && <span>COLLAPSE</span>}
        </button>
      </div>
    </aside>
  )
}
