import { useEffect, useRef } from 'react'

/**
 * Locks background page scrolling and closes an overlay when Escape is pressed.
 * Uses a body dataset counter so stacked overlays restore scroll cleanly.
 */
export function useOverlayEffects(open, onClose) {
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return undefined

    const body = document.body
    const currentCount = Number(body.dataset.overlayLockCount || '0')
    if (currentCount === 0) {
      body.dataset.prevOverflow = body.style.overflow || ''
      body.style.overflow = 'hidden'
    }
    body.dataset.overlayLockCount = String(currentCount + 1)

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCloseRef.current?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      const remaining = Math.max(0, Number(body.dataset.overlayLockCount || '1') - 1)
      if (remaining === 0) {
        body.style.overflow = body.dataset.prevOverflow || ''
        delete body.dataset.prevOverflow
        delete body.dataset.overlayLockCount
      } else {
        body.dataset.overlayLockCount = String(remaining)
      }
    }
  }, [open])
}
