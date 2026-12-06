import { getAccount } from '../lib/lock'

export default function Home() {
  const a = getAccount()
  return (
    <div style={{ padding: 24 }}>
      <pre style={{ wordBreak: 'break-all' }}>{a?.address ?? ''}</pre>
    </div>
  )
}
