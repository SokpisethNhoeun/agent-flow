// Keeps the toolbar on one row: each step up hides a little more (into the More menu) until the row
// fits its real width. Measured, not guessed from the window, so it works in any panel or font size.
import { useLayoutEffect, useRef, useState } from 'react'

/** 0 everything · 1 short labels · 2 icon buttons in More · 3 views in More · 4 projects in More, search as a button · 5 Active/All in More */
export const MAX_FIT = 5

/** `content` changes whenever the row's natural width may have changed (names, counts…). */
export function useToolbarFit(content: string) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [fit, setFit] = useState({ key: '', level: 0 })
  const key = `${width}|${content}`

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(() => setWidth(element.clientWidth))
    observer.observe(element)
    setWidth(element.clientWidth)
    return () => observer.disconnect()
  }, [])

  // Before paint: start from the full row for a new width or content, then step up while it overflows.
  useLayoutEffect(() => {
    const element = ref.current
    if (!element || !width) return
    if (fit.key !== key) setFit({ key, level: 0 })
    else if (fit.level < MAX_FIT && element.scrollWidth > element.clientWidth) setFit({ key, level: fit.level + 1 })
  }, [key, fit, width])

  return { ref, level: fit.level }
}
