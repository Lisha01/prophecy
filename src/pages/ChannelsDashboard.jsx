import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CaretRight, MagnifyingGlass, Funnel } from '@phosphor-icons/react'

const tabs = [
  'Accounts',
  'Opportunities',
  'Users',
  'Contacts',
  'Cases',
  'Default',
]

const rowsByTab = {
  Accounts: [
    { region: 'Northeast Hospitals', sku: 'AMOX-500', stock: 1240, demand: 1820, status: 'Low' },
    { region: 'Midwest Pharmacies', sku: 'PARA-650', stock: 4310, demand: 3905, status: 'Healthy' },
    { region: 'West Coast Network', sku: 'INSU-100', stock: 612, demand: 980, status: 'Low' },
    { region: 'South Distribution', sku: 'AZIT-250', stock: 2180, demand: 2110, status: 'Healthy' },
    { region: 'Mountain Region', sku: 'METF-1000', stock: 0, demand: 740, status: 'Stockout' },
    { region: 'Pacific Outlets', sku: 'ATOR-20', stock: 3420, demand: 3010, status: 'Healthy' },
  ],
  Opportunities: [
    { region: 'Q4 Flu Season Buy', sku: 'OSEL-75', stock: 880, demand: 5200, status: 'Low' },
    { region: 'Diabetes Expansion', sku: 'METF-1000', stock: 1500, demand: 4800, status: 'Low' },
    { region: 'Cardiac Refresh', sku: 'ATOR-40', stock: 2100, demand: 2050, status: 'Healthy' },
  ],
  Users: [
    { region: 'Field Reps · East', sku: '24 active', stock: 18, demand: 24, status: 'Healthy' },
    { region: 'Field Reps · West', sku: '19 active', stock: 12, demand: 19, status: 'Low' },
  ],
  Contacts: [
    { region: 'Hospital Procurement', sku: 'Tier 1', stock: 86, demand: 120, status: 'Low' },
    { region: 'Clinic Networks', sku: 'Tier 2', stock: 312, demand: 290, status: 'Healthy' },
  ],
  Cases: [
    { region: 'Backorder · AMOX-500', sku: 'P-2841', stock: 0, demand: 1, status: 'Stockout' },
    { region: 'Cold-chain breach', sku: 'P-2902', stock: 1, demand: 1, status: 'Healthy' },
  ],
  Default: [
    { region: 'All channels', sku: 'Aggregate', stock: 12450, demand: 16805, status: 'Low' },
  ],
}

const statusStyles = {
  Healthy: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  Low: 'bg-amber-50 text-amber-700 border-amber-100',
  Stockout: 'bg-rose-50 text-rose-700 border-rose-100',
}

export default function ChannelsDashboard() {
  const [active, setActive] = useState('Accounts')
  const rows = rowsByTab[active]

  return (
    <div className="h-full w-full overflow-y-auto px-2.5 py-12">
      <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      <nav className="flex items-center gap-1 text-xs text-muted">
        <Link to="/projects" className="hover:text-ink-800">
          Projects
        </Link>
        <CaretRight size={12} />
        <Link to="/projects/stock-availability" className="hover:text-ink-800">
          Stock Availability
        </Link>
        <CaretRight size={12} />
        <span className="text-ink-800">Availability Across Channels</span>
      </nav>

      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-medium text-black">
          Availability Across Channels
        </h1>
        <p className="text-sm text-muted">
          Live cross-channel signal for stock vs. demand, broken down by
          relationship.
        </p>
      </header>

      <div className="flex items-center justify-between border-b border-line-100">
        <div className="flex items-center gap-1">
          {tabs.map((tab) => {
            const isActive = tab === active
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActive(tab)}
                className={`-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-primary-500 text-primary-500'
                    : 'border-transparent text-muted hover:text-ink-800'
                }`}
              >
                {tab}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-2 pb-2">
          <div className="flex h-9 w-64 items-center gap-2 rounded-lg border border-line-200 bg-white px-3">
            <MagnifyingGlass size={14} className="text-muted" weight="bold" />
            <input
              type="text"
              placeholder="Search rows..."
              className="flex-1 bg-transparent text-xs text-ink-800 placeholder:text-muted-soft focus:outline-none"
            />
          </div>
          <button
            type="button"
            className="flex h-9 items-center gap-2 rounded-lg border border-line-200 bg-white px-3 text-xs font-medium text-ink-800 hover:bg-line-100/40"
          >
            <Funnel size={14} weight="bold" />
            Filter
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-line-100 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="bg-line-100/30 text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Channel / Account</th>
              <th className="px-4 py-3 font-medium">SKU / Reference</th>
              <th className="px-4 py-3 font-medium">Stock on hand</th>
              <th className="px-4 py-3 font-medium">Demand</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={`${r.region}-${i}`}
                className="border-t border-line-100 text-ink-800"
              >
                <td className="px-4 py-3">{r.region}</td>
                <td className="px-4 py-3 text-muted">{r.sku}</td>
                <td className="px-4 py-3 tabular-nums">
                  {r.stock.toLocaleString()}
                </td>
                <td className="px-4 py-3 tabular-nums">
                  {r.demand.toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${statusStyles[r.status]}`}
                  >
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  )
}
