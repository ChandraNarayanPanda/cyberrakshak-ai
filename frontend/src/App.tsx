import { Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Home from './pages/Home'
import Analyze from './pages/Analyze'
import Emergency from './pages/Emergency'
import Login from './pages/Login'
import Register from './pages/Register'
import MyReports from './pages/MyReports'
import JobGuard from './pages/JobGuard'
import QrChecker from './pages/QrChecker'
import Dashboard from './pages/Dashboard'
import PrivacyCenter from './pages/PrivacyCenter'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/analyze" element={<Analyze />} />
        <Route path="/emergency" element={<Emergency />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/my-reports" element={<MyReports />} />
        <Route path="/jobguard" element={<JobGuard />} />
        <Route path="/qr" element={<QrChecker />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/privacy-center" element={<PrivacyCenter />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}



