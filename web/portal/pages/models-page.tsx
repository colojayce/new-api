import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { SectionPageLayout } from '@/components/layout'
import { Button } from '@/components/ui/button'
import {
  EmptyState,
  LoadingSkeleton,
  ModelDetailsDrawer,
  PricingSidebar,
  PricingTable,
  PricingToolbar,
  SearchBar,
} from '@/features/pricing/components'
import {
  EXCLUDED_GROUPS,
  FILTER_ALL,
  VIEW_MODES,
} from '@/features/pricing/constants'
import { useFilters } from '@/features/pricing/hooks/use-filters'
import { usePricingData } from '@/features/pricing/hooks/use-pricing-data'
import { getAvailableGroups } from '@/features/pricing/lib/model-helpers'
import type { PricingModel } from '@/features/pricing/types'
import { GroupNotice } from '~/components/group-notice'
import { ModelTile } from '~/components/model-tile'
import { TileAvailability } from '~/components/tile-availability'

const PAGE_SIZE = 30

// Same parts as the main model square, without its public site header.
export function ModelsPage() {
  const { t } = useTranslation()
  const [selectedName, setSelectedName] = useState<string | null>(null)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const pricing = usePricingData()
  const filters = useFilters(pricing.models, pricing.modelOrder)
  const selectedModel = pricing.models.find(
    (model) => model.model_name === selectedName
  )
  const groups = useMemo(
    () =>
      Object.keys(pricing.usableGroup).filter(
        (group) =>
          !EXCLUDED_GROUPS.includes(group) &&
          (group === filters.groupFilter ||
            pricing.models.some((model) =>
              model.enable_groups?.includes(group)
            ))
      ),
    [pricing.usableGroup, pricing.models, filters.groupFilter]
  )
  const shownGroups = (model: PricingModel): string[] =>
    filters.groupFilter === FILTER_ALL
      ? getAvailableGroups(model, pricing.usableGroup)
      : [filters.groupFilter]
  const detailsGroups = selectedModel ? shownGroups(selectedModel) : []
  const filterProps = {
    quotaTypeFilter: filters.quotaTypeFilter,
    endpointTypeFilter: filters.endpointTypeFilter,
    vendorFilter: filters.vendorFilter,
    groupFilter: filters.groupFilter,
    tagFilter: filters.tagFilter,
    onQuotaTypeChange: filters.setQuotaTypeFilter,
    onEndpointTypeChange: filters.setEndpointTypeFilter,
    onVendorChange: filters.setVendorFilter,
    onGroupChange: filters.setGroupFilter,
    onTagChange: filters.setTagFilter,
    vendors: pricing.vendors,
    groups,
    groupRatios: pricing.groupRatio,
    tags: filters.availableTags,
    models: pricing.models,
    hasActiveFilters: filters.hasActiveFilters,
    onClearFilters: filters.clearFilters,
    hideEmptyOptions: true,
  }
  const listProps = {
    models: filters.filteredModels,
    onModelClick: setSelectedName,
    priceRate: pricing.priceRate,
    usdExchangeRate: pricing.usdExchangeRate,
    tokenUnit: filters.tokenUnit,
    showRechargePrice: filters.showRechargePrice,
    selectedGroup: filters.groupFilter,
  }

  let list = <PricingTable {...listProps} />
  if (filters.filteredModels.length === 0) {
    list = (
      <EmptyState
        searchQuery={filters.searchInput}
        hasActiveFilters={filters.hasActiveFilters}
        onClearFilters={() => {
          filters.clearFilters()
          filters.clearSearch()
        }}
      />
    )
  } else if (filters.viewMode === VIEW_MODES.CARD) {
    list = (
      <>
        <div className='portal-models grid gap-4'>
          {filters.filteredModels.slice(0, visibleCount).map((model) => {
            const modelGroups = shownGroups(model)
            return (
              <ModelTile
                key={model.model_name}
                model={model}
                priceOptions={listProps}
                onOpen={setSelectedName}
              >
                {/* As with the description: about one group, or left out. */}
                {modelGroups.length === 1 && (
                  <TileAvailability
                    modelName={model.model_name}
                    group={modelGroups[0]}
                  />
                )}
              </ModelTile>
            )
          })}
        </div>
        {filters.filteredModels.length > visibleCount && (
          <Button
            variant='outline'
            className='mx-auto flex h-10 px-6'
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          >
            {t('Show more models')}
          </Button>
        )}
      </>
    )
  }

  let content = (
    <div className='grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)]'>
      <PricingSidebar
        {...filterProps}
        className='hover-scrollbar sticky top-0 hidden max-h-[calc(100svh-9rem)] self-start overflow-y-auto xl:block'
      />
      <div className='min-w-0 space-y-4'>
        <SearchBar
          value={filters.searchInput}
          onChange={filters.setSearchInput}
          onClear={filters.clearSearch}
          placeholder={t('Search model name, provider, endpoint, or tag...')}
        />
        <div className='portal-toolbar'>
          <PricingToolbar
            {...filterProps}
            filteredCount={filters.filteredModels.length}
            totalCount={pricing.models.length}
            sortBy={filters.sortBy}
            onSortChange={filters.setSortBy}
            tokenUnit={filters.tokenUnit}
            onTokenUnitChange={filters.setTokenUnit}
            showRechargePrice={filters.showRechargePrice}
            onRechargePriceChange={filters.setShowRechargePrice}
            viewMode={filters.viewMode}
            onViewModeChange={filters.setViewMode}
            activeFilterCount={filters.activeFilterCount}
          />
        </div>
        {filters.groupFilter !== FILTER_ALL && (
          <GroupNotice
            group={filters.groupFilter}
            descriptions={pricing.usableGroup}
          />
        )}
        {list}
      </div>
    </div>
  )
  if (pricing.isLoading) {
    content = <LoadingSkeleton viewMode={filters.viewMode} />
  } else if (pricing.error) {
    content = (
      <ErrorState
        title={t('Models could not be loaded')}
        onRetry={() => void pricing.refetch()}
      />
    )
  }

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>{t('Models')}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        {content}
        {selectedModel && (
          <ModelDetailsDrawer
            open
            onOpenChange={(open) => {
              if (!open) setSelectedName(null)
            }}
            model={selectedModel}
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
            tokenUnit={filters.tokenUnit}
            showRechargePrice={filters.showRechargePrice}
            performanceGroups={detailsGroups}
            notice={
              // With several groups, no single description is about this model.
              detailsGroups.length === 1 && (
                <GroupNotice
                  group={detailsGroups[0]}
                  descriptions={pricing.usableGroup}
                />
              )
            }
          />
        )}
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
