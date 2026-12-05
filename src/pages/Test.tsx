import { useState } from 'react'
import { createVault } from '../lib/vault'

export default function Test() {
  const [out, setOut] = useState('')
  return (
    <div style={{ padding: 24 }}>
      <button onClick={async () => {
        try {
          const v = await createVault('pw123456')
          setOut('ok ' + v.addr)
        } catch (e: any) { setOut('fail ' + e.message) }
      }}>建库</button>
      <pre style={{ wordBreak: 'break-all' }}>{out}</pre>
    </div>
  )
}
