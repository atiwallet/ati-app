export default function CrashFallback() {
  return (
    <div className="gate-screen">
      <div className="gate-card">
        <h1 className="gate-title">页面出现问题</h1>
        <button className="lock-btn" type="button" onClick={() => location.reload()}>重新加载</button>
      </div>
    </div>
  )
}

export function CrashProbe() {
  if (new URLSearchParams(location.search).get('test_crash') === '1') {
    throw new Error('test_crash')
  }
  return null
}
