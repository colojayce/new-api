import { Skeleton } from '@/components/ui/skeleton'
import { useSystemConfig } from '@/hooks/use-system-config'
import { cn } from '@/lib/utils'

export function PortalBrand(props: { className?: string; large?: boolean }) {
  const { systemName, logo, loading } = useSystemConfig()

  if (loading && !systemName) return <Skeleton className='h-7 w-32' />

  return (
    <span className={cn('flex min-w-0 items-center gap-2.5', props.className)}>
      <img
        src={logo}
        alt=''
        className={cn(
          'shrink-0 rounded-lg object-contain',
          props.large ? 'size-11' : 'size-7'
        )}
      />
      <span
        className={cn(
          'truncate font-semibold tracking-wide',
          props.large ? 'text-[1.375rem]' : 'text-[0.95rem]'
        )}
      >
        {systemName}
      </span>
    </span>
  )
}
