import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Lightbulb,
  Database,
  Note,
  MagnifyingGlass,
  Check,
  CircleNotch,
  Stop,
  Sparkle,
  Lightning,
  CaretLeft,
  CaretRight,
  CaretDown,
  CaretUp,
  ClipboardText,
  Table as TableIcon,
  BookOpen,
  ClockCounterClockwise,
  PencilSimple,
  CheckCircle,
  Play,
  Target,
  ArrowUp,
  X,
  ChatCircleDots,
  Brain,
  GitBranch,
} from '@phosphor-icons/react'

const EXAMPLE_PROMPT =
  'Track medicine availability across regions and distribution channels'

function CodeChip({ children }) {
  return (
    <code className="inline-flex items-center rounded bg-orange-50 px-1.5 py-0.5 font-mono text-[12px] leading-tight text-orange-600 ring-1 ring-orange-100">
      {children}
    </code>
  )
}

function InlineCode({ text }) {
  if (!text) return null
  const parts = text.split('`')
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <CodeChip key={i}>{part}</CodeChip>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

function planSteps() {
  return [
    {
      title: 'Frame the question and define success',
      requirements: [
        'Identify primary metric: `availability_pct`',
        'Set scope window: last `30` days',
        'Define cell-level alert threshold: `availability_pct < 80%`',
      ],
      tables: [],
      definitions: [],
    },
    {
      title: 'Identify relevant datasets',
      requirements: [
        'Locate per-day inventory by `region_id`, `channel_id`',
        'Confirm `medicine_id` resolves to `medicine_category`',
        'Pull lookup tables for region and channel labels',
      ],
      tables: [
        'inventory.daily',
        'medicines.catalog',
        'regions.lookup',
        'channels.directory',
      ],
      definitions: [],
    },
    {
      title: 'Define dimensions and measures',
      requirements: [
        'Dimensions: `region`, `channel`, `medicine_category`',
        'Measures: `availability_pct`, `stock_count`, `days_of_cover`',
        'Filter: exclude `discontinued = true`',
      ],
      tables: [],
      definitions: [
        {
          term: 'Availability %',
          body: 'Stock-on-hand divided by smoothed demand over the window.',
        },
        {
          term: 'Days of Cover',
          body: 'Stock-on-hand divided by avg daily demand for the SKU.',
        },
      ],
    },
    {
      title: 'Build the analysis logic',
      requirements: [
        'Aggregate by `region × channel × medicine_category`',
        'Compute `availability_pct` per cell using the definitions above',
        'Flag cells where `availability_pct < threshold`',
      ],
      tables: ['analytics.availability_by_cell'],
      definitions: [],
    },
    {
      title: 'Visualize the results',
      requirements: [
        'Heatmap: `region` (rows) × `channel` (columns), cell color = `availability_pct`',
        'Trend line: regional `availability_pct` over `last_30_days`',
        'Annotate flagged cells with a small marker',
      ],
      tables: [],
      definitions: [],
    },
    {
      title: 'Summarize key findings',
      requirements: [
        'Surface regions with the lowest `availability_pct`',
        'Highlight channels with the highest variance across categories',
        'List medicines flagged in step 4 with a one-line cause',
      ],
      tables: [],
      definitions: [
        {
          term: 'Variance',
          body: 'Standard deviation of availability_pct across categories within a channel.',
        },
      ],
    },
  ]
}

function cloneSteps(steps) {
  return steps.map((s) => ({
    title: s.title,
    requirements: [...(s.requirements || [])],
    tables: [...(s.tables || [])],
    definitions: (s.definitions || []).map((d) => ({ ...d })),
  }))
}

function stepIsEdited(current, original) {
  if (!original) return false
  if ((current.title || '').trim() !== (original.title || '').trim())
    return true
  const cReq = current.requirements || []
  const oReq = original.requirements || []
  if (cReq.length !== oReq.length) return true
  for (let i = 0; i < cReq.length; i++) {
    if (cReq[i].trim() !== oReq[i].trim()) return true
  }
  const cDef = current.definitions || []
  const oDef = original.definitions || []
  if (cDef.length !== oDef.length) return true
  for (let i = 0; i < cDef.length; i++) {
    if (
      cDef[i].term.trim() !== oDef[i].term.trim() ||
      cDef[i].body.trim() !== oDef[i].body.trim()
    )
      return true
  }
  return false
}

function diffStep(current, original) {
  const diffs = []
  if (!original) return diffs
  if (current.title.trim() !== original.title.trim()) {
    diffs.push({
      label: 'Title',
      original: original.title,
      current: current.title,
    })
  }
  ;(current.requirements || []).forEach((r, i) => {
    const o = original.requirements?.[i]
    if (o == null) {
      diffs.push({ label: `Requirement ${i + 1} (added)`, original: '', current: r })
    } else if (r.trim() !== o.trim()) {
      diffs.push({ label: `Requirement ${i + 1}`, original: o, current: r })
    }
  })
  ;(current.definitions || []).forEach((d, i) => {
    const o = original.definitions?.[i]
    if (!o) {
      diffs.push({
        label: `Definition (added)`,
        original: '',
        current: `${d.term}: ${d.body}`,
      })
      return
    }
    if (d.term.trim() !== o.term.trim()) {
      diffs.push({
        label: 'Definition term',
        original: o.term,
        current: d.term,
      })
    }
    if (d.body.trim() !== o.body.trim()) {
      diffs.push({
        label: `Definition: ${d.term}`,
        original: o.body,
        current: d.body,
      })
    }
  })
  return diffs
}

function EditableText({
  value,
  onSave,
  multiline = false,
  className = '',
  inputClassName = '',
  displayClassName = '',
  renderDisplay,
  placeholder,
  ariaLabel,
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [invalid, setInvalid] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      try {
        inputRef.current.setSelectionRange(0, inputRef.current.value.length)
      } catch (e) {
        // no-op
      }
    }
  }, [editing])

  useEffect(() => {
    if (!editing) setDraft(value)
  }, [value, editing])

  useEffect(() => {
    if (multiline && editing && inputRef.current) {
      inputRef.current.style.height = 'auto'
      inputRef.current.style.height = inputRef.current.scrollHeight + 'px'
    }
  }, [draft, editing, multiline])

  function save() {
    const trimmed = draft.trim()
    if (!trimmed) {
      setInvalid(true)
      inputRef.current?.focus()
      return
    }
    setInvalid(false)
    if (trimmed !== value.trim()) onSave(trimmed)
    setEditing(false)
  }

  function cancel() {
    setDraft(value)
    setInvalid(false)
    setEditing(false)
  }

  function onKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      cancel()
      return
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      save()
    }
  }

  if (!editing) {
    const display = renderDisplay ? renderDisplay(value) : value
    return (
      <span
        role="textbox"
        tabIndex={0}
        aria-label={ariaLabel}
        onClick={() => setEditing(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setEditing(true)
          }
        }}
        className={`cursor-text rounded ${displayClassName} ${className}`}
      >
        {display}
      </span>
    )
  }

  const ringColor = invalid ? 'ring-rose-300' : 'ring-primary-300'
  const sharedClass = `block w-full rounded-md bg-white px-2 py-1 outline-none ring-2 ${ringColor} ${inputClassName} ${className}`

  if (multiline) {
    return (
      <textarea
        ref={inputRef}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value)
          if (invalid) setInvalid(false)
        }}
        onBlur={save}
        onKeyDown={onKey}
        placeholder={placeholder}
        rows={1}
        className={`resize-none ${sharedClass}`}
      />
    )
  }
  return (
    <input
      ref={inputRef}
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value)
        if (invalid) setInvalid(false)
      }}
      onBlur={save}
      onKeyDown={onKey}
      placeholder={placeholder}
      className={sharedClass}
    />
  )
}

function SectionLabel({ icon: Icon, children }) {
  return (
    <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-700">
      <Icon size={13} className="text-neutral-500" />
      {children}
    </div>
  )
}

function RequirementBullet({ value, onSave }) {
  return (
    <li className="group/line -mx-2 flex items-start gap-2.5 rounded-md px-2 py-1 transition-colors hover:bg-neutral-50">
      <span className="mt-[9px] inline-block h-1 w-1 shrink-0 rounded-full bg-neutral-500" />
      <div className="flex-1">
        <EditableText
          value={value}
          onSave={onSave}
          multiline
          renderDisplay={(v) => <InlineCode text={v} />}
          displayClassName="text-[13px] leading-relaxed text-ink-800 block"
          inputClassName="text-[13px] leading-relaxed text-ink-800 font-mono-none"
          ariaLabel="Edit requirement"
        />
      </div>
    </li>
  )
}

function DefinitionBullet({ definition, onUpdate }) {
  return (
    <li className="group/line -mx-2 flex items-start gap-2.5 rounded-md px-2 py-1 transition-colors hover:bg-neutral-50">
      <span className="mt-[9px] inline-block h-1 w-1 shrink-0 rounded-full bg-neutral-500" />
      <div className="flex flex-1 flex-wrap items-baseline gap-x-1 text-[13px] leading-relaxed text-ink-800">
        <EditableText
          value={definition.term}
          onSave={(v) => onUpdate({ ...definition, term: v })}
          displayClassName="font-medium"
          inputClassName="text-[13px] font-medium text-ink-800"
          ariaLabel="Edit definition term"
        />
        <span>:</span>
        <div className="flex-1 min-w-[200px]">
          <EditableText
            value={definition.body}
            onSave={(v) => onUpdate({ ...definition, body: v })}
            multiline
            displayClassName="block"
            inputClassName="text-[13px] leading-relaxed text-ink-800"
            ariaLabel="Edit definition body"
          />
        </div>
      </div>
    </li>
  )
}

function DiffPopover({ diffs, onClose }) {
  const popoverRef = useRef(null)

  useEffect(() => {
    function onDoc(e) {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        onClose()
      }
    }
    function onKey(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div
      ref={popoverRef}
      className="absolute right-7 top-14 z-30 w-[400px] overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lg ring-1 ring-black/5"
    >
      <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-medium text-ink-800">
          <ChatCircleDots
            size={13}
            weight="fill"
            className="text-primary-500"
          />
          {diffs.length} {diffs.length === 1 ? 'change' : 'changes'} on this step
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-5 w-5 items-center justify-center rounded text-muted hover:bg-neutral-100 hover:text-ink-800"
        >
          <X size={12} weight="bold" />
        </button>
      </div>
      <div className="max-h-[360px] space-y-4 overflow-y-auto p-4">
        {diffs.map((d, i) => (
          <div key={i} className="space-y-1">
            <div className="text-[10px] font-medium uppercase tracking-wide text-muted">
              {d.label}
            </div>
            {d.original && (
              <div className="text-[12px] leading-relaxed text-neutral-400 line-through">
                {d.original}
              </div>
            )}
            <div className="text-[12px] leading-relaxed text-neutral-900">
              {d.current}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function StepCard({
  index,
  step,
  original,
  isFirst,
  isEdited,
  diffOpen,
  onToggleDiff,
  onUpdate,
}) {
  return (
    <article
      className={`group/step relative px-7 py-6 ${
        isFirst ? '' : 'border-t border-neutral-200'
      } ${
        isEdited
          ? 'border-l-2 border-l-primary-500'
          : 'border-l-2 border-l-transparent'
      }`}
    >
      {diffOpen && (
        <DiffPopover
          diffs={diffStep(step, original)}
          onClose={() => onToggleDiff(false)}
        />
      )}

      <div className="group/title -mx-2 mb-4 flex items-center gap-3 rounded-md px-2 py-1 transition-colors hover:bg-neutral-50">
        <h3 className="flex flex-1 items-baseline gap-2 text-[15px] text-ink-800">
          <span className="font-medium whitespace-nowrap">
            Step {index + 1}:
          </span>
          <div className="flex-1">
            <EditableText
              value={step.title}
              onSave={(v) => onUpdate?.((s) => ({ ...s, title: v }))}
              displayClassName="font-semibold"
              inputClassName="text-[15px] font-semibold text-ink-800"
              ariaLabel="Edit step title"
            />
          </div>
        </h3>

        <div className="flex shrink-0 items-center gap-2">
          {isEdited ? (
            <button
              type="button"
              onClick={() => onToggleDiff(!diffOpen)}
              title="View edit"
              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium text-primary-500 transition-colors hover:bg-primary-50"
            >
              <ChatCircleDots size={16} weight="fill" />
              <span className="opacity-70">Edited</span>
            </button>
          ) : (
            <PencilSimple
              size={12}
              className="text-neutral-300 opacity-0 transition-opacity group-hover/title:opacity-100"
            />
          )}
        </div>
      </div>

      {step.requirements?.length > 0 && (
        <div className="mb-5">
          <SectionLabel icon={ClipboardText}>Requirements</SectionLabel>
          <ul className="ml-1 mt-3 space-y-1">
            {step.requirements.map((r, i) => (
              <RequirementBullet
                key={i}
                value={r}
                onSave={(v) =>
                  onUpdate?.((s) => ({
                    ...s,
                    requirements: s.requirements.map((x, j) =>
                      j === i ? v : x
                    ),
                  }))
                }
              />
            ))}
          </ul>
        </div>
      )}

      {step.tables?.length > 0 && (
        <div className="mb-5">
          <SectionLabel icon={TableIcon}>Relevant Tables</SectionLabel>
          <div className="ml-1 mt-3 flex flex-wrap gap-2">
            {step.tables.map((t) => (
              <CodeChip key={t}>{t}</CodeChip>
            ))}
          </div>
        </div>
      )}

      {step.definitions?.length > 0 && (
        <div>
          <SectionLabel icon={BookOpen}>Relevant Definitions</SectionLabel>
          <ul className="ml-1 mt-3 space-y-1">
            {step.definitions.map((d, i) => (
              <DefinitionBullet
                key={i}
                definition={d}
                onUpdate={(next) =>
                  onUpdate?.((s) => ({
                    ...s,
                    definitions: s.definitions.map((x, j) =>
                      j === i ? next : x
                    ),
                  }))
                }
              />
            ))}
          </ul>
        </div>
      )}
    </article>
  )
}

function relativeTime(date, now) {
  const diff = Math.max(0, Math.floor((now - date) / 1000))
  if (diff < 5) return 'just now'
  if (diff < 60) return `${diff}s ago`
  const min = Math.floor(diff / 60)
  if (min === 1) return '1 min ago'
  if (min < 60) return `${min} min ago`
  const hr = Math.floor(min / 60)
  if (hr === 1) return '1 hr ago'
  return `${hr} hr ago`
}

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

const ACTIVITY_SCRIPT = [
  { id: 'review', icon: MagnifyingGlass, label: 'Reviewing your edits to step 3' },
  { id: 'reeval', icon: Brain, label: 'Re-evaluating downstream steps for consistency' },
  { id: 'deps', icon: GitBranch, label: 'Checking dependencies between steps' },
  { id: 'refine', icon: Sparkle, label: 'Refining step descriptions' },
  { id: 'done', icon: CheckCircle, label: 'Plan updated successfully' },
]
const ACTIVITY_DELAYS = [600, 800, 750, 900, 700]

const PLAN_GEN_ACTIVITIES = [
  {
    id: 'understand',
    icon: Lightbulb,
    title: 'Understanding your question',
    description: 'Parsing intent and identifying the analytical objective',
  },
  {
    id: 'datasets',
    icon: Database,
    title: 'Identifying relevant datasets',
    description: 'Locating tables and confirming data is available',
  },
  {
    id: 'metrics',
    icon: Target,
    title: 'Defining metrics and dimensions',
    description: 'Specifying what to measure and how to slice it',
  },
  {
    id: 'steps',
    icon: ClipboardText,
    title: 'Drafting the analysis steps',
    description: 'Sequencing the work into clear, actionable steps',
  },
  {
    id: 'refine',
    icon: Sparkle,
    title: 'Refining the plan',
    description: 'Polishing wording and verifying coherence',
  },
]
const PLAN_GEN_STEP_MS = 1800

function VersionSelector({
  versions,
  currentVersionId,
  latestVersionId,
  onSelect,
  now,
  open,
  onOpenChange,
  containerRef,
}) {
  const current = versions.find((v) => v.id === currentVersionId)
  const isLatest = currentVersionId === latestVersionId
  const label = current
    ? `Version ${current.versionNumber}${isLatest ? ' (current)' : ''}`
    : 'Version'

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
          isLatest
            ? 'border-neutral-200 text-ink-800 hover:bg-neutral-50'
            : 'border-primary-200 bg-primary-50 text-primary-600 hover:bg-primary-100'
        }`}
      >
        {!isLatest && <ClockCounterClockwise size={12} />}
        {label}
        <CaretDown
          size={10}
          className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-2 w-[260px] origin-top-right overflow-hidden rounded-xl border border-neutral-200 bg-white p-1 shadow-lg ring-1 ring-black/5">
          {[...versions]
            .slice()
            .reverse()
            .map((v) => {
              const isThisLatest = v.id === latestVersionId
              const isSelected = v.id === currentVersionId
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    onSelect(v.id)
                    onOpenChange(false)
                  }}
                  className={`flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left transition-colors ${
                    isSelected ? 'bg-primary-500/10' : 'hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex flex-1 flex-col gap-0.5">
                    <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink-800">
                      Version {v.versionNumber}
                      {isThisLatest && (
                        <span className="text-[10px] font-medium uppercase tracking-wide text-primary-500">
                          current
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-muted">
                      {relativeTime(v.createdAt.getTime(), now)}
                    </div>
                  </div>
                  {isSelected && (
                    <Check size={14} weight="bold" className="mt-1 text-primary-500" />
                  )}
                </button>
              )
            })}
        </div>
      )}
    </div>
  )
}

function DiffNoticePill({ onClose }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-24 z-20 flex justify-center">
      <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full border border-neutral-200 bg-white px-4 py-2 shadow-md">
        <ClockCounterClockwise size={14} className="text-primary-500" />
        <span className="text-[13px] text-ink-800">
          You're viewing changes from the previous version.
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-[13px] font-medium text-primary-600 transition-colors hover:text-primary-700"
        >
          Close
        </button>
      </div>
    </div>
  )
}

function alignSequences(oldArr, newArr, eq = (a, b) => (a ?? '').trim() === (b ?? '').trim()) {
  const m = oldArr.length
  const n = newArr.length
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (eq(oldArr[i - 1], newArr[j - 1])) dp[i][j] = dp[i - 1][j - 1] + 1
      else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1])
    }
  }
  const out = []
  let i = m
  let j = n
  while (i > 0 && j > 0) {
    if (eq(oldArr[i - 1], newArr[j - 1])) {
      out.unshift({ kind: 'unchanged', oldValue: oldArr[i - 1], newValue: newArr[j - 1] })
      i--
      j--
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      out.unshift({ kind: 'removed', oldValue: oldArr[i - 1] })
      i--
    } else {
      out.unshift({ kind: 'added', newValue: newArr[j - 1] })
      j--
    }
  }
  while (i > 0) {
    out.unshift({ kind: 'removed', oldValue: oldArr[i - 1] })
    i--
  }
  while (j > 0) {
    out.unshift({ kind: 'added', newValue: newArr[j - 1] })
    j--
  }
  return out
}

const DIFF_ROW_TONE = {
  removed: 'border-l-2 border-l-rose-400 bg-rose-50/70',
  added: 'border-l-2 border-l-emerald-500 bg-emerald-50/70',
  unchanged: 'border-l-2 border-l-transparent',
}

function DiffRequirementBullet({ kind, value }) {
  return (
    <li
      className={`-mx-7 flex items-start gap-2.5 px-7 py-1.5 ${DIFF_ROW_TONE[kind]}`}
    >
      <span className="mt-[9px] inline-block h-1 w-1 shrink-0 rounded-full bg-neutral-500" />
      <div className="flex-1 text-[13px] leading-relaxed text-ink-800">
        <InlineCode text={value} />
      </div>
    </li>
  )
}

function DiffDefinitionBullet({ kind, term, body }) {
  return (
    <li
      className={`-mx-7 flex items-start gap-2.5 px-7 py-1.5 ${DIFF_ROW_TONE[kind]}`}
    >
      <span className="mt-[9px] inline-block h-1 w-1 shrink-0 rounded-full bg-neutral-500" />
      <div className="flex flex-1 flex-wrap items-baseline gap-x-1 text-[13px] leading-relaxed text-ink-800">
        <span className="font-medium">{term}</span>
        <span>:</span>
        <span className="flex-1 min-w-[200px]">{body}</span>
      </div>
    </li>
  )
}

function DiffStepCard({ index, step, nextStep, isFirst }) {
  const titleChanged = step.title.trim() !== nextStep.title.trim()
  const reqDiff = alignSequences(
    step.requirements || [],
    nextStep.requirements || []
  )

  const oldDefStrings = (step.definitions || []).map((d) => `${d.term}|${d.body}`)
  const newDefStrings = (nextStep.definitions || []).map((d) => `${d.term}|${d.body}`)
  const defDiff = alignSequences(oldDefStrings, newDefStrings)

  const tablesUnion = []
  ;[...(step.tables || []), ...(nextStep.tables || [])].forEach((t) => {
    if (!tablesUnion.includes(t)) tablesUnion.push(t)
  })

  return (
    <article
      className={`relative ${isFirst ? '' : 'border-t border-neutral-200'}`}
    >
      {titleChanged ? (
        <div className="px-0 pt-0">
          <div
            className={`px-7 py-3 ${DIFF_ROW_TONE.removed}`}
          >
            <h3 className="text-[15px] text-ink-800">
              <span className="font-medium">Step {index + 1}: </span>
              <span className="font-semibold">{step.title}</span>
            </h3>
          </div>
          <div
            className={`px-7 py-3 ${DIFF_ROW_TONE.added}`}
          >
            <h3 className="text-[15px] text-ink-800">
              <span className="font-medium">Step {index + 1}: </span>
              <span className="font-semibold">{nextStep.title}</span>
            </h3>
          </div>
        </div>
      ) : (
        <div className="px-7 pb-1 pt-6">
          <h3 className="text-[15px] text-ink-800">
            <span className="font-medium">Step {index + 1}: </span>
            <span className="font-semibold">{step.title}</span>
          </h3>
        </div>
      )}

      <div className={`px-7 ${titleChanged ? 'pt-4' : 'pt-3'} pb-6`}>
        {(step.requirements?.length || nextStep.requirements?.length) > 0 && (
          <div className="mb-5">
            <SectionLabel icon={ClipboardText}>Requirements</SectionLabel>
            <ul className="ml-1 mt-3">
              {reqDiff.map((d, i) => (
                <DiffRequirementBullet
                  key={i}
                  kind={d.kind}
                  value={d.kind === 'removed' ? d.oldValue : d.newValue}
                />
              ))}
            </ul>
          </div>
        )}

        {tablesUnion.length > 0 && (
          <div className="mb-5">
            <SectionLabel icon={TableIcon}>Relevant Tables</SectionLabel>
            <div className="ml-1 mt-3 flex flex-wrap gap-2">
              {tablesUnion.map((t) => (
                <CodeChip key={t}>{t}</CodeChip>
              ))}
            </div>
          </div>
        )}

        {(step.definitions?.length || nextStep.definitions?.length) > 0 && (
          <div>
            <SectionLabel icon={BookOpen}>Relevant Definitions</SectionLabel>
            <ul className="ml-1 mt-3">
              {defDiff.map((d, i) => {
                const raw = d.kind === 'removed' ? d.oldValue : d.newValue
                const [term, ...rest] = raw.split('|')
                return (
                  <DiffDefinitionBullet
                    key={i}
                    kind={d.kind}
                    term={term}
                    body={rest.join('|')}
                  />
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </article>
  )
}

function AIActivityPanel({ activities, now }) {
  return (
    <aside className="activity-panel-enter flex w-[340px] shrink-0 flex-col border-l border-neutral-200 bg-neutral-50/40">
      <div className="flex items-center gap-2 border-b border-neutral-200 bg-white px-5 py-4">
        <span className="relative inline-flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-400 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary-500" />
        </span>
        <h2 className="text-sm font-medium text-ink-800">Updating your plan</h2>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {activities.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-muted">
            Starting…
          </div>
        ) : (
          <ol className="space-y-2.5">
            {activities.map((a, i) => {
              const Icon = a.icon
              return (
                <li
                  key={a.uid}
                  className={`activity-enter flex items-start gap-3 rounded-lg border border-neutral-200 bg-white p-3 transition-opacity duration-300 ${
                    i === 0 ? 'opacity-100' : 'opacity-70'
                  }`}
                >
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-500">
                    <Icon size={13} weight="fill" />
                  </div>
                  <div className="flex flex-1 flex-col">
                    <p className="text-[13px] leading-snug text-ink-800">{a.label}</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {relativeTime(a.addedAt, now)}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </aside>
  )
}

function PlanGenerationLoadingView({ activeIndex, prompt }) {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto px-7 py-12">
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-7">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-muted">
            <CircleNotch
              size={12}
              weight="bold"
              className="animate-spin text-primary-500"
            />
            Drafting plan
          </div>
          <h2 className="text-[20px] font-semibold leading-tight text-ink-900">
            Working on your analysis plan
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Building the steps to answer:{' '}
            <span className="font-medium text-ink-800">"{prompt}"</span>
          </p>
        </div>

        <ol className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          {PLAN_GEN_ACTIVITIES.map((activity, i) => (
            <StepRow
              key={activity.id}
              step={activity}
              status={statusFor(i, activeIndex)}
              isLast={i === PLAN_GEN_ACTIVITIES.length - 1}
            />
          ))}
        </ol>
      </div>
    </div>
  )
}

function AnalysisPlanView({ prompt }) {
  const initialPlan = useMemo(() => planSteps(), [])
  const [versions, setVersions] = useState(() => [
    {
      id: 'v1',
      versionNumber: 1,
      createdAt: new Date(),
      steps: cloneSteps(initialPlan),
      changeSummary: [],
    },
  ])
  const [currentVersionId, setCurrentVersionId] = useState('v1')
  const [steps, setSteps] = useState(() => cloneSteps(initialPlan))
  const [diffOpenIndex, setDiffOpenIndex] = useState(null)
  const [composer, setComposer] = useState('')
  const [applying, setApplying] = useState(false)
  const [aiActivities, setAiActivities] = useState([])
  const [versionMenuOpen, setVersionMenuOpen] = useState(false)
  const [generating, setGenerating] = useState(true)
  const [genActiveIndex, setGenActiveIndex] = useState(0)

  const composerRef = useRef(null)
  const versionMenuRef = useRef(null)
  const timeoutsRef = useRef([])
  const now = useNow(1000)
  const navigate = useNavigate()

  const planTitle = `${prompt.replace(/\.$/, '')} plan`

  const latestVersion = versions[versions.length - 1]
  const latestVersionId = latestVersion.id
  const currentVersion =
    versions.find((v) => v.id === currentVersionId) || latestVersion
  const isReadOnly = currentVersionId !== latestVersionId

  const currentVersionIndex = versions.findIndex((v) => v.id === currentVersionId)
  const nextVersion =
    isReadOnly && currentVersionIndex >= 0
      ? versions[currentVersionIndex + 1]
      : null

  const displayedSteps = isReadOnly ? currentVersion.steps : steps
  const baselineSteps = latestVersion.steps

  const editedFlags = isReadOnly
    ? displayedSteps.map(() => false)
    : displayedSteps.map((s, i) => stepIsEdited(s, baselineSteps[i]))
  const editedCount = editedFlags.filter(Boolean).length
  const lockedByEdits = !isReadOnly && !applying && editedCount > 0

  useEffect(() => {
    const ta = composerRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 100) + 'px'
  }, [composer])

  useEffect(() => {
    if (!versionMenuOpen) return
    function onDoc(e) {
      if (
        versionMenuRef.current &&
        !versionMenuRef.current.contains(e.target)
      ) {
        setVersionMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [versionMenuOpen])

  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach((t) => clearTimeout(t))
    }
  }, [])

  useEffect(() => {
    if (!generating) return
    if (genActiveIndex >= PLAN_GEN_ACTIVITIES.length) {
      const t = setTimeout(() => setGenerating(false), 500)
      return () => clearTimeout(t)
    }
    const t = setTimeout(
      () => setGenActiveIndex((i) => i + 1),
      PLAN_GEN_STEP_MS
    )
    return () => clearTimeout(t)
  }, [generating, genActiveIndex])

  function updateStep(stepIdx, updater) {
    if (isReadOnly || applying) return
    setSteps((prev) => prev.map((s, i) => (i === stepIdx ? updater(s) : s)))
  }

  function applyChanges() {
    if (applying || isReadOnly || editedCount === 0) return
    setApplying(true)
    setAiActivities([])
    setDiffOpenIndex(null)
    setVersionMenuOpen(false)

    let acc = 0
    ACTIVITY_SCRIPT.forEach((item, idx) => {
      acc += ACTIVITY_DELAYS[idx]
      const t = setTimeout(() => {
        setAiActivities((prev) => [
          { ...item, uid: `${Date.now()}-${idx}`, addedAt: Date.now() },
          ...prev,
        ])
      }, acc)
      timeoutsRef.current.push(t)
    })

    const finalize = setTimeout(() => {
      finalizeNewVersion()
    }, acc + 800)
    timeoutsRef.current.push(finalize)
  }

  function finalizeNewVersion() {
    const last = versions[versions.length - 1]
    const newSteps = cloneSteps(steps)
    const changeSummary = []
    newSteps.forEach((s, i) => {
      const oldS = last.steps[i]
      if (!oldS) return
      if (s.title.trim() !== oldS.title.trim()) {
        changeSummary.push({
          stepId: `${i}`,
          field: 'title',
          oldValue: oldS.title,
          newValue: s.title,
        })
      }
      ;(s.requirements || []).forEach((r, j) => {
        const o = oldS.requirements?.[j]
        if (o == null || r.trim() !== o.trim()) {
          changeSummary.push({
            stepId: `${i}`,
            field: 'description',
            oldValue: o ?? '',
            newValue: r,
          })
        }
      })
    })
    const nextVer = {
      id: `v${last.versionNumber + 1}`,
      versionNumber: last.versionNumber + 1,
      createdAt: new Date(),
      steps: newSteps,
      changeSummary,
    }
    setVersions((prev) => [...prev, nextVer])
    setCurrentVersionId(nextVer.id)
    setApplying(false)
    setAiActivities([])
    setDiffOpenIndex(null)
  }

  function selectVersion(id) {
    setDiffOpenIndex(null)
    setCurrentVersionId(id)
  }

  function backToLatest() {
    selectVersion(latestVersionId)
  }

  return (
    <div className="flex h-full w-full">
      <aside
        className={`flex w-[340px] shrink-0 flex-col border-r border-neutral-200 bg-white transition-opacity duration-300 ${
          applying || lockedByEdits ? 'pointer-events-none opacity-60' : ''
        }`}
        aria-disabled={applying || lockedByEdits}
      >
        <div className="flex items-center gap-2 px-4 pt-5">
          <Link
            to="/projects/stock-availability/channels"
            className="text-muted hover:text-ink-800"
            aria-label="Back"
          >
            <CaretLeft size={16} />
          </Link>
          <h2 className="text-[15px] font-medium text-ink-800">
            Availability Across Channels
          </h2>
        </div>

        <div className="mt-4 flex border-b border-neutral-200 px-4">
          <button
            type="button"
            className="-mb-px border-b-2 border-primary-500 px-3 py-3 text-xs font-medium text-primary-500"
          >
            Worksheet
          </button>
          <button
            type="button"
            className="-mb-px border-b-2 border-transparent px-3 py-3 text-xs font-medium text-muted hover:text-ink-800"
          >
            Chat
          </button>
        </div>

        <div className="px-4 py-4">
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3 text-left transition-colors hover:bg-neutral-50"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100">
              <ClipboardText size={16} className="text-neutral-600" />
            </div>
            <div className="flex flex-1 flex-col gap-1 overflow-hidden">
              <div className="flex items-center gap-1.5 text-[10px] font-medium text-muted">
                {generating ? (
                  <>
                    <CircleNotch
                      size={10}
                      weight="bold"
                      className="animate-spin text-primary-500"
                    />
                    Drafting plan…
                  </>
                ) : (
                  <>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Plan | v{latestVersion.versionNumber}
                  </>
                )}
              </div>
              <p className="line-clamp-2 text-xs leading-snug text-ink-800">
                {planTitle}
              </p>
            </div>
            <CaretRight size={14} className="shrink-0 text-muted" />
          </button>
        </div>

        <div className="flex-1" />

        <div className="border-t border-neutral-200 p-4">
          <div className="rounded-xl border border-neutral-200 bg-white shadow-sm transition-all duration-200 focus-within:border-primary-300">
            <textarea
              ref={composerRef}
              value={composer}
              onChange={(e) => setComposer(e.target.value)}
              rows={2}
              placeholder="Build a multi-step analysis to answer the following question"
              className="block w-full resize-none rounded-t-xl bg-transparent px-3 pb-2 pt-3 text-xs leading-relaxed text-ink-800 placeholder:text-neutral-400 focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2 border-t border-neutral-100 px-2 py-2">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-2.5 py-1 text-[11px] font-medium text-ink-800 transition-colors hover:bg-neutral-50"
              >
                <Target size={11} weight="bold" className="text-primary-500" />
                Build an Analysis
                <CaretDown size={9} className="text-muted" />
              </button>
              <button
                type="button"
                aria-label="Send"
                disabled={composer.trim().length === 0}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-500 text-white transition-colors hover:bg-primary-600 disabled:bg-neutral-200 disabled:text-neutral-400"
              >
                <ArrowUp size={12} weight="bold" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <section className="relative flex flex-1 flex-col overflow-hidden bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 px-7 py-4">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-neutral-100">
              <ClipboardText size={14} className="text-neutral-600" />
            </div>
            <h1 className="truncate text-sm text-ink-800">
              <span className="text-muted">Plan: </span>
              <span className="font-medium">{planTitle}</span>
            </h1>
          </div>
          {!generating && (
            <div
              className={`flex shrink-0 items-center gap-3 transition-opacity duration-300 ${
                applying || lockedByEdits ? 'pointer-events-none opacity-50' : ''
              }`}
              aria-disabled={applying || lockedByEdits}
            >
              <VersionSelector
                versions={versions}
                currentVersionId={currentVersionId}
                latestVersionId={latestVersionId}
                onSelect={selectVersion}
                now={now}
                open={versionMenuOpen}
                onOpenChange={setVersionMenuOpen}
                containerRef={versionMenuRef}
              />
              <button
                type="button"
                aria-label="History"
                className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-neutral-100 hover:text-ink-800"
              >
                <ClockCounterClockwise size={14} />
              </button>
            </div>
          )}
        </div>

        {generating ? (
          <PlanGenerationLoadingView
            activeIndex={genActiveIndex}
            prompt={prompt}
          />
        ) : (
        <>
        <div
          className={`flex-1 overflow-y-auto transition-all duration-300 ${
            applying ? 'pointer-events-none opacity-60' : ''
          }`}
          aria-disabled={applying}
        >
          {displayedSteps.map((step, i) =>
            isReadOnly && nextVersion ? (
              <DiffStepCard
                key={`${currentVersionId}-${i}`}
                index={i}
                step={step}
                nextStep={nextVersion.steps[i] || step}
                isFirst={i === 0}
              />
            ) : (
              <StepCard
                key={`${currentVersionId}-${i}`}
                index={i}
                step={step}
                original={baselineSteps[i]}
                isFirst={i === 0}
                isEdited={editedFlags[i]}
                diffOpen={diffOpenIndex === i}
                onToggleDiff={(open) => setDiffOpenIndex(open ? i : null)}
                onUpdate={(updater) => updateStep(i, updater)}
              />
            )
          )}
        </div>

        {isReadOnly && <DiffNoticePill onClose={backToLatest} />}

        <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-7 py-4">
          <button
            type="button"
            disabled={applying || lockedByEdits}
            className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-ink-800 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <PencilSimple
              size={14}
              weight="bold"
              className="text-primary-500"
            />
            Modify Plan
            <CaretUp size={12} className="text-muted" />
          </button>
          <div className="flex items-center gap-2">
            {!isReadOnly && (
              <button
                type="button"
                onClick={applyChanges}
                disabled={editedCount === 0 || applying}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  applying
                    ? 'cursor-wait bg-primary-500 text-white'
                    : editedCount === 0
                    ? 'cursor-not-allowed bg-neutral-200 text-neutral-400'
                    : 'bg-primary-500 text-white hover:bg-primary-600'
                }`}
              >
                {applying ? (
                  <>
                    <CircleNotch size={14} weight="bold" className="animate-spin" />
                    Applying changes…
                  </>
                ) : (
                  <>
                    <CheckCircle
                      size={14}
                      weight={editedCount > 0 ? 'fill' : 'regular'}
                    />
                    Apply changes
                    {editedCount > 0 && (
                      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/20 px-1.5 text-[11px] font-semibold tabular-nums">
                        {editedCount}
                      </span>
                    )}
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                navigate('/projects/stock-availability/execution')
              }
              disabled={isReadOnly || applying || lockedByEdits}
              title={
                isReadOnly
                  ? 'Switch to the latest version to run this plan'
                  : lockedByEdits
                  ? 'Apply your changes before running'
                  : undefined
              }
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                isReadOnly || applying || lockedByEdits
                  ? 'cursor-not-allowed bg-neutral-200 text-neutral-400'
                  : 'bg-primary-500 text-white hover:bg-primary-600'
              }`}
            >
              <Play size={12} weight="fill" />
              Run
            </button>
          </div>
        </div>
        </>
        )}
      </section>

      {applying && <AIActivityPanel activities={aiActivities} now={now} />}
    </div>
  )
}

const otherModes = {
  quick: {
    label: 'Quick Analysis',
    icon: Lightning,
    intro: () =>
      "On it — I'll parse the question, run a quick aggregate, and come back with a short, direct answer.",
    steps: [
      {
        id: 'parse',
        icon: Lightbulb,
        title: 'Understand the question',
        description: 'Parsing intent and identifying the metric to compute',
      },
      {
        id: 'query',
        icon: Database,
        title: 'Query the data',
        description: 'Running a focused aggregate on the most relevant table',
      },
      {
        id: 'summarize',
        icon: Note,
        title: 'Summarize the answer',
        description: 'Pulling out the headline number and a one-line takeaway',
      },
    ],
  },
  explore: {
    label: 'Explore Data',
    icon: MagnifyingGlass,
    intro: () =>
      "Setting up an exploration view — I'll surface the right dataset, apply starting filters, and hand you an interactive grid.",
    steps: [
      {
        id: 'parse',
        icon: Lightbulb,
        title: 'Understand what to explore',
        description:
          'Identifying the dataset and starting filters from your prompt',
      },
      {
        id: 'surface',
        icon: Database,
        title: 'Surface the dataset',
        description: 'Loading rows, columns, and quick distribution stats',
      },
      {
        id: 'ready',
        icon: MagnifyingGlass,
        title: 'Open interactive view',
        description: 'Ready to filter, sort, and drill into any slice',
      },
    ],
  },
}

function statusFor(index, activeIndex) {
  if (index < activeIndex) return 'done'
  if (index === activeIndex) return 'in-progress'
  return 'pending'
}

function StepIndicator({ status, Icon }) {
  if (status === 'done') {
    return (
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-500 text-white shadow-sm">
        <Check size={16} weight="bold" />
      </div>
    )
  }
  if (status === 'in-progress') {
    return (
      <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-primary-500 bg-primary-50 text-primary-500">
        <CircleNotch size={16} weight="bold" className="animate-spin" />
      </div>
    )
  }
  return (
    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-400">
      <Icon size={14} weight="regular" />
    </div>
  )
}

function StepRow({ step, status, isLast }) {
  const titleClass =
    status === 'pending'
      ? 'text-sm font-medium text-neutral-400'
      : 'text-sm font-medium text-ink-800'
  const descClass =
    status === 'pending'
      ? 'text-xs leading-relaxed text-neutral-300'
      : 'text-xs leading-relaxed text-muted'
  const connectorClass =
    status === 'done'
      ? 'bg-primary-500'
      : status === 'in-progress'
      ? 'bg-gradient-to-b from-primary-500 to-neutral-200'
      : 'bg-neutral-200'

  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      {!isLast && (
        <span
          aria-hidden="true"
          className={`absolute left-[18px] top-9 h-[calc(100%-12px)] w-px ${connectorClass}`}
        />
      )}
      <StepIndicator status={status} Icon={step.icon} />
      <div className="flex flex-1 flex-col gap-1 pt-1">
        <div className="flex items-center gap-2">
          <span className={titleClass}>{step.title}</span>
          {status === 'in-progress' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary-600">
              Working
            </span>
          )}
          {status === 'done' && (
            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-soft">
              Done
            </span>
          )}
        </div>
        <p className={descClass}>{step.description}</p>
      </div>
    </li>
  )
}

function ProgressView({ modeId, prompt }) {
  const mode = otherModes[modeId] || otherModes.quick
  const ModeIcon = mode.icon

  const [activeIndex, setActiveIndex] = useState(
    Math.min(1, Math.max(0, mode.steps.length - 1))
  )

  useEffect(() => {
    setActiveIndex(Math.min(1, Math.max(0, mode.steps.length - 1)))
  }, [modeId])

  useEffect(() => {
    if (activeIndex >= mode.steps.length) return
    const t = setTimeout(() => setActiveIndex((i) => i + 1), 3500)
    return () => clearTimeout(t)
  }, [activeIndex, mode.steps.length])

  const completed = Math.min(activeIndex, mode.steps.length)
  const isFinished = activeIndex >= mode.steps.length

  return (
    <div className="h-full w-full overflow-y-auto px-2.5 py-12">
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-6">
        <nav className="flex items-center gap-2 text-xs text-muted">
          <Link to="/projects" className="hover:text-ink-800">
            Projects
          </Link>
          <span>/</span>
          <Link
            to="/projects/stock-availability"
            className="hover:text-ink-800"
          >
            Stock Availability
          </Link>
          <span>/</span>
          <span className="text-ink-800">{mode.label}</span>
        </nav>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
          <aside className="flex flex-col gap-4">
            <Link
              to="/projects/stock-availability"
              className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink-800"
            >
              <ArrowLeft size={14} />
              Back to workspace
            </Link>

            <div className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted">
                <ModeIcon size={12} weight="fill" className="text-primary-500" />
                {mode.label}
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-300 to-primary-600 text-[10px] font-semibold text-white">
                  AS
                </div>
                <div className="flex-1 rounded-2xl rounded-tl-md bg-neutral-100 px-4 py-3">
                  <p className="text-sm leading-relaxed text-ink-800">
                    {prompt}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-500 text-white">
                  <Sparkle size={12} weight="fill" />
                </div>
                <div className="flex-1 rounded-2xl rounded-tl-md border border-neutral-100 bg-white px-4 py-3">
                  <p className="text-sm leading-relaxed text-ink-800">
                    {mode.intro(mode.steps.length)}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={isFinished}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-ink-800 transition-all duration-200 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Stop size={14} weight="fill" className="text-rose-500" />
              {isFinished ? 'Run complete' : 'Stop'}
            </button>
          </aside>

          <section className="flex flex-col gap-5 rounded-2xl border border-neutral-200 bg-white p-7 shadow-sm">
            <header className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h1 className="text-lg font-semibold text-black">
                  {modeId === 'quick' ? 'Quick run' : 'Exploration setup'}
                </h1>
                <p className="text-xs text-muted">
                  {isFinished
                    ? 'All steps complete.'
                    : `Step ${completed + 1} of ${mode.steps.length} · ${
                        mode.steps[completed]?.title
                      }`}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-muted">
                <span className="tabular-nums">
                  {completed}/{mode.steps.length}
                </span>
                <div className="h-1.5 w-32 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full bg-primary-500 transition-all duration-500"
                    style={{
                      width: `${(completed / mode.steps.length) * 100}%`,
                    }}
                  />
                </div>
              </div>
            </header>

            <ol className="flex flex-col">
              {mode.steps.map((step, i) => (
                <StepRow
                  key={step.id}
                  step={step}
                  status={statusFor(i, activeIndex)}
                  isLast={i === mode.steps.length - 1}
                />
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}

export default function AnalysisInProgress() {
  const location = useLocation()
  const modeId = location.state?.mode || 'analysis'
  const prompt = location.state?.prompt || EXAMPLE_PROMPT

  if (modeId === 'analysis') {
    return <AnalysisPlanView prompt={prompt} />
  }
  return <ProgressView modeId={modeId} prompt={prompt} />
}
