import { useState } from 'react'
import { StoreProvider } from './Store.jsx'
import { Toast } from './ui.jsx'
import Shop from './Shop.jsx'
import Admin from './Admin.jsx'

export default function App() {
  const [admin, setAdmin] = useState(false)
  return (
    <StoreProvider>
      {admin ? <Admin onExit={() => setAdmin(false)} /> : <Shop onAdmin={() => setAdmin(true)} />}
      <Toast />
    </StoreProvider>
  )
}
