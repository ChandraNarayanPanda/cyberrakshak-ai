import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Home from './pages/Home'

// Every page except Home loads when it is first opened.
const Analyze = lazy(() => import('./pages/Analyze'))
const Emergency = lazy(() => import('./pages/Emergency'))
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const MyReports = lazy(() => import('./pages/MyReports'))
const JobGuard = lazy(() => import('./pages/JobGuard'))
const QrChecker = lazy(() => import('./pages/QrChecker'))
const ScreenshotChecker = lazy(() => import('./pages/ScreenshotChecker'))
const Awareness = lazy(() => import('./pages/Awareness'))
const Quiz = lazy(() => import('./pages/Quiz'))
const GuidePage = lazy(() => import('./pages/GuidePage'))
const ScamWatch = lazy(() => import('./pages/ScamWatch'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))
const Security = lazy(() => import('./pages/Security'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const PrivacyCenter = lazy(() => import('./pages/PrivacyCenter'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const Terms = lazy(() => import('./pages/Terms'))
const NotFound = lazy(() => import('./pages/NotFound'))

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
        <Route path="/community" element={<ScamWatch />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/security" element={<Security />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/privacy-center" element={<PrivacyCenter />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/community/report" element={<Navigate to="/community" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
