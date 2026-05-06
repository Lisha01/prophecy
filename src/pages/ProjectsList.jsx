import { Link, useNavigate } from 'react-router-dom'
import { MagnifyingGlass, Plus } from '@phosphor-icons/react'

const projects = [
  {
    slug: 'stock-availability',
    name: 'Expiry & Waste Tracker',
    description:
      'Monitors medicine expiry timelines and flags at-risk inventory. Helps reduce wastage by identifying slow-moving or soon-to-expire stock.',
  },
  {
    slug: 'stock-availability',
    name: 'Demand vs Supply Lens',
    description:
      'Compares prescription demand and actual stock availability across regions. Surfaces mismatches to optimize distribution and restocking decisions.',
  },
  {
    slug: 'stock-availability',
    name: 'Channel Performance Monitor',
    description:
      'Analyzes how different distribution channels (warehouse, distributor, retailer) are performing in terms of stock movement and fulfillment efficiency.',
  },
  {
    slug: 'stock-availability',
    name: 'Prescription Insights Engine',
    description:
      'Aggregates dispensing and prescription data to identify trends in medicine usage, high-demand drugs, and seasonal spikes.',
  },
  {
    slug: 'stock-availability',
    name: 'Supply Chain Health Dashboard',
    description:
      'Tracks end-to-end flow from procurement to last-mile delivery. Highlights delays, bottlenecks, and inefficiencies in the pharma supply chain.',
  },
]

function TableRow({ name, description, slug }) {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => navigate(`/projects/${slug}`)}
      className="flex w-full items-center rounded-lg border border-line-100 px-3 py-2 text-left transition-colors hover:border-line-200 hover:bg-line-100/30"
    >
      <div className="flex w-[200px] shrink-0 items-center self-stretch">
        <span className="text-xs leading-[19px] text-ink-800">{name}</span>
      </div>
      <div className="flex flex-1 items-center">
        <p className="line-clamp-2 text-xs leading-[19px] text-muted">
          {description}
        </p>
      </div>
    </button>
  )
}

export default function ProjectsList() {
  return (
    <div className="h-full w-full overflow-y-auto px-2.5 py-12">
      <div className="mx-auto flex w-full max-w-[926px] flex-col gap-4">
      <div className="flex flex-col gap-6">
        <div className="flex w-full items-center justify-between">
          <h1 className="text-2xl font-medium text-black">Projects</h1>
          <Link
            to="/projects/new"
            className="inline-flex items-center gap-3 rounded-lg bg-primary-500 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-600"
          >
            <Plus size={16} weight="bold" />
            New Project
          </Link>
        </div>
        <div className="flex h-[42px] w-full items-center gap-3 rounded-lg border border-line-200 bg-white px-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg">
            <MagnifyingGlass size={14} className="text-muted" weight="bold" />
          </div>
          <input
            type="text"
            placeholder="Search projects.."
            className="flex-1 bg-transparent text-sm text-ink-800 placeholder:text-muted-soft focus:outline-none"
          />
        </div>
      </div>

      <div className="flex w-full flex-1 flex-col rounded-b-xl bg-white px-4 pt-2">
        <div className="flex w-full items-start justify-between rounded-lg bg-white px-3 py-2">
          <div className="flex w-[200px] items-center">
            <span className="text-xs font-medium text-muted">Project</span>
          </div>
          <div className="flex flex-1 items-center">
            <span className="text-xs font-medium text-muted">Description</span>
          </div>
        </div>
        <div className="flex w-full flex-col gap-2 pt-1">
          {projects.map((project, i) => (
            <TableRow key={`${project.name}-${i}`} {...project} />
          ))}
        </div>
      </div>
      </div>
    </div>
  )
}
