import { useLocation } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { useLayoutEffect, useRef, useState } from 'react'

const SNAP = { type: 'spring', stiffness: 503.6, damping: 39.49 } as const

type Position = { y: number; height: number }

// Where the highlight is on screen right now. Kept outside React because some
// pages mount their own layout; the new highlight carries on from here, even
// when the old one was still moving.
let livePosition: Position | null = null

/** The highlight behind the current menu item. It slides between items. */
export function NavIndicator() {
  const pathname = useLocation({ select: (location) => location.pathname })
  const anchor = useRef<HTMLSpanElement>(null)
  const [start] = useState(livePosition)
  const [position, setPosition] = useState<Position | null>(livePosition)

  useLayoutEffect(() => {
    const menu = anchor.current?.parentElement
    const active = menu?.querySelector<HTMLElement>(
      '[data-slot="sidebar-menu-button"][data-active]'
    )
    const next =
      menu && active
        ? {
            y:
              active.getBoundingClientRect().top -
              menu.getBoundingClientRect().top +
              menu.scrollTop,
            height: active.offsetHeight,
          }
        : null
    if (!next || !livePosition) livePosition = next
    setPosition(next)
  }, [pathname])

  return (
    <>
      <span ref={anchor} hidden />
      {position && (
        <motion.span
          aria-hidden='true'
          className='portal-nav-indicator'
          initial={start ?? false}
          animate={position}
          transition={SNAP}
          onUpdate={(latest) => {
            livePosition = {
              y: Number(latest.y),
              height: Number(latest.height),
            }
          }}
        />
      )}
    </>
  )
}
