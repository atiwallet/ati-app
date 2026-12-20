import { useState } from 'react'
import { createVault } from '../lib/vault'
import { save } from '../lib/store'

export default function Test({ onCreated }: { onCreated?: () => void }) {
  const [out, setOut] = useState('')
  return (
    <div style={{ padding: 24 }}>
      <button onClick={async () => {
        try {
          const { vault } = await createVault('pw123456', 0)
          save('main', vault)
          setOut('main ' + vault.addr)
          onCreated?.()
        } catch (e: any) { setOut('fail ' + e.message) }
      }}>Create main vault</button>
      <button onClick={async () => {
        try {
          const { vault } = await createVault('pw123456', 1)
          save('safe', vault)
          setOut('safe ' + vault.addr)
        } catch (e: any) { setOut('fail ' + e.message) }
      }}>Create safe vault</button>
      <pre style={{ wordBreak: 'break-all' }}>{out}</pre>
    </div>
  )
}
