export default function Home({ address }: { address: string }) {
  return (
    <div style={{ padding: 24 }}>
      <pre style={{ wordBreak: 'break-all' }}>{address}</pre>
    </div>
  )
}
