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
import ScreenshotChecker from './pages/ScreenshotChecker'
import Awareness from './pages/Awareness'
import GuidePage from './pages/GuidePage'
import Quiz from './pages/Quiz'
import Community from './pages/Community'
import CommunityReport from './pages/CommunityReport'
import Admin from './pages/Admin'
import VerifyEmail from './pages/VerifyEmail'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Security from './pages/Security'
import Dashboard from './pages/Dashboard'
import PrivacyCenter from './pages/PrivacyCenter'
import NotFound from './pages/NotFound'
import PrivacyPolicy from './pages/PrivacyPolicy'
import Terms from './pages/Terms'
import ServiceUnavailable from './pages/ServiceUnavailable'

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
        <Route path="/screenshot" element={<ScreenshotChecker />} />
        <Route path="/awareness" element={<Awareness />} />
        <Route path="/awareness/quiz" element={<Quiz />} />
        <Route path="/awareness/:slug" element={<GuidePage />} />
        <Route path="/community" element={<Community />} />
        <Route path="/community/report" element={<CommunityReport />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/security" element={<Security />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/privacy-center" element={<PrivacyCenter />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/unavailable" element={<ServiceUnavailable />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
