import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { LibraryRoot } from './library'
import Shell from './Shell'
import Overview from './pages/Overview'
import Weighings from './pages/Weighings'
import Judge from './pages/Judge'
import Ledger from './pages/Ledger'
import { applyTheme, routes } from './core/workspace'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/600.css'
import '@fontsource/ibm-plex-mono/600.css'
import './styles/base.css'
import './styles/layout.css'
import './styles/results.css'

const router = createBrowserRouter([{ element: <Shell />, children: [
  { path: routes[0], element: <Overview /> },
  { path: routes[1], element: <Weighings /> },
  { path: routes[2], element: <Judge /> },
  { path: routes[3], element: <Ledger /> },
  { path: '*', element: <Navigate to="/" replace /> },
] }])

applyTheme()
createRoot(document.getElementById('app')!).render(
  <LibraryRoot><RouterProvider router={router} future={{ v7_startTransition: true }} /></LibraryRoot>
)
