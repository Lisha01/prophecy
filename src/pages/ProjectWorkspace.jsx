import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Gear,
  PencilSimple,
  ChartLineUp,
  Lightning,
  MagnifyingGlass,
  CaretDown,
  ArrowUp,
  Check,
  Command,
} from '@phosphor-icons/react'

const modes = [
  {
    id: 'analysis',
    icon: ChartLineUp,
    title: 'Build an Analysis',
    description:
      'Run a thorough, multi-step analysis with charts and findings',
    placeholder: 'Describe the analysis you want to run…',
    suggestions: [
      'Compare revenue across regions for the last 4 quarters',
      'Identify outliers in customer churn',
      "Forecast next quarter's sales",
    ],
  },
  {
    id: 'quick',
    icon: Lightning,
    title: 'Quick Analysis',
    description: 'Get a fast summary or answer from your data',
    placeholder: 'Ask a quick question about your data…',
    suggestions: [
      'What was our top SKU last month?',
      'Average order value by region?',
      'How many active accounts this week?',
    ],
  },
  {
    id: 'explore',
    icon: MagnifyingGlass,
    title: 'Explore Data',
    description: 'Browse, filter, and inspect your dataset interactively',
    placeholder: 'What would you like to explore?',
    suggestions: [
      'Show orders with returns over $500',
      'Filter inventory below safety stock',
      'Drill into the East region pipeline',
    ],
  },
]

export default function ProjectWorkspace() {
  const [modeId, setModeId] = useState('analysis')
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [name, setName] = useState('Stock Availability')

  const navigate = useNavigate()
  const dropdownRef = useRef(null)
  const textareaRef = useRef(null)
  const nameInputRef = useRef(null)

  const mode = modes.find((m) => m.id === modeId)
  const canSubmit = value.trim().length > 0

  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    const min = 88
    const max = 280
    ta.style.height = Math.max(min, Math.min(ta.scrollHeight, max)) + 'px'
  }, [value])

  useEffect(() => {
    if (!open) return
    function onDoc(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  useEffect(() => {
    if (editingName && nameInputRef.current) {
      nameInputRef.current.focus()
      nameInputRef.current.select()
    }
  }, [editingName])

  function submit() {
    if (!canSubmit) return
    const prompt = value.trim()
    console.log('submit', { mode: mode.id, prompt })
    navigate('/projects/stock-availability/analysis', {
      state: { prompt, mode: mode.id },
    })
  }

  function onKeyDown(e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="h-full w-full overflow-y-auto px-2.5 py-12">
      <div className="mx-auto flex w-full max-w-[768px] flex-col gap-14 pt-4">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="group flex items-center gap-2">
            {editingName ? (
              <input
                ref={nameInputRef}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setEditingName(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape')
                    setEditingName(false)
                }}
                className="rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-2xl font-semibold text-black focus:border-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-100"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingName(true)}
                title="Click to rename"
                className="flex items-center gap-2 rounded-md text-2xl font-semibold text-black transition-all duration-200 hover:text-ink-800"
              >
                {name}
                <PencilSimple
                  size={16}
                  className="text-neutral-400 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                />
              </button>
            )}
          </div>
          <p className="text-xs text-muted">Created May 5, 2026 · 12 files</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/projects"
            className="flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted transition-all duration-200 hover:bg-neutral-100 hover:text-ink-800"
          >
            <ArrowLeft size={16} />
            Projects
          </Link>
          <button
            type="button"
            aria-label="Settings"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-all duration-200 hover:bg-neutral-100 hover:text-ink-800 focus:outline-none focus:ring-2 focus:ring-primary-300"
          >
            <Gear size={18} />
          </button>
        </div>
      </header>

      <section className="flex flex-col gap-4">
        <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm transition-all duration-200 focus-within:border-primary-300 focus-within:shadow-md">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={mode.placeholder}
            rows={3}
            className="block w-full resize-none rounded-t-2xl bg-transparent px-5 pb-3 pt-5 text-base leading-7 text-ink-800 placeholder:text-neutral-400 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3 border-t border-neutral-100 px-3 py-3">
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full border border-neutral-200 px-3 py-1.5 text-sm font-medium text-ink-800 transition-all duration-200 hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary-300"
              >
                <mode.icon
                  size={14}
                  weight="bold"
                  className="text-primary-500"
                />
                {mode.title}
                <CaretDown
                  size={12}
                  className={`text-muted transition-transform duration-200 ${
                    open ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {open && (
                <div className="absolute bottom-full left-0 z-20 mb-2 w-[340px] origin-bottom-left rounded-xl border border-neutral-100 bg-white p-1 shadow-lg ring-1 ring-black/5">
                  {modes.map((m) => {
                    const Icon = m.icon
                    const isActive = m.id === modeId
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setModeId(m.id)
                          setOpen(false)
                        }}
                        className={`flex w-full items-start gap-3 rounded-lg p-3 text-left transition-colors ${
                          isActive
                            ? 'bg-primary-500/10'
                            : 'hover:bg-neutral-100'
                        }`}
                      >
                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-50">
                          <Icon
                            size={14}
                            weight="bold"
                            className="text-primary-500"
                          />
                        </div>
                        <div className="flex flex-1 flex-col">
                          <span className="text-sm font-medium text-ink-800">
                            {m.title}
                          </span>
                          <span className="text-xs leading-snug text-muted">
                            {m.description}
                          </span>
                        </div>
                        {isActive && (
                          <Check
                            size={14}
                            weight="bold"
                            className="mt-1 text-primary-500"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={submit}
              disabled={!canSubmit}
              aria-label="Send"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-500 text-white transition-all duration-200 hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 focus:ring-offset-2"
            >
              <ArrowUp size={16} weight="bold" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {mode.suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setValue(s)
                textareaRef.current?.focus()
              }}
              className="rounded-full bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-700 transition-all duration-200 hover:bg-primary-500/10 hover:text-primary-600"
            >
              {s}
            </button>
          ))}
        </div>

        <p className="flex items-center gap-1.5 pt-2 text-xs text-neutral-400">
          Press
          <kbd className="inline-flex h-5 items-center gap-1 rounded border border-neutral-200 bg-white px-1.5 font-medium text-neutral-600">
            <Command size={10} weight="bold" />+ Enter
          </kbd>
          to send
        </p>
      </section>
      </div>
    </div>
  )
}
