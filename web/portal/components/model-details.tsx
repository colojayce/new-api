import { ModelDetailsDrawer } from '@/features/pricing/components/model-details'
import { FILTER_ALL } from '@/features/pricing/constants'
import type { usePricingData } from '@/features/pricing/hooks/use-pricing-data'
import { getAvailableGroups } from '@/features/pricing/lib/model-helpers'
import type { PricingModel, TokenUnit } from '@/features/pricing/types'
import { GroupNotice } from '~/components/group-notice'

type ModelDetailsProps = {
  model: PricingModel
  pricing: ReturnType<typeof usePricingData>
  tokenUnit: TokenUnit
  showRechargePrice?: boolean
  /** The group chosen in the list, or `FILTER_ALL`. */
  selectedGroup?: string
  onClose: () => void
}

export function ModelDetails(props: ModelDetailsProps) {
  const { model, pricing } = props
  // The chosen group, or the only one the model is in. With several to pick
  // from and none chosen, no single description is about this model.
  let group: string | undefined
  if (props.selectedGroup && props.selectedGroup !== FILTER_ALL) {
    group = props.selectedGroup
  } else {
    const available = getAvailableGroups(model, pricing.usableGroup)
    if (available.length === 1) group = available[0]
  }

  return (
    <ModelDetailsDrawer
      open
      onOpenChange={(open) => {
        if (!open) props.onClose()
      }}
      model={model}
      groupRatio={pricing.groupRatio}
      usableGroup={pricing.usableGroup}
      endpointMap={
        pricing.endpointMap as Record<
          string,
          { path?: string; method?: string }
        >
      }
      autoGroups={pricing.autoGroups}
      priceRate={pricing.priceRate}
      usdExchangeRate={pricing.usdExchangeRate}
      tokenUnit={props.tokenUnit}
      showRechargePrice={props.showRechargePrice}
      notice={
        group && (
          <GroupNotice group={group} descriptions={pricing.usableGroup} />
        )
      }
    />
  )
}
