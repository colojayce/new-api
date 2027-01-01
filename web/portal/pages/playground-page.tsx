import { useMemo } from 'react'

import { Main } from '@/components/layout'
import { Playground } from '@/features/playground'
import { usePricingData } from '@/features/pricing/hooks/use-pricing-data'

/** Offers only groups with models, so nobody starts in an empty one. */
export function PlaygroundPage() {
  const { models, isLoading } = usePricingData()
  const groups = useMemo(() => {
    const names = new Set(models.flatMap((model) => model.enable_groups ?? []))
    // Unknown, or every group: nothing to leave out.
    return names.size === 0 || names.has('all') ? undefined : names
  }, [models])

  return (
    <Main className='portal-playground p-0'>
      {!isLoading && <Playground groupsWithModels={groups} />}
    </Main>
  )
}
