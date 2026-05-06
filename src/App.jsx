import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './Layout'
import ProjectsList from './pages/ProjectsList'
import CreateProject from './pages/CreateProject'
import ProjectWorkspace from './pages/ProjectWorkspace'
import AnalysisInProgress from './pages/AnalysisInProgress'
import ChannelsDashboard from './pages/ChannelsDashboard'
import PlanExecution from './pages/PlanExecution'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/projects" replace />} />
          <Route path="/projects" element={<ProjectsList />} />
          <Route path="/projects/new" element={<CreateProject />} />
          <Route
            path="/projects/stock-availability"
            element={<ProjectWorkspace />}
          />
          <Route
            path="/projects/stock-availability/analysis"
            element={<AnalysisInProgress />}
          />
          <Route
            path="/projects/stock-availability/channels"
            element={<ChannelsDashboard />}
          />
          <Route
            path="/projects/stock-availability/execution"
            element={<PlanExecution />}
          />
          <Route path="*" element={<Navigate to="/projects" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
