import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Card } from '@/components/ui/card'
import {
  ModelPriceCell,
  type ModelPriceCellOptions,
} from '@/features/pricing/components/model-price-cell'
import type { PricingModel } from '@/features/pricing/types'
import { getLobeIcon } from '@/lib/lobe-icon'
import { brandColor } from '~/lib/brand-color'

type ModelTileProps = {
  model: PricingModel
  priceOptions?: ModelPriceCellOptions
  onOpen: (modelName: string) => void
  /** Below the price, such as the availability. */
  children?: ReactNode
}

/**
 * Name, price and availability only. `ModelCard` also lists billing mode,
 * endpoints and speed, which crowd out the price; those stay in the details.
 */
export function ModelTile(props: ModelTileProps) {
  const { t } = useTranslation()
  const { model } = props
  const iconKey = model.icon || model.vendor_icon

  return (
    <Card
      className='portal-tile relative justify-between gap-5 p-5'
      style={{ '--brand': brandColor(model) } as CSSProperties}
    >
      <div className='flex items-center gap-3'>
        <span
          aria-hidden='true'
          className='portal-icon flex size-11 shrink-0 items-center justify-center rounded-lg font-semibold'
        >
          {iconKey
            ? getLobeIcon(iconKey, 26)
            : model.model_name.charAt(0).toUpperCase()}
        </span>
        <div className='min-w-0 flex-1'>
          <h3 className='text-[0.9375rem] leading-snug font-semibold [overflow-wrap:anywhere]'>
            {/* The button covers the tile, so all of it opens the details. */}
            <button
              type='button'
              className='focus-visible:after:ring-ring text-left outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-2'
              onClick={() => props.onOpen(model.model_name)}
            >
              {model.model_name}
            </button>
          </h3>
          {model.description && (
            <p
              className='text-muted-foreground mt-0.5 truncate text-sm'
              title={model.description}
            >
              {model.description}
            </p>
          )}
        </div>
        <CopyButton
          value={model.model_name}
          aria-label={t('Copy model name')}
          className='relative z-10'
        />
      </div>
      <div className='portal-tile-price'>
        <ModelPriceCell
          model={model}
          options={props.priceOptions}
          showExpression={false}
        />
      </div>
      {props.children}
    </Card>
  )
}
