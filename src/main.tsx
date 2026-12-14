import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/globals.css'
import { App } from '@/app/App'
import { initAppearance } from '@/features/settings'

initAppearance()

const root = document.getElementById('root')
if (!root) throw new Error('#root 요소를 찾을 수 없습니다.')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
