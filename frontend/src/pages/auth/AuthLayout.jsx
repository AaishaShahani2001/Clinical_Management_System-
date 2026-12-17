import { Link } from 'react-router-dom'
import { ROLES } from '../../constants/clinic.js'
import { ArrowLeft, BadgeCheck, Plus } from 'lucide-react'


export function RoleTabs({ role, onChange }) {
  return (
    <div role="tablist" className="grid grid-cols-3 gap-1 rounded-lg border border-divider bg-white p-1">
      {ROLES.map((r) => (
        <button
          key={r.value}
          type="button"
          role="tab"
          aria-selected={role === r.value}
          onClick={() => onChange(r.value)}
          className={`rounded-md px-3 py-2 text-body font-medium transition-colors ${
            role === r.value ? 'bg-primary text-white' : 'text-body-text hover:bg-table-header'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}

export function ErrorBanner({ message }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-md border border-danger-hover-light bg-danger-light px-3 py-2 text-label text-danger-strong">
      {message}
    </p>
  )
}

export default function AuthLayout({ children, backTo = '/', backLabel = 'Back to Portal Home' }) {
  return (
    <div className="flex min-h-screen">
      <aside className="relative hidden w-1/2 flex-col justify-between bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#0F1E45] p-8 text-white lg:flex">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-white/20"><Plus size={20} strokeWidth={3} /></span>
            <span>
              <span className="block text-section-heading leading-5 font-semibold">CuraClinic</span>
              <span className="block text-[10px] tracking-[0.15em] text-white/80">CLINICAL SUITE</span>
            </span>
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-label">
            <BadgeCheck size={14} /> Enterprise v4.2
          </span>
        </div>
        <div className="max-w-md pb-40">
          <h2 className="text-[34px] leading-[42px] font-semibold">Clinical Intelligence.<br />Uncompromising Care.</h2>
          <p className="mt-4 text-body text-white/85">
            The unified institutional gateway for electronic health records, diagnostic scheduling, and real-time medical workflow automation.
          </p>
        </div>
        <span />
      </aside>

      <section className="flex flex-1 flex-col bg-app-background">
        <div className="px-6 py-5">
          <Link to={backTo} className="inline-flex items-center gap-2 text-label text-muted hover:text-primary">
            <ArrowLeft size={14} /> {backLabel}
          </Link>
        </div>
        <div className="flex flex-1 items-start justify-center px-6 pb-10 sm:items-center">
          <div className="w-full max-w-[420px]">{children}</div>
        </div>
        <p className="border-t border-divider px-6 py-4 text-center text-[11px] text-muted">
          © 2025 CuraClinic Health Systems, Inc. All rights reserved. Secure access strictly monitored.
        </p>
      </section>
    </div>
  )
}
