import { ArrowRight } from 'lucide-react'
import { lazy, Suspense, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { DEFAULT_TOKEN_UNIT, SORT_OPTIONS } from '@/features/pricing/constants'
import { usePricingData } from '@/features/pricing/hooks/use-pricing-data'
import { sortModels } from '@/features/pricing/lib/filters'
import { LinkButton } from '~/components/link-button'
import { ModelTile } from '~/components/model-tile'

const PREVIEW_COUNT = 12

// Brings the chart library, which the home page does not need until then.
const ModelDetails = lazy(async () => {
  const module = await import('~/components/model-details')
  return { default: module.ModelDetails }
})

/** The first models of the model square. Mount only where it may be read. */
export function HomeModels() {
  const { t } = useTranslation()
  const [selectedName, setSelectedName] = useState<string | null>(null)
  const pricing = usePricingData()
  const models = useMemo(
    () =>
      sortModels(
        pricing.models,
        SORT_OPTIONS.RECOMMENDED,
        pricing.modelOrder
      ).slice(0, PREVIEW_COUNT),
    [pricing.models, pricing.modelOrder]
  )
  const selectedModel = models.find(
    (model) => model.model_name === selectedName
  )

  let content = (
    <div className='portal-models grid gap-4'>
      {models.map((model) => (
        <ModelTile
          key={model.model_name}
          model={model}
          priceOptions={{
            tokenUnit: DEFAULT_TOKEN_UNIT,
            priceRate: pricing.priceRate,
            usdExchangeRate: pricing.usdExchangeRate,
          }}
          onOpen={setSelectedName}
        />
      ))}
    </div>
  )
  if (pricing.isLoading) {
    content = <LoadingState />
  } else if (pricing.error) {
    content = (
      <ErrorState
        title={t('Models could not be loaded')}
        onRetry={() => void pricing.refetch()}
      />
    )
  } else if (models.length === 0) {
    return null
  }

  return (
    <section aria-labelledby='home-models' className='py-12'>
      <div className='mb-6 flex flex-wrap items-center justify-between gap-3'>
        <h2 id='home-models' className='text-2xl font-semibold'>
          {t('Model Square')}
        </h2>
        <LinkButton to='/pricing' variant='outline' className='h-10 px-5'>
          {t('View all models')}
          <ArrowRight />
        </LinkButton>
      </div>
      {content}
      {selectedModel && (
        <Suspense fallback={null}>
          <ModelDetails
            model={selectedModel}
            pricing={pricing}
            tokenUnit={DEFAULT_TOKEN_UNIT}
            onClose={() => setSelectedName(null)}
          />
        </Suspense>
      )}
    </section>
  )
}
