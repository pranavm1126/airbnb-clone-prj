import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import HomePage from './pages/HomePage'
import ListingPage from './pages/ListingPage'
import './App.css'

const currentYear = new Date().getFullYear()

function AppLayout() {
  const { loading } = useAuth()
  if (loading) return <div className="app-loading">stayfinder<span>.</span></div>
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/listings/:id" element={<ListingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="site-footer">
        <span className="footer-brand">stayfinder</span>
        <span>Find a place to land, wherever you’re going.</span>
        <span>© {currentYear} Stayfinder</span>
      </footer>
    </>
  )
}

export default function App() {
  return <BrowserRouter><AuthProvider><AppLayout /></AuthProvider></BrowserRouter>
}
