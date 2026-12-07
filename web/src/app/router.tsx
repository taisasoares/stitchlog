import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { ProtectedRoute } from '../components/auth/ProtectedRoute'
import { LoginPage } from '../pages/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { RouteErrorPage } from '../pages/RouteErrorPage'
import { RecipesPage } from '../pages/RecipesPage'
import { RecipeDetailsPage } from '../pages/RecipeDetailsPage'
import { RecipeEditorPage } from '../pages/RecipeEditorPage'
import { RegisterPage } from '../pages/RegisterPage'
import { ExecutionDetailsPage } from '../pages/ExecutionDetailsPage'
import { ExecutionsPage } from '../pages/ExecutionsPage'
import { SettingsPage } from '../pages/SettingsPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        errorElement: <RouteErrorPage />,
        children: [
          { index: true, element: <Navigate replace to="/recipes" /> },
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          {
            element: <ProtectedRoute />,
            children: [
              { path: 'recipes', element: <RecipesPage /> },
              { path: 'recipes/:id', element: <RecipeDetailsPage /> },
              { path: 'settings', element: <SettingsPage /> },
              { path: 'account', element: <Navigate replace to="/settings" /> },
              { path: 'recipes/new', element: <RecipeEditorPage key="create" mode="create" /> },
              { path: 'recipes/:id/edit', element: <RecipeEditorPage key="edit" mode="edit" /> },
              { path: 'executions', element: <ExecutionsPage /> },
              { path: 'executions/:id', element: <ExecutionDetailsPage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
