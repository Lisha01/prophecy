import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowUp,
  Bookmark,
  BookmarkSimple,
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
  ChartLineUp,
  Check,
  CheckCircle,
  Circle,
  CircleNotch,
  Clock,
  ClockCounterClockwise,
  DownloadSimple,
  Function as FunctionIcon,
  Info,
  Note,
  Play,
  Stop,
  Table as TableIcon,
  Target,
  Warning,
} from '@phosphor-icons/react'

const PLAN_TITLE =
  'Medicine availability across regions and distribution channels plan'

const EXECUTION_STEPS = [
  {
    id: 'ingest',
    title: 'Ingest 4 source systems and standardize schema',
    output: {
      cardTitle: 'Unified Inventory Snapshot (Staging Layer Preview)',
      columns: [
        { key: 'idx', label: '#', width: 'w-[64px]' },
        { key: 'product_id', label: 'product_id' },
        { key: 'location_id', label: 'location_id' },
        { key: 'channel', label: 'channel' },
        { key: 'on_hand', label: 'on_hand' },
      ],
      rows: [
        { idx: 1, product_id: 'MED123', location_id: '211', channel: 'Summary', on_hand: '2023-05-02 06:24:26' },
        { idx: 2, product_id: 'MED123', location_id: '73.57', channel: 'Summary', on_hand: '2023-05-05 12:29:12' },
        { idx: 3, product_id: 'MED123', location_id: '9326', channel: 'Summary', on_hand: '2023-05-05 14:01:31' },
        { idx: 4, product_id: 'MED456', location_id: 'Email', channel: 'Summary', on_hand: '2023-05-08 16:18:44' },
        { idx: 5, product_id: 'MED456', location_id: 'Others', channel: 'Summary', on_hand: '2023-05-11 05:36:34' },
        { idx: 6, product_id: 'Low Activity Avg Cycle Length', location_id: '43.33', channel: 'Summary', on_hand: '2023-05-11 07:58:45' },
        { idx: 7, product_id: 'Medium Activity Avg Cycle Length', location_id: '61.91', channel: 'Summary', on_hand: '2023-05-17 09:58:54' },
        { idx: 8, product_id: 'High Activity Avg Cycle Length', location_id: '100.09', channel: 'Summary', on_hand: '2023-05-17 11:06:17' },
        { idx: 9, product_id: '', location_id: '', channel: 'Volume Analysis', on_hand: '2022-03-08 19:24:59' },
        { idx: 10, product_id: '', location_id: '', channel: 'Volume Analysis', on_hand: '2023-05-23 07:28:14' },
      ],
      total: 226,
    },
    formula: `SELECT
  product_id,
  location_id,
  channel,
  on_hand,
  source_system
FROM (
  SELECT * FROM inventory.system_a_snapshot
  UNION ALL
  SELECT * FROM inventory.system_b_snapshot
  UNION ALL
  SELECT * FROM inventory.system_c_snapshot
  UNION ALL
  SELECT * FROM inventory.system_d_snapshot
)
WHERE snapshot_date >= CURRENT_DATE - INTERVAL '30 days';`,
    formulaExplanation:
      'Unions the four upstream inventory snapshots into a single staging dataset, trimmed to the last 30 days, so downstream steps can reason about a unified view.',
  },
  {
    id: 'join',
    title: 'Join across systems and compute core metrics',
    output: {
      cardTitle: 'Core Metrics by Region & Channel',
      columns: [
        { key: 'idx', label: '#', width: 'w-[64px]' },
        { key: 'region', label: 'region' },
        { key: 'channel', label: 'channel' },
        { key: 'on_hand', label: 'on_hand' },
        { key: 'demand_30d', label: 'demand_30d' },
        { key: 'availability_pct', label: 'availability_pct' },
      ],
      rows: [
        { idx: 1, region: 'North', channel: 'Pharmacy', on_hand: '12,430', demand_30d: '14,210', availability_pct: '87.5%' },
        { idx: 2, region: 'North', channel: 'Hospital', on_hand: '5,820', demand_30d: '5,140', availability_pct: '100%' },
        { idx: 3, region: 'East', channel: 'Pharmacy', on_hand: '9,114', demand_30d: '11,500', availability_pct: '79.2%' },
        { idx: 4, region: 'East', channel: 'Hospital', on_hand: '4,760', demand_30d: '4,920', availability_pct: '96.7%' },
        { idx: 5, region: 'East', channel: 'Online', on_hand: '2,901', demand_30d: '4,488', availability_pct: '64.6%' },
        { idx: 6, region: 'South', channel: 'Pharmacy', on_hand: '11,288', demand_30d: '11,920', availability_pct: '94.7%' },
        { idx: 7, region: 'South', channel: 'Hospital', on_hand: '6,455', demand_30d: '7,011', availability_pct: '92.1%' },
        { idx: 8, region: 'South', channel: 'Online', on_hand: '3,212', demand_30d: '3,090', availability_pct: '100%' },
        { idx: 9, region: 'West', channel: 'Pharmacy', on_hand: '14,901', demand_30d: '13,855', availability_pct: '100%' },
        { idx: 10, region: 'West', channel: 'Hospital', on_hand: '7,002', demand_30d: '8,402', availability_pct: '83.3%' },
      ],
      total: 412,
    },
    formula: `SELECT
  r.region_name AS region,
  c.channel_name AS channel,
  SUM(i.on_hand)                                    AS on_hand,
  SUM(d.demand)                                     AS demand_30d,
  ROUND(
    SUM(i.on_hand)::numeric / NULLIF(SUM(d.demand), 0) * 100,
    1
  )                                                 AS availability_pct
FROM staging.unified_inventory i
JOIN regions.lookup       r USING (region_id)
JOIN channels.directory   c USING (channel_id)
JOIN demand.last_30_days  d USING (product_id, region_id, channel_id)
GROUP BY r.region_name, c.channel_name;`,
    formulaExplanation:
      'Joins the unified inventory to regions, channels, and 30-day demand to compute the core metrics: on-hand totals, recent demand, and availability percentage per region/channel.',
  },
  {
    id: 'model',
    title: 'Build model layer: status, regional, channel, and trend',
    fullTitle:
      'Build model layer: status, regional, channel, and trend',
    output: {
      cardTitle: 'Availability Model (Status, Regional, Channel, Trend)',
      columns: [
        { key: 'idx', label: '#', width: 'w-[64px]' },
        { key: 'region', label: 'region' },
        { key: 'channel', label: 'channel' },
        { key: 'status', label: 'status' },
        { key: 'trend', label: 'trend' },
        { key: 'score', label: 'score' },
      ],
      rows: [
        { idx: 1, region: 'North', channel: 'Pharmacy', status: 'At risk',  trend: '↓ 4.2%',  score: 0.82 },
        { idx: 2, region: 'North', channel: 'Hospital', status: 'Healthy',  trend: '→ 0.1%',  score: 0.97 },
        { idx: 3, region: 'East',  channel: 'Pharmacy', status: 'At risk',  trend: '↓ 6.8%',  score: 0.74 },
        { idx: 4, region: 'East',  channel: 'Hospital', status: 'Healthy',  trend: '↑ 1.4%',  score: 0.94 },
        { idx: 5, region: 'East',  channel: 'Online',   status: 'Critical', trend: '↓ 12.1%', score: 0.61 },
        { idx: 6, region: 'South', channel: 'Pharmacy', status: 'Healthy',  trend: '↑ 0.6%',  score: 0.93 },
        { idx: 7, region: 'South', channel: 'Hospital', status: 'Healthy',  trend: '↑ 2.0%',  score: 0.91 },
        { idx: 8, region: 'South', channel: 'Online',   status: 'Healthy',  trend: '↑ 3.1%',  score: 0.98 },
        { idx: 9, region: 'West',  channel: 'Pharmacy', status: 'Healthy',  trend: '↑ 1.1%',  score: 0.99 },
        { idx: 10, region: 'West', channel: 'Hospital', status: 'At risk',  trend: '↓ 2.7%',  score: 0.81 },
      ],
      total: 96,
    },
    formula: `WITH base AS (
  SELECT * FROM analytics.availability_by_cell
)
SELECT
  region,
  channel,
  CASE
    WHEN availability_pct < 70 THEN 'Critical'
    WHEN availability_pct < 90 THEN 'At risk'
    ELSE 'Healthy'
  END                                              AS status,
  CONCAT(
    CASE WHEN delta_30d > 0 THEN '↑' WHEN delta_30d < 0 THEN '↓' ELSE '→' END,
    ' ', ABS(ROUND(delta_30d, 1)), '%'
  )                                                AS trend,
  ROUND(availability_pct / 100.0, 2)               AS score
FROM base;`,
    formulaExplanation:
      'Layers status, trend, and score on top of the joined metrics: a CASE statement classifies each region/channel cell, and the recent delta drives the trend arrow.',
  },
  {
    id: 'publish',
    title: 'Publish dataset, dashboard, alerts, and API',
    output: {
      cardTitle: 'Publication Manifest',
      columns: [
        { key: 'idx', label: '#', width: 'w-[64px]' },
        { key: 'name', label: 'name' },
        { key: 'kind', label: 'kind' },
        { key: 'status', label: 'status' },
        { key: 'updated_at', label: 'updated_at' },
      ],
      rows: [
        { idx: 1, name: 'analytics.availability_model',         kind: 'dataset',   status: 'Published', updated_at: '2026-05-06 09:14:02' },
        { idx: 2, name: 'Availability Across Channels',         kind: 'dashboard', status: 'Published', updated_at: '2026-05-06 09:14:11' },
        { idx: 3, name: 'availability_critical_alert',          kind: 'alert',     status: 'Active',    updated_at: '2026-05-06 09:14:13' },
        { idx: 4, name: 'availability_at_risk_alert',           kind: 'alert',     status: 'Active',    updated_at: '2026-05-06 09:14:13' },
        { idx: 5, name: '/api/availability/by-cell',            kind: 'api',       status: 'Live',      updated_at: '2026-05-06 09:14:18' },
        { idx: 6, name: '/api/availability/trend',              kind: 'api',       status: 'Live',      updated_at: '2026-05-06 09:14:18' },
      ],
      total: 6,
    },
    formula: `-- Register dataset, dashboard, alerts, and API endpoints
INSERT INTO publish.registry (name, kind, payload)
VALUES
  ('analytics.availability_model', 'dataset',   :model_payload),
  ('Availability Across Channels', 'dashboard', :dashboard_payload),
  ('availability_critical_alert',  'alert',     :critical_alert),
  ('availability_at_risk_alert',   'alert',     :at_risk_alert),
  ('/api/availability/by-cell',    'api',       :api_by_cell),
  ('/api/availability/trend',      'api',       :api_trend);

CALL publish.notify_subscribers('availability', :version);`,
    formulaExplanation:
      'Registers the modeled dataset, dashboard, alerts, and API endpoints in the publication registry, then notifies downstream subscribers.',
  },
]

const STEP_DURATION_MS = 4000

function StepIndicator({ status }) {
  if (status === 'running') {
    return (
      <CircleNotch
        size={14}
        weight="bold"
        className="shrink-0 animate-spin text-primary-500"
      />
    )
  }
  if (status === 'done') {
    return (
      <CheckCircle
        size={14}
        weight="fill"
        className="shrink-0 text-primary-500"
      />
    )
  }
  if (status === 'paused') {
    return (
      <span
        aria-hidden="true"
        className="block h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500 ring-2 ring-amber-100"
      />
    )
  }
  return <Circle size={14} className="shrink-0 text-neutral-300" />
}

function StepNavRow({ step, index, isSelected, onSelect }) {
  const label = `Step ${index + 1}: ${step.title}`
  return (
    <button
      type="button"
      onClick={onSelect}
      title={label}
      className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors ${
        isSelected
          ? 'bg-primary-50 text-primary-600'
          : 'text-neutral-700 hover:bg-neutral-50'
      }`}
    >
      <StepIndicator status={step.status} />
      <span className="flex-1 truncate text-[13px]">
        <span className="font-medium">Step {index + 1}: </span>
        {step.title}
      </span>
    </button>
  )
}

function StepConnector({ prevStatus }) {
  const color = prevStatus === 'done' ? 'bg-primary-500' : 'bg-neutral-200'
  return (
    <div aria-hidden="true" className={`my-0.5 ml-[15px] h-3 w-px ${color}`} />
  )
}

function PlanSummaryCard() {
  return (
    <button
      type="button"
      className="flex w-full items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3 text-left transition-colors hover:bg-neutral-50"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100">
        <ClipboardishIcon />
      </div>
      <div className="flex flex-1 flex-col gap-1 overflow-hidden">
        <div className="flex items-center gap-1.5 text-[10px] font-medium text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Plan | v2
        </div>
        <p className="line-clamp-2 text-xs leading-snug text-ink-800">
          {PLAN_TITLE}
        </p>
      </div>
      <CaretRight size={14} className="shrink-0 text-muted" />
    </button>
  )
}

function ClipboardishIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="text-neutral-600"
    >
      <rect
        x="4"
        y="3"
        width="16"
        height="18"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M8 8h6M8 12h8M8 16h5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ExecutionCard({ steps, selectedId, onSelect }) {
  return (
    <div className="rounded-xl border-2 border-primary-500 bg-white p-3 shadow-[0_0_0_4px_rgba(76,77,220,0.06)]">
      <button
        type="button"
        className="flex w-full items-center gap-3 text-left"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100">
          <TableIcon size={16} className="text-neutral-600" />
        </div>
        <div className="flex flex-1 flex-col gap-0.5 overflow-hidden">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-800">
            <Play size={11} weight="fill" className="text-primary-500" />
            Execution
            <Info size={11} className="text-neutral-400" />
          </div>
          <p className="truncate text-xs font-medium text-ink-800">
            Medicine availability
          </p>
        </div>
        <CaretRight size={14} className="shrink-0 text-muted" />
      </button>

      <div className="mt-3 flex flex-col">
        {steps.map((step, i) => (
          <div key={step.id}>
            {i > 0 && <StepConnector prevStatus={steps[i - 1].status} />}
            <StepNavRow
              step={step}
              index={i}
              isSelected={selectedId === step.id}
              onSelect={() => onSelect(step.id)}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

const COMPOSER_MODE_GROUPS = [
  {
    section: 'Create from Analysis',
    items: [
      {
        id: 'memo',
        label: 'Generate Memo',
        icon: Note,
        placeholder: 'Describe the memo you want to generate from this analysis',
      },
      {
        id: 'chart',
        label: 'Create Chart',
        icon: ChartLineUp,
        placeholder: 'Describe the chart to build from the results of this analysis',
      },
      {
        id: 'definition',
        label: 'Save as Definition',
        icon: BookmarkSimple,
        placeholder: 'Name and describe the definition to save from this analysis',
      },
    ],
  },
  {
    section: 'Start New',
    items: [
      {
        id: 'quick',
        label: 'Quick Analysis',
        icon: Play,
        placeholder: 'Ask a quick question about your data',
      },
      {
        id: 'build',
        label: 'Build an Analysis',
        icon: Target,
        placeholder: 'Describe the analysis you want to run',
      },
    ],
  },
]

function findComposerMode(id) {
  for (const group of COMPOSER_MODE_GROUPS) {
    const found = group.items.find((i) => i.id === id)
    if (found) return found
  }
  return COMPOSER_MODE_GROUPS[0].items[1]
}

function Composer() {
  const [value, setValue] = useState('')
  const [modeId, setModeId] = useState('chart')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const dropdownRef = useRef(null)

  const mode = findComposerMode(modeId)
  const ModeIcon = mode.icon

  useEffect(() => {
    const ta = ref.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 100) + 'px'
  }, [value])

  useEffect(() => {
    if (!open) return
    function onDoc(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm transition-all duration-200 focus-within:border-primary-300">
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={2}
        placeholder={mode.placeholder}
        className="block w-full resize-none rounded-t-xl bg-transparent px-3 pb-2 pt-3 text-xs leading-relaxed text-ink-800 placeholder:text-neutral-400 focus:outline-none"
      />
      <div className="flex items-center justify-between gap-2 border-t border-neutral-100 px-2 py-2">
        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-2.5 py-1 text-[11px] font-medium text-ink-800 transition-colors hover:bg-neutral-50"
          >
            <ModeIcon
              size={11}
              weight="bold"
              className="text-primary-500"
            />
            {mode.label}
            {open ? (
              <CaretUp size={9} className="text-muted" />
            ) : (
              <CaretDown size={9} className="text-muted" />
            )}
          </button>
          {open && (
            <div className="absolute bottom-full left-0 z-30 mb-2 w-[260px] origin-bottom-left overflow-hidden rounded-xl border border-neutral-200 bg-white p-1 shadow-lg ring-1 ring-black/5">
              {COMPOSER_MODE_GROUPS.map((group, gi) => (
                <div
                  key={group.section}
                  className={
                    gi > 0
                      ? 'mt-1 border-t border-neutral-100 pt-1'
                      : ''
                  }
                >
                  <div className="px-3 pb-1 pt-1.5 text-[10px] font-medium uppercase tracking-wider text-muted">
                    {group.section}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const selected = item.id === modeId
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setModeId(item.id)
                          setOpen(false)
                        }}
                        className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px] text-ink-800 transition-colors hover:bg-neutral-100"
                      >
                        <Icon
                          size={14}
                          className="shrink-0 text-neutral-600"
                        />
                        <span className="flex-1 truncate">{item.label}</span>
                        {selected && (
                          <Check
                            size={14}
                            weight="bold"
                            className="shrink-0 text-primary-500"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          aria-label="Send"
          disabled={value.trim().length === 0}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-500 text-white transition-colors hover:bg-primary-600 disabled:bg-neutral-200 disabled:text-neutral-400"
        >
          <ArrowUp size={12} weight="bold" />
        </button>
      </div>
    </div>
  )
}

function OutputCard({ output }) {
  const start = 1
  const end = Math.min(output.rows.length, output.total)
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <TableIcon size={16} className="shrink-0 text-neutral-600" />
          <h3 className="truncate text-[13px] font-medium text-ink-800">
            {output.cardTitle}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-md border border-primary-200 bg-white px-2.5 py-1 text-[11px] font-medium text-primary-600 transition-colors hover:bg-primary-50"
          >
            <Bookmark size={12} weight="bold" />
            Save & Add to Dashboard
          </button>
          <button
            type="button"
            aria-label="Download"
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-neutral-100 hover:text-ink-800"
          >
            <DownloadSimple size={14} />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="bg-neutral-50">
            <tr className="text-left text-neutral-700">
              {output.columns.map((c) => (
                <th
                  key={c.key}
                  className={`px-5 py-3 font-medium ${c.width || ''}`}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {output.rows.map((r, i) => (
              <tr
                key={i}
                className="border-t border-neutral-100 text-ink-800"
              >
                {output.columns.map((c) => (
                  <td key={c.key} className="px-5 py-3 align-top">
                    {r[c.key] === undefined || r[c.key] === ''
                      ? ''
                      : String(r[c.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-neutral-200 px-5 py-3">
        <div className="flex items-center gap-2 text-xs text-muted">
          <button
            type="button"
            aria-label="Previous page"
            disabled
            className="flex h-6 w-6 items-center justify-center rounded text-muted disabled:opacity-40"
          >
            <CaretLeft size={12} />
          </button>
          <span className="tabular-nums">
            {start}-{end} of {output.total}
          </span>
          <button
            type="button"
            aria-label="Next page"
            className="flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-neutral-100 hover:text-ink-800"
          >
            <CaretRight size={12} />
          </button>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          Count:
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 py-0.5 text-xs font-medium text-ink-800 transition-colors hover:bg-neutral-50"
          >
            {output.total}
            <CaretDown size={10} />
          </button>
        </div>
      </div>
    </div>
  )
}

function highlightSql(text) {
  const keywords = [
    'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT', 'RIGHT', 'INNER',
    'OUTER', 'ON', 'USING', 'GROUP BY', 'ORDER BY', 'AS', 'WITH',
    'UNION', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'INSERT',
    'INTO', 'VALUES', 'CALL', 'AND', 'OR', 'NULLIF', 'ROUND', 'SUM',
    'CONCAT', 'ABS', 'CURRENT_DATE', 'INTERVAL',
  ]
  const pattern = new RegExp(`\\b(${keywords.join('|')})\\b`, 'g')
  const lines = text.split('\n')
  return lines.map((line, li) => {
    const parts = []
    let last = 0
    let match
    pattern.lastIndex = 0
    while ((match = pattern.exec(line)) !== null) {
      if (match.index > last) parts.push({ text: line.slice(last, match.index), kw: false })
      parts.push({ text: match[0], kw: true })
      last = match.index + match[0].length
    }
    if (last < line.length) parts.push({ text: line.slice(last), kw: false })
    return (
      <div key={li}>
        {parts.length === 0 ? <>&nbsp;</> : null}
        {parts.map((p, i) =>
          p.kw ? (
            <span key={i} className="font-semibold text-primary-700">
              {p.text}
            </span>
          ) : (
            <span key={i}>{p.text}</span>
          )
        )}
      </div>
    )
  })
}

function relativeTime(ts, now) {
  const diff = Math.max(0, Math.floor((now - ts) / 1000))
  if (diff < 5) return 'just now'
  if (diff < 60) return `${diff}s ago`
  const min = Math.floor(diff / 60)
  if (min === 1) return '1 min ago'
  if (min < 60) return `${min} min ago`
  const hr = Math.floor(min / 60)
  if (hr === 1) return '1 hr ago'
  return `${hr} hr ago`
}

function useNow(intervalMs = 15000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

function alignLines(oldLines, newLines) {
  const eq = (a, b) => (a ?? '') === (b ?? '')
  const m = oldLines.length
  const n = newLines.length
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (eq(oldLines[i - 1], newLines[j - 1])) dp[i][j] = dp[i - 1][j - 1] + 1
      else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1])
    }
  }
  const out = []
  let i = m
  let j = n
  while (i > 0 && j > 0) {
    if (eq(oldLines[i - 1], newLines[j - 1])) {
      out.unshift({ kind: 'unchanged', value: newLines[j - 1] })
      i--
      j--
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      out.unshift({ kind: 'removed', value: oldLines[i - 1] })
      i--
    } else {
      out.unshift({ kind: 'added', value: newLines[j - 1] })
      j--
    }
  }
  while (i > 0) {
    out.unshift({ kind: 'removed', value: oldLines[i - 1] })
    i--
  }
  while (j > 0) {
    out.unshift({ kind: 'added', value: newLines[j - 1] })
    j--
  }
  return out
}

function FormulaDiff({ oldText, newText }) {
  const oldLines = oldText.split('\n')
  const newLines = newText.split('\n')
  const aligned = alignLines(oldLines, newLines)
  return (
    <div className="font-mono text-[12.5px] leading-6">
      {aligned.map((line, i) => {
        const tone =
          line.kind === 'removed'
            ? 'border-l-2 border-l-rose-400 bg-rose-50/70'
            : line.kind === 'added'
            ? 'border-l-2 border-l-emerald-500 bg-emerald-50/70'
            : 'border-l-2 border-l-transparent'
        return (
          <div key={i} className={`-mx-5 px-5 ${tone}`}>
            {line.value === '' ? ' ' : line.value}
          </div>
        )
      })}
    </div>
  )
}

function FormulaVersionSelector({
  versions,
  currentVersionId,
  latestVersionId,
  onSelect,
  open,
  onOpenChange,
  containerRef,
  now,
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
        className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
          isLatest
            ? 'border-neutral-200 text-ink-800 hover:bg-neutral-50'
            : 'border-primary-200 bg-primary-50 text-primary-600 hover:bg-primary-100'
        }`}
      >
        {!isLatest && <ClockCounterClockwise size={11} />}
        {label}
        <CaretDown
          size={9}
          className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-2 w-[240px] origin-top-right overflow-hidden rounded-xl border border-neutral-200 bg-white p-1 shadow-lg ring-1 ring-black/5">
          {[...versions].reverse().map((v) => {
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
                  <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink-800">
                    Version {v.versionNumber}
                    {isThisLatest && (
                      <span className="text-[9px] font-medium uppercase tracking-wide text-primary-500">
                        current
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-muted">
                    {relativeTime(v.createdAt.getTime(), now)}
                  </div>
                </div>
                {isSelected && (
                  <Check size={12} weight="bold" className="mt-1 text-primary-500" />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function FormulaDiffPill({ onClose }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-20 z-20 flex justify-center">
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

function FormulaView({ step, state, onChange, onApply, onSelectVersion }) {
  const [versionMenuOpen, setVersionMenuOpen] = useState(false)
  const versionMenuRef = useRef(null)
  const textareaRef = useRef(null)
  const now = useNow(15000)

  const { versions, currentVersionId, draft } = state
  const latestVersion = versions[versions.length - 1]
  const latestVersionId = latestVersion.id
  const currentVersion =
    versions.find((v) => v.id === currentVersionId) || latestVersion
  const isReadOnly = currentVersionId !== latestVersionId
  const hasEdits =
    !isReadOnly && draft.trim() !== latestVersion.formula.trim()

  const currentIndex = versions.findIndex((v) => v.id === currentVersionId)
  const nextVersion =
    isReadOnly && currentIndex >= 0 ? versions[currentIndex + 1] : null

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
    const ta = textareaRef.current
    if (!ta || isReadOnly) return
    ta.style.height = 'auto'
    ta.style.height = ta.scrollHeight + 'px'
  }, [draft, isReadOnly])

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-ink-800">
        {step.formulaExplanation}
      </p>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3">
          <div className="flex items-center gap-2">
            <FunctionIcon size={14} className="text-neutral-600" />
            <span className="text-[13px] font-medium text-ink-800">Formula</span>
            {hasEdits && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-medium text-primary-600">
                Edited
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <FormulaVersionSelector
              versions={versions}
              currentVersionId={currentVersionId}
              latestVersionId={latestVersionId}
              onSelect={onSelectVersion}
              open={versionMenuOpen}
              onOpenChange={setVersionMenuOpen}
              containerRef={versionMenuRef}
              now={now}
            />
            {!isReadOnly && (
              <button
                type="button"
                onClick={onApply}
                disabled={!hasEdits}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  hasEdits
                    ? 'bg-primary-500 text-white hover:bg-primary-600'
                    : 'cursor-not-allowed bg-neutral-200 text-neutral-400'
                }`}
              >
                <CheckCircle
                  size={12}
                  weight={hasEdits ? 'fill' : 'regular'}
                />
                Apply changes
              </button>
            )}
          </div>
        </div>

        <div className="bg-neutral-50 px-5 py-4">
          {isReadOnly && nextVersion ? (
            <FormulaDiff
              oldText={currentVersion.formula}
              newText={nextVersion.formula}
            />
          ) : isReadOnly ? (
            <pre className="whitespace-pre-wrap font-mono text-[12.5px] leading-6 text-neutral-800">
              {highlightSql(currentVersion.formula)}
            </pre>
          ) : (
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => onChange(e.target.value)}
              spellCheck={false}
              className="block w-full resize-none border-0 bg-transparent p-0 font-mono text-[12.5px] leading-6 text-neutral-800 focus:outline-none focus:ring-0"
            />
          )}
        </div>
      </div>
    </div>
  )
}

function PendingState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/40 px-6 py-16 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-neutral-400">
        <Clock size={18} />
      </div>
      <p className="text-sm font-medium text-ink-800">
        This step hasn't run yet
      </p>
      <p className="max-w-xs text-xs leading-relaxed text-muted">
        Output and formula will appear here once execution reaches this step.
      </p>
    </div>
  )
}

function BottomStrip({
  state,
  runningIndex,
  total,
  onStop,
  onResume,
  onDiscard,
}) {
  if (state === 'running') {
    return (
      <div className="flex items-center justify-between gap-4 border-t border-neutral-200 bg-white px-7 py-3">
        <div className="flex items-center gap-2.5 text-sm text-ink-800">
          <CircleNotch
            size={14}
            weight="bold"
            className="animate-spin text-primary-500"
          />
          Executing Step {runningIndex + 1} of {total}…
        </div>
        <button
          type="button"
          onClick={onStop}
          className="flex items-center gap-2 rounded-lg bg-primary-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-600"
        >
          <Stop size={12} weight="fill" />
          Stop
        </button>
      </div>
    )
  }
  if (state === 'paused') {
    return (
      <div className="flex items-center justify-between gap-4 border-t border-neutral-200 bg-amber-50 px-7 py-3">
        <div className="flex items-center gap-2.5 text-sm text-ink-800">
          <Warning
            size={14}
            weight="fill"
            className="text-amber-500"
          />
          Execution stopped
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDiscard}
            className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-ink-800 transition-colors hover:bg-neutral-100"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={onResume}
            className="flex items-center gap-2 rounded-lg bg-primary-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-600"
          >
            <Play size={12} weight="fill" />
            Resume
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-2.5 border-t border-neutral-200 bg-emerald-50/60 px-7 py-3 text-sm text-ink-800">
      <CheckCircle size={14} weight="fill" className="text-emerald-500" />
      Execution complete
    </div>
  )
}

export default function PlanExecution() {
  const navigate = useNavigate()
  const [steps, setSteps] = useState(() =>
    EXECUTION_STEPS.map((s, i) => ({
      ...s,
      status: i === 0 ? 'running' : 'pending',
    }))
  )
  const [executionState, setExecutionState] = useState('running')
  const [selectedStepId, setSelectedStepId] = useState(EXECUTION_STEPS[0].id)
  const [userPickedStep, setUserPickedStep] = useState(false)
  const [activeTab, setActiveTab] = useState('output')
  const [formulaState, setFormulaState] = useState(() => {
    const initial = {}
    EXECUTION_STEPS.forEach((s) => {
      const v = {
        id: `${s.id}-v1`,
        versionNumber: 1,
        createdAt: new Date(),
        formula: s.formula,
      }
      initial[s.id] = {
        versions: [v],
        currentVersionId: v.id,
        draft: s.formula,
      }
    })
    return initial
  })

  const total = steps.length
  const runningIndex = steps.findIndex((s) => s.status === 'running')
  const allDone = steps.every((s) => s.status === 'done')

  // Advance simulation
  useEffect(() => {
    if (executionState !== 'running') return
    if (runningIndex === -1) return
    const t = setTimeout(() => {
      setSteps((prev) =>
        prev.map((s, i) => {
          if (i === runningIndex) return { ...s, status: 'done' }
          if (i === runningIndex + 1) return { ...s, status: 'running' }
          return s
        })
      )
    }, STEP_DURATION_MS)
    return () => clearTimeout(t)
  }, [runningIndex, executionState])

  // Detect completion
  useEffect(() => {
    if (allDone && executionState === 'running') {
      setExecutionState('complete')
    }
  }, [allDone, executionState])

  // Auto-follow currently-executing step until user picks one manually
  useEffect(() => {
    if (userPickedStep) return
    if (executionState !== 'running') return
    const running = steps.find((s) => s.status === 'running')
    if (running && selectedStepId !== running.id) {
      setSelectedStepId(running.id)
    }
  }, [steps, executionState, selectedStepId, userPickedStep])

  function handleSelectStep(id) {
    setUserPickedStep(true)
    setSelectedStepId(id)
  }

  function handleStop() {
    setExecutionState('paused')
    setSteps((prev) =>
      prev.map((s) => (s.status === 'running' ? { ...s, status: 'paused' } : s))
    )
  }

  function handleResume() {
    setExecutionState('running')
    setSteps((prev) =>
      prev.map((s) => (s.status === 'paused' ? { ...s, status: 'running' } : s))
    )
  }

  function handleDiscard() {
    navigate('/projects/stock-availability/analysis')
  }

  function handleFormulaChange(stepId, value) {
    setFormulaState((prev) => ({
      ...prev,
      [stepId]: { ...prev[stepId], draft: value },
    }))
  }

  function handleFormulaApply(stepId) {
    setFormulaState((prev) => {
      const cur = prev[stepId]
      const last = cur.versions[cur.versions.length - 1]
      if (cur.draft.trim() === last.formula.trim()) return prev
      const newVer = {
        id: `${stepId}-v${last.versionNumber + 1}`,
        versionNumber: last.versionNumber + 1,
        createdAt: new Date(),
        formula: cur.draft,
      }
      return {
        ...prev,
        [stepId]: {
          ...cur,
          versions: [...cur.versions, newVer],
          currentVersionId: newVer.id,
        },
      }
    })
  }

  function handleFormulaSelectVersion(stepId, versionId) {
    setFormulaState((prev) => {
      const cur = prev[stepId]
      const last = cur.versions[cur.versions.length - 1]
      const next = cur.versions.find((v) => v.id === versionId) || last
      const goingToLatest = next.id === last.id
      return {
        ...prev,
        [stepId]: {
          ...cur,
          currentVersionId: next.id,
          draft: goingToLatest ? cur.draft : next.formula,
        },
      }
    })
  }

  function handleFormulaBackToLatest(stepId) {
    setFormulaState((prev) => {
      const cur = prev[stepId]
      const last = cur.versions[cur.versions.length - 1]
      return {
        ...prev,
        [stepId]: { ...cur, currentVersionId: last.id },
      }
    })
  }

  const selectedStep =
    steps.find((s) => s.id === selectedStepId) || steps[0]
  const selectedIndex = steps.findIndex((s) => s.id === selectedStep.id)

  return (
    <div className="flex h-full w-full">
      <aside className="flex w-[420px] shrink-0 flex-col border-r border-neutral-200 bg-white">
        <div className="flex items-center gap-2 px-4 pt-5">
          <Link
            to="/projects/stock-availability/analysis"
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

        <div className="flex flex-col gap-3 px-4 py-4">
          <PlanSummaryCard />
          <ExecutionCard
            steps={steps}
            selectedId={selectedStepId}
            onSelect={handleSelectStep}
          />
        </div>

        <div className="flex-1" />

        <div className="border-t border-neutral-200 p-4">
          <Composer />
        </div>
      </aside>

      <section className="relative flex flex-1 flex-col overflow-hidden bg-white">
        <header className="border-b border-neutral-200 px-7 pt-6">
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-muted">
            <TableIcon size={12} className="text-muted" />
            <span>Execute</span>
            <CaretRight size={10} weight="bold" className="text-neutral-300" />
            <span className="font-semibold text-ink-800 normal-case tracking-normal">
              Medicine availability
            </span>
          </div>
          <h1 className="mt-2.5 text-[18px] font-semibold leading-tight text-ink-900">
            Step {selectedIndex + 1}: {selectedStep.title}
          </h1>

          <div className="mt-5 inline-flex items-center gap-0.5 rounded-lg border border-neutral-200 bg-neutral-100/70 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('output')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                activeTab === 'output'
                  ? 'bg-white text-ink-800 shadow-sm'
                  : 'text-muted hover:text-ink-800'
              }`}
            >
              <TableIcon
                size={12}
                weight={activeTab === 'output' ? 'bold' : 'regular'}
              />
              Step Output
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('formula')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                activeTab === 'formula'
                  ? 'bg-white text-ink-800 shadow-sm'
                  : 'text-muted hover:text-ink-800'
              }`}
            >
              <FunctionIcon
                size={12}
                weight={activeTab === 'formula' ? 'bold' : 'regular'}
              />
              Formula
            </button>
          </div>
          <div className="h-4" />
        </header>

        <div className="flex-1 overflow-y-auto bg-neutral-50/30 p-7">
          {selectedStep.status === 'pending' ? (
            <PendingState />
          ) : activeTab === 'output' ? (
            <OutputCard output={selectedStep.output} />
          ) : (
            <FormulaView
              step={selectedStep}
              state={formulaState[selectedStep.id]}
              onChange={(v) => handleFormulaChange(selectedStep.id, v)}
              onApply={() => handleFormulaApply(selectedStep.id)}
              onSelectVersion={(id) =>
                handleFormulaSelectVersion(selectedStep.id, id)
              }
            />
          )}
        </div>

        {activeTab === 'formula' &&
          formulaState[selectedStep.id].currentVersionId !==
            formulaState[selectedStep.id].versions[
              formulaState[selectedStep.id].versions.length - 1
            ].id && (
            <FormulaDiffPill
              onClose={() => handleFormulaBackToLatest(selectedStep.id)}
            />
          )}

        <BottomStrip
          state={executionState}
          runningIndex={Math.max(0, runningIndex)}
          total={total}
          onStop={handleStop}
          onResume={handleResume}
          onDiscard={handleDiscard}
        />
      </section>
    </div>
  )
}
