import { Navigate, Route, Routes } from 'react-router-dom'
import { PatientChecklistPage } from './pages/PatientChecklistPage'
import { StaffDashboard } from './pages/StaffDashboard'

function App() {
  return (
    <Routes>
      <Route path="/" element={<StaffDashboard />} />
      <Route path="/patient/:id" element={<PatientChecklistPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
