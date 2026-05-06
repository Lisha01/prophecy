import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function CreateProject() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')

  const canSubmit = name.trim().length > 0

  function handleSubmit(e) {
    e.preventDefault()
    if (!canSubmit) return
    navigate('/projects/stock-availability')
  }

  return (
    <div className="h-full w-full overflow-y-auto px-2.5 py-12">
      <div className="mx-auto flex w-full max-w-[680px] flex-col gap-8 pt-4">
      <h1 className="text-2xl font-semibold text-black">
        Create a personal project
      </h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <label
            htmlFor="project-name"
            className="text-xs font-medium text-ink-800"
          >
            What are you working on?
          </label>
          <input
            id="project-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name your Project"
            className="h-11 rounded-lg border border-line-200 bg-white px-4 text-sm text-ink-800 placeholder:text-muted-soft focus:border-primary-300 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label
            htmlFor="project-goal"
            className="text-xs font-medium text-ink-800"
          >
            What are you trying to achieve?
          </label>
          <textarea
            id="project-goal"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Describe your project, goals, subjects, etc.."
            rows={4}
            className="rounded-lg border border-line-200 bg-white px-4 py-3 text-sm text-ink-800 placeholder:text-muted-soft focus:border-primary-300 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="text-sm font-medium text-ink-800 hover:text-black"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="rounded-lg bg-primary-500 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-primary-100 disabled:text-primary-300"
          >
            Create Project
          </button>
        </div>
      </form>
      </div>
    </div>
  )
}
