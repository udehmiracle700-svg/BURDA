import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import FleetPage from './FleetPage'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FleetPage />
  </StrictMode>,
)
