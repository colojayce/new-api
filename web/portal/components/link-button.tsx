import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type LinkButtonProps = {
  to: string
  variant?: 'default' | 'outline' | 'ghost'
  className?: string
  children: ReactNode
}

/**
 * A link that looks like a button. `Button` rendered as a link announces
 * itself as a button, which hides that it navigates.
 */
export function LinkButton(props: LinkButtonProps) {
  return (
    <Link
      to={props.to}
      data-slot='button'
      className={cn(
        buttonVariants({ variant: props.variant }),
        props.className
      )}
    >
      {props.children}
    </Link>
  )
}
