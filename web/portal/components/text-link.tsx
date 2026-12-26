import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

export function TextLink(props: { to: string; children: ReactNode }) {
  return (
    <Link
      to={props.to}
      className='text-ring flex shrink-0 items-center gap-1 rounded text-sm underline-offset-4 hover:underline'
    >
      {props.children}
      <ChevronRight aria-hidden='true' className='size-3.5' />
    </Link>
  )
}
