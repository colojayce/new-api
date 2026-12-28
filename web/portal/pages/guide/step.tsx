import type { ReactNode } from 'react'

export function Step(props: {
  number: number
  title: string
  children: ReactNode
}) {
  return (
    <li className='flex gap-3'>
      <span
        aria-hidden='true'
        className='bg-ring/15 text-ring flex size-7 shrink-0 items-center justify-center rounded-full font-semibold tabular-nums'
      >
        {props.number}
      </span>
      <div className='min-w-0 flex-1 space-y-2.5'>
        <h3 className='text-foreground pt-0.5 font-semibold'>{props.title}</h3>
        {props.children}
      </div>
    </li>
  )
}
