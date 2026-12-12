import { useEffect, useRef, useState } from 'react'

type Props = {
  top: number
  onRefresh: () => void
}

export default function PullRefresh({ top, onRefresh }: Props) {
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const onRefreshRef = useRef(onRefresh)

  useEffect(() => {
    onRefreshRef.current = onRefresh
  }, [onRefresh])

  useEffect(() => {
    let startY = 0
    let pointerId = -1
    let active = false
    let dy = 0

    const stop = () => {
      active = false
      pointerId = -1
      document.documentElement.classList.remove('is-pulling')
      window.getSelection()?.removeAllRanges()
      if (dy > 64) {
        dy = 88
        setPull(88)
        setRefreshing(true)
        Promise.resolve(onRefreshRef.current()).finally(() => {
          dy = 0
          setRefreshing(false)
          setPull(0)
        })
        return
      }
      dy = 0
      setPull(0)
    }

    const onDown = (e: PointerEvent) => {
      if (refreshing) return
      if (window.scrollY > 0) return
      const target = e.target
      if (target instanceof Element && target.closest('button, a, input, select, textarea, label')) return
      startY = e.clientY
      pointerId = e.pointerId
      active = true
      document.documentElement.classList.add('is-pulling')
      window.getSelection()?.removeAllRanges()
      if (e.cancelable) e.preventDefault()
    }

    const onMove = (e: PointerEvent) => {
      if (!active || e.pointerId !== pointerId) return
      if (window.scrollY > 0) {
        active = false
        dy = 0
        setPull(0)
        return
      }
      const delta = e.clientY - startY
      if (delta <= 8) {
        dy = 0
        setPull(0)
        return
      }
      if (e.cancelable) e.preventDefault()
      dy = Math.min((delta - 8) * 0.55, 140)
      setPull(dy)
    }

    const onUp = (e: PointerEvent) => {
      if (!active || e.pointerId !== pointerId) return
      stop()
    }

    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [refreshing])

  if (pull <= 0 && !refreshing) return null

  return (
    <div className="pull-zone" style={{ top, height: pull }}>
      <img className="pull-mark" src="/refresh_color.png" alt="" />
    </div>
  )
}
