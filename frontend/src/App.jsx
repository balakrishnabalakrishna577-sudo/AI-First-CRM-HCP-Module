import React, { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'

import MainLayout from './components/layout/MainLayout'
import AuthLayout from './components/layout/AuthLayout'

import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import HCPList from './pages/HCPList'
import HCPForm from './pages/HCPForm'
import InteractionForm from './pages/InteractionForm'
import InteractionList from './pages/InteractionList'
import AIChat from './pages/AIChat'
import Profile from './pages/Profile'
import NotFound from './pages/NotFound'

import { checkAuth } from './redux/slices/authSlice'

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useSelector((state) => state.auth)

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}

const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useSelector((state) => state.auth)

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

function App() {
  const dispatch = useDispatch()

  useEffect(() => {
    dispatch(checkAuth())
  }, [dispatch])

  return (
    <Routes>
      {}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <AuthLayout>
              <Login />
            </AuthLayout>
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <AuthLayout>
              <Register />
            </AuthLayout>
          </PublicRoute>
        }
      />

      {}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="hcp" element={<HCPList />} />
        <Route path="hcp/new" element={<HCPForm />} />
        <Route path="hcp/edit/:id" element={<HCPForm />} />
        <Route path="interactions" element={<InteractionList />} />
        <Route path="interactions/new" element={<InteractionForm />} />
        <Route path="interactions/edit/:id" element={<InteractionForm />} />
        <Route path="ai-chat" element={<AIChat />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
