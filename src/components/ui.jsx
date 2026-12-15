import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'

export const cx = (...a) => a.filter(Boolean).join(' ')

/* ---------- Buttons ---------- */
const BTN = {
  primary: 'bg-globe text-white hover:bg-[#195c95] border-transparent',
  navy: 'bg-navy text-white hover:bg-navy-2 border-transparent',
  secondary: 'bg-white text-navy border-line hover:bg-sand',
  ghost: 'bg-transparent text-globe border-transparent hover:bg-globe/10',
  success: 'bg-ok text-white hover:bg-[#256a42] border-transparent',
  danger: 'bg-white text-bad border-bad/40 hover:bg-bad/5',
  soft: 'bg-globe/10 text-globe border-transparent hover:bg-globe/20',
}
export function Button({ variant = 'secondary', size = 'md', className, ...p }) {
  return (
    <button
      type="button"
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm',
        BTN[variant],
        className,
      )}
    />
  )
}

/* ---------- Cards, headings ---------- */
export const Card = ({ className, ...p }) => <div {...p} className={cx('rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(14,35,64,0.04)]', className)} />

export function PageHeader({ title, sub, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {sub && <p className="mt-0.5 text-xs text-mute">{sub}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

/* ---------- Chips ---------- */
const TONES = {
  blue: 'bg-globe/10 text-globe',
  ochre: 'bg-ochre/15 text-[#8a5a14]',
  green: 'bg-ok/10 text-ok',
  red: 'bg-bad/10 text-bad',
  navy: 'bg-navy text-white',
  gray: 'bg-navy/5 text-mute',
}
export const Chip = ({ tone = 'gray', className, ...p }) => (
  <span {...p} className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', TONES[tone], className)} />
)

const STATUS = {
  // applications
  received: ['blue', 'Received'], shortlisted: ['ochre', 'Shortlisted'], accepted: ['green', 'Accepted'], placed: ['navy', 'Placed'], declined: ['red', 'Declined'],
  // bursaries
  applied: ['blue', 'Applied'], review: ['ochre', 'Under review'], approved: ['green', 'Approved'], disbursed: ['navy', 'Disbursed'],
  // opportunities
  open: ['green', 'Open'], closed: ['gray', 'Closed'], draft: ['ochre', 'Draft'],
  // people
  active: ['green', 'Active'], inactive: ['gray', 'Inactive'],
  // submissions
  submitted: ['green', 'Submitted'], late: ['ochre', 'Late'], missing: ['red', 'Missing'], pending: ['gray', 'Not yet due'],
  // flags / delivery
  resolved: ['green', 'Resolved'], acknowledged: ['ochre', 'Acknowledged'],
  Delivered: ['green', 'Delivered'], Queued: ['ochre', 'Queued'], Failed: ['red', 'Failed'],
}
export function StatusChip({ status }) {
  const [tone, label] = STATUS[status] || ['gray', status]
  return <Chip tone={tone}>{label}</Chip>
}

/* ---------- Forms ---------- */
const inputCls = 'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-navy placeholder:text-mute/60 focus:border-globe focus:outline-none focus:ring-2 focus:ring-globe/20'
export function Field({ label, hint, children }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-navy">{label}</label>
      {typeof children === 'function' ? children(id) : children}
      {hint && <p className="mt-1 text-xs text-mute">{hint}</p>}
    </div>
  )
}
export const Input = ({ id, className, ...p }) => <input id={id} {...p} className={cx(inputCls, className)} />
export const Select = ({ id, className, ...p }) => <select id={id} {...p} className={cx(inputCls, className)} />
export const Textarea = ({ id, className, ...p }) => <textarea id={id} rows={4} {...p} className={cx(inputCls, className)} />

export function Check({ label, className, ...p }) {
  return (
    <label className={cx('inline-flex cursor-pointer items-center gap-2 text-sm', className)}>
      <input type="checkbox" {...p} className="h-4 w-4 rounded border-line accent-globe" />
      {label}
    </label>
  )
}

/* ---------- Filter pills / tabs ---------- */
export function Pills({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
            value === o.value ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:bg-sand',
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1 opacity-70">· {o.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="mb-5 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          type="button"
          onClick={() => onChange(t.value)}
          className={cx(
            '-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors',
            value === t.value ? 'border-globe text-globe' : 'border-transparent text-mute hover:text-navy',
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 rounded-full bg-navy/5 px-1.5 text-xs">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

/* ---------- Tables ---------- */
export const TableWrap = ({ children }) => (
  <div className="overflow-x-auto rounded-2xl border border-line bg-white">
    <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
  </div>
)
export const Th = ({ className, ...p }) => <th {...p} className={cx('border-b border-line px-4 py-3 text-xs font-semibold text-mute', className)} />
export const Td = ({ className, ...p }) => <td {...p} className={cx('border-b border-line/60 px-4 py-3 align-middle', className)} />

export const Empty = ({ children }) => <div className="rounded-2xl border border-dashed border-line bg-white/60 p-10 text-center text-sm text-mute">{children}</div>

export function Progress({ value, tone = 'globe', className }) {
  return (
    <div className={cx('h-2 w-full overflow-hidden rounded-full bg-navy/8', className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={cx('h-full rounded-full', tone === 'ochre' ? 'bg-ochre' : tone === 'ok' ? 'bg-ok' : 'bg-globe')} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

/* ---------- Modal ---------- */
export function Modal({ title, onClose, children, footer, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    const prev = document.activeElement
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    ref.current?.querySelector('input,select,textarea,button')?.focus()
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.() }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/50 p-0 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={cx('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg px-2 py-1 text-xl leading-none text-mute hover:bg-sand">×</button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

/* ---------- Toasts ---------- */
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((msg, tone = 'ok') => {
    const id = Math.random()
    setItems((x) => [...x, { id, msg, tone }])
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(92vw,22rem)] flex-col gap-2" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={cx('pointer-events-auto rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg', t.tone === 'bad' ? 'bg-bad' : t.tone === 'info' ? 'bg-globe' : 'bg-navy')}>
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
