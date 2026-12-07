import { RouterProvider } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import { router } from './app/router'
import { AuthProvider } from './auth/AuthProvider'
import { useTheme } from './hooks/useTheme'

function App() {
  const theme = useTheme()

  return (
    <AuthProvider>
      <RouterProvider router={router} />
      <ToastContainer
        aria-label="Notificações"
        autoClose={3500}
        closeOnClick
        limit={3}
        newestOnTop
        pauseOnFocusLoss
        pauseOnHover
        position="top-right"
        theme={theme}
      />
    </AuthProvider>
  )
}

export default App
