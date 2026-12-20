import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Header } from './components/Header'
import { ExamPage } from './pages/ExamPage'
import { JourneyPage } from './pages/JourneyPage'
import { LabIndex, LabSim } from './pages/LabPage'
import { Landing } from './pages/Landing'
import { MapPage } from './pages/MapPage'

export default function App() {
  return (
    <HashRouter>
      <div className="flex h-dvh flex-col bg-slate-950 text-slate-100">
        <Header />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/layers" element={<MapPage />} />
            <Route path="/layers/:nodeId" element={<MapPage />} />
            <Route path="/journey" element={<JourneyPage />} />
            <Route path="/journey/:nodeId" element={<JourneyPage />} />
            <Route path="/lab" element={<LabIndex />} />
            <Route path="/lab/:simId" element={<LabSim />} />
            <Route path="/exam" element={<ExamPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </HashRouter>
  )
}
