'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useCallback } from 'react'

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
      style={{
        background: 'var(--clr-surface-card)',
        borderRight: '3px solid var(--clr-border)',
      }}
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
              className="flex items-center gap-3 px-3 py-2.5 text-sm font-bold uppercase tracking-wider transition-none border-2"
              style={{
                background: isActive ? 'var(--clr-accent-green)' : 'transparent',
                color: isActive ? '#000' : 'var(--clr-text-secondary)',
                borderColor: isActive ? 'var(--clr-border)' : 'transparent',
              }}
              title={collapsed ? item.label : undefined}
            >
              <span className="shrink-0">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Retrain Button */}
      <div className="px-3 py-2" style={{ borderTop: '3px solid var(--clr-border)' }}>
        <RetrainButton collapsed={collapsed} />
      </div>

      {/* Bottom */}
      <div className="px-3 py-3">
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
          onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--clr-text-primary)'; e.currentTarget.style.background = 'var(--clr-surface-elevated)' }}
          onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--clr-text-tertiary)'; e.currentTarget.style.background = 'transparent' }}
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

/* ───────── Retrain Button + Modal ───────── */

interface RetrainModalProps {
  collapsed: boolean
}

function RetrainButton({ collapsed }: RetrainModalProps) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [output, setOutput] = useState<string>('')
  const [backupInfo, setBackupInfo] = useState<{ path: string; files: string[] } | null>(null)
  const [errorMsg, setErrorMsg] = useState<string>('')
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleRetrain = useCallback(async () => {
    setStatus('loading')
    setOutput('')
    setBackupInfo(null)
    setErrorMsg('')

    try {
      const res = await fetch('/api/retrain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const data = await res.json()

      if (data.success) {
        setStatus('success')
        setOutput(data.output || '')
        setBackupInfo(data.backup || null)
      } else {
        setStatus('error')
        setErrorMsg(data.message || 'Retraining failed')
        if (res.status === 401) {
          setPasswordError('Invalid password')
        }
      }
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Network error')
    }
  }, [password])

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold border-2 uppercase tracking-wider transition-none"
        style={{
          color: 'var(--clr-accent-yellow)',
          borderColor: 'var(--clr-border)',
          background: 'var(--clr-surface-elevated)',
        }}
        title={collapsed ? 'Retrain Model' : undefined}
        onMouseEnter={(e) => { e.currentTarget.style.background = 'color-mix(in srgb, var(--clr-surface-elevated) 80%, var(--clr-accent-yellow))' }}
        onMouseLeave={(e) => { e.currentTarget.style.background = 'var(--clr-surface-elevated)' }}
      >
        <span className="shrink-0">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
          </svg>
        </span>
        {!collapsed && <span>RETRAIN MODEL</span>}
      </button>

      {/* Modal */}
      {open && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 z-40"
            style={{ background: 'rgba(0,0,0,0.6)' }}
            onClick={() => { if (status !== 'loading') setOpen(false) }}
          />

          {/* Dialog */}
          <div
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[90vw] max-w-[600px] max-h-[85vh] flex flex-col"
            style={{
              background: 'var(--clr-surface-card)',
              border: '3px solid var(--clr-border)',
              boxShadow: '8px 8px 0px var(--clr-border)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center gap-3 px-5 py-3"
              style={{ borderBottom: '3px solid var(--clr-border)' }}
            >
              <span
                className="w-7 h-7 flex items-center justify-center text-xs font-black text-black border-2"
                style={{ background: 'var(--clr-accent-yellow)', borderColor: 'var(--clr-border)' }}
              >
                ⚙️
              </span>
              <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: 'var(--clr-text-primary)' }}>
                Retrain Model
              </h2>
              <div className="ml-auto flex items-center gap-1">
                {status === 'loading' && (
                  <span className="text-[10px] font-bold animate-pulse" style={{ color: 'var(--clr-accent-yellow)' }}>
                    TRAINING…
                  </span>
                )}
                <button
                  onClick={() => { if (status !== 'loading') { setOpen(false); setStatus('idle'); setPassword(''); setPasswordError(''); setErrorMsg(''); } }}
                  className="p-1.5 border-2 transition-none"
                  style={{
                    background: 'transparent',
                    borderColor: 'transparent',
                    color: 'var(--clr-text-tertiary)',
                    opacity: status === 'loading' ? 0.3 : 1,
                    cursor: status === 'loading' ? 'not-allowed' : 'pointer',
                  }}
                  onMouseEnter={(e) => { if (status !== 'loading') { e.currentTarget.style.color = 'var(--clr-text-primary)'; e.currentTarget.style.background = 'var(--clr-surface-elevated)'; e.currentTarget.style.borderColor = 'var(--clr-border)' } }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--clr-text-tertiary)'; e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent' }}
                  title={status === 'loading' ? 'Cannot close during training' : 'Close'}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Idle state */}
              {status === 'idle' && (
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-secondary)' }}>
                    This will retrain the Ultimate xG model on the full 500K-shot Premier League dataset.
                  </p>

                  {/* Password input */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-tertiary)' }}>
                      Enter retrain password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); setPasswordError('') }}
                        onKeyDown={(e) => { if (e.key === 'Enter' && password) handleRetrain() }}
                        placeholder="Password"
                        className="w-full px-3 py-2 pr-10 text-xs font-bold uppercase tracking-wider border-2 outline-none transition-none"
                        style={{
                          background: passwordError ? 'var(--clr-surface-elevated)' : 'var(--clr-surface-base)',
                          borderColor: passwordError ? 'var(--clr-accent-red)' : 'var(--clr-border)',
                          color: 'var(--clr-text-primary)',
                        }}
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 border-2 transition-none"
                        style={{
                          background: 'transparent',
                          borderColor: 'transparent',
                          color: 'var(--clr-text-tertiary)',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--clr-text-primary)' }}
                        onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--clr-text-tertiary)' }}
                        tabIndex={-1}
                      >
                        {showPassword ? (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {passwordError && (
                      <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--clr-accent-red)' }}>
                        {passwordError}
                      </p>
                    )}
                  </div>

                  <div
                    className="border-2 p-3 text-[11px] font-bold uppercase leading-relaxed space-y-1"
                    style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-elevated)' }}
                  >
                    <div className="flex items-center gap-2" style={{ color: 'var(--clr-accent-green)' }}>
                      <span>✅</span>
                      <span>Old model files will be backed up to <code className="font-mono" style={{ color: 'var(--clr-text-primary)' }}>models/backups/</code></span>
                    </div>
                    <div className="flex items-center gap-2" style={{ color: 'var(--clr-accent-yellow)' }}>
                      <span>⏳</span>
                      <span>Training takes 2-5 minutes</span>
                    </div>
                  </div>
                  <button
                    onClick={handleRetrain}
                    disabled={!password}
                    className="w-full mt-3 px-4 py-2.5 text-sm font-black uppercase tracking-wider border-2 transition-none brutal-active"
                    style={{
                      background: password ? 'var(--clr-accent-yellow)' : 'var(--clr-surface-elevated)',
                      borderColor: 'var(--clr-border)',
                      color: password ? '#000' : 'var(--clr-text-tertiary)',
                      boxShadow: '4px 4px 0px var(--clr-border)',
                      cursor: password ? 'pointer' : 'not-allowed',
                      opacity: password ? 1 : 0.6,
                    }}
                    onMouseEnter={(e) => { if (password) e.currentTarget.style.filter = 'brightness(0.92)' }}
                    onMouseLeave={(e) => { e.currentTarget.style.filter = 'none' }}
                  >
                    START RETRAINING
                  </button>
                </div>
              )}

              {/* Loading state */}
              {status === 'loading' && (
                <div className="space-y-4 py-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-6 h-6 border-2 animate-spin"
                      style={{
                        borderColor: 'var(--clr-border)',
                        borderTopColor: 'var(--clr-accent-green)',
                      }}
                    />
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-secondary)' }}>
                      Training model on 500K shots…
                    </span>
                  </div>
                  <div
                    className="w-full h-2 border-2 overflow-hidden"
                    style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-elevated)' }}
                  >
                    <div
                      className="h-full animate-pulse"
                      style={{
                        background: 'var(--clr-accent-green)',
                        width: '60%',
                        animation: 'shimmer 2s ease-in-out infinite',
                      }}
                    />
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--clr-text-tertiary)' }}>
                    Do not close this window or navigate away.
                  </p>
                </div>
              )}

              {/* Success state */}
              {status === 'success' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 flex items-center justify-center text-xs font-black text-black border-2" style={{ background: 'var(--clr-accent-green)', borderColor: 'var(--clr-border)' }}>✓</span>
                    <span className="text-sm font-black uppercase tracking-wider" style={{ color: 'var(--clr-accent-green)' }}>
                      Model Retrained Successfully!
                    </span>
                  </div>

                  {backupInfo && (
                    <div
                      className="border-2 p-3 text-[11px] font-bold uppercase leading-relaxed"
                      style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-elevated)' }}
                    >
                      <div style={{ color: 'var(--clr-text-secondary)' }} className="mb-1">📦 Backup</div>
                      <pre className="font-mono text-[10px] whitespace-pre-wrap" style={{ color: 'var(--clr-text-primary)', margin: 0 }}>
{backupInfo.path}/
{backupInfo.files.map(f => <span key={f}><br/>  {f}</span>)}
                      </pre>
                    </div>
                  )}

                  {output && (
                    <details>
                      <summary
                        className="text-[10px] font-bold uppercase tracking-wider cursor-pointer select-none"
                        style={{ color: 'var(--clr-text-tertiary)' }}
                      >
                        View training output
                      </summary>
                      <pre
                        className="mt-2 p-3 border-2 overflow-auto max-h-[200px] text-[10px] font-mono leading-relaxed"
                        style={{
                          borderColor: 'var(--clr-border)',
                          background: 'var(--clr-surface-base)',
                          color: 'var(--clr-text-secondary)',
                        }}
                      >
                        {output}
                      </pre>
                    </details>
                  )}

                  <button
                    onClick={() => { setOpen(false); setStatus('idle') }}
                    className="w-full mt-2 px-4 py-2 text-sm font-black uppercase tracking-wider border-2 transition-none brutal-active"
                    style={{
                      background: 'var(--clr-accent-green)',
                      borderColor: 'var(--clr-border)',
                      color: '#000',
                      boxShadow: '4px 4px 0px var(--clr-border)',
                    }}
                  >
                    DONE
                  </button>
                </div>
              )}

              {/* Error state */}
              {status === 'error' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 flex items-center justify-center text-xs font-black text-black border-2" style={{ background: 'var(--clr-accent-red)', borderColor: 'var(--clr-border)' }}>!</span>
                    <span className="text-sm font-black uppercase tracking-wider" style={{ color: 'var(--clr-accent-red)' }}>
                      Retraining Failed
                    </span>
                  </div>
                  <div
                    className="border-2 p-3 text-[11px] font-mono leading-relaxed"
                    style={{ borderColor: 'var(--clr-border)', background: 'var(--clr-surface-base)', color: 'var(--clr-accent-red)' }}
                  >
                    {errorMsg}
                  </div>
                  <button
                    onClick={() => { setStatus('idle'); setErrorMsg('') }}
                    className="w-full mt-2 px-4 py-2 text-sm font-black uppercase tracking-wider border-2 transition-none brutal-active"
                    style={{
                      background: 'var(--clr-surface-elevated)',
                      borderColor: 'var(--clr-border)',
                      color: 'var(--clr-text-primary)',
                      boxShadow: '4px 4px 0px var(--clr-border)',
                    }}
                  >
                    TRY AGAIN
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Shimmer animation */}
          <style jsx>{`
            @keyframes shimmer {
              0%, 100% { transform: translateX(-30%); }
              50% { transform: translateX(30%); }
            }
          `}</style>
        </>
      )}
    </>
  )
}
