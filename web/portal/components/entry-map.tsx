import { Link } from '@tanstack/react-router'
import { KeyRound, type LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'

import { usePlayOnce } from '~/motion/use-play-once'

const ROW_HEIGHT = 84
const WIRE_WIDTH = 132
const BEND = WIRE_WIDTH * 0.55

export type MapEntry = {
  to: string
  icon: LucideIcon
  color: string
  title: string
  hint: string
}

/** One key fanning out to everything it opens. */
export function EntryMap(props: { label: string; entries: MapEntry[] }) {
  const firstVisit = usePlayOnce('entry-map')
  const height = props.entries.length * ROW_HEIGHT
  const center = height / 2

  return (
    <nav
      aria-label={props.label}
      data-draw={firstVisit}
      className='portal-map flex items-center'
    >
      <span className='flex size-16 shrink-0 items-center justify-center rounded-xl bg-[#6550d8] text-white max-sm:hidden'>
        <KeyRound aria-hidden='true' className='size-7' />
      </span>
      <svg
        aria-hidden='true'
        width={WIRE_WIDTH}
        height={height}
        className='shrink-0 max-sm:hidden'
        viewBox={`0 0 ${WIRE_WIDTH} ${height}`}
      >
        {props.entries.map((entry, index) => {
          const y = index * ROW_HEIGHT + ROW_HEIGHT / 2
          return (
            <path
              key={entry.to}
              className='portal-wire'
              pathLength={100}
              d={`M0 ${center} C${BEND} ${center} ${WIRE_WIDTH - BEND} ${y} ${WIRE_WIDTH} ${y}`}
              style={
                { '--order': index, '--brand': entry.color } as CSSProperties
              }
            />
          )
        })}
      </svg>
      <ul className='min-w-0 flex-1'>
        {props.entries.map((entry, index) => (
          <li
            key={entry.to}
            className='portal-branch flex items-center'
            style={
              {
                height: ROW_HEIGHT,
                '--order': index,
                '--brand': entry.color,
              } as CSSProperties
            }
          >
            <Link to={entry.to} className='portal-node gap-4 px-4'>
              <span className='portal-icon flex size-10 shrink-0 items-center justify-center rounded-lg'>
                <entry.icon aria-hidden='true' className='size-5' />
              </span>
              <span className='min-w-0'>
                <span className='block truncate font-semibold'>
                  {entry.title}
                </span>
                <span className='text-muted-foreground mt-0.5 block truncate text-sm'>
                  {entry.hint}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
