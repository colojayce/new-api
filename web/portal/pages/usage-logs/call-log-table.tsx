import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import type { Row } from '@tanstack/react-table'
import { Fragment, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  DataTablePage,
  DataTableRow,
  useDataTable,
} from '@/components/data-table'
import { TableCell, TableRow } from '@/components/ui/table'
import { CommonLogsFilterBar } from '@/features/usage-logs/components/common-logs-filter-bar'
import { DetailsDialog } from '@/features/usage-logs/components/dialogs/details-dialog'
import type { UsageLog } from '@/features/usage-logs/data/schema'
import {
  parseLogOther,
  renderAuditContent,
  renderLogContent,
} from '@/features/usage-logs/lib/format'
import {
  fetchLogsByCategory,
  getLogTypeConfig,
  isDisplayableLogType,
} from '@/features/usage-logs/lib/utils'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { toIntlLocale } from '@/i18n/languages'
import { requireServerSuccess } from '@/lib/server-error-message'

import { LogTime, OpenDetails } from './call-cells'
import { formatLogDay, isSameLogDay } from './log-day'
import { CALL_COLUMN_CLASSES, useCallColumns } from './use-call-columns'

const route = getRouteApi('/_authenticated/usage-logs/$section')
const PAGE_SIZE = 50

const columnClassName = (columnId: string) => CALL_COLUMN_CLASSES[columnId]

/**
 * `UsageLogsTable` gives eight columns the same weight and needs more than the
 * width a laptop leaves. This keeps what people look for, and the rest is one
 * click away in the shared details window.
 */
export function CallLogTable() {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const search = route.useSearch()
  const [selected, setSelected] = useState<UsageLog | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const columns = useCallColumns()
  const { pagination, onPaginationChange, ensurePageInRange } =
    useTableUrlState({
      search,
      navigate: route.useNavigate(),
      pagination: { defaultPage: 1, defaultPageSize: PAGE_SIZE },
      globalFilter: { enabled: false },
    })

  // The filter bar refreshes everything under `logs`.
  const query = useQuery({
    queryKey: [
      'logs',
      'portal',
      pagination.pageIndex,
      pagination.pageSize,
      search,
    ],
    queryFn: async () =>
      requireServerSuccess(
        await fetchLogsByCategory({
          logCategory: 'common',
          isAdmin: false,
          page: pagination.pageIndex + 1,
          pageSize: pagination.pageSize,
          searchParams: search,
          columnFilters: [],
        })
      ),
    placeholderData: keepPreviousData,
  })

  const { table } = useDataTable({
    data: (query.data?.data?.items ?? []) as UsageLog[],
    columns,
    columnVisibilityStorageKey: 'portal:usage-logs:column-visibility',
    pagination,
    enableRowSelection: false,
    onPaginationChange,
    manualPagination: true,
    manualFiltering: true,
    totalCount: query.data?.data?.total ?? 0,
    ensurePageInRange,
  })
  const rows = table.getRowModel().rows

  const renderRow = (row: Row<UsageLog>) => {
    const log = row.original
    const previous = rows[row.index - 1]?.original
    const startsDay =
      !previous || !isSameLogDay(previous.created_at, log.created_at)
    const openDetails = () => {
      // Selecting text to copy it is not a click on the row.
      if (window.getSelection()?.toString()) return
      setSelected(log)
      setDetailsOpen(true)
    }

    return (
      <Fragment key={row.id}>
        {startsDay && (
          <TableRow className='portal-log-day'>
            <TableCell colSpan={row.getVisibleCells().length} className='px-5'>
              {formatLogDay(log.created_at, locale, t('Today'))}
            </TableCell>
          </TableRow>
        )}
        {isDisplayableLogType(log.type) ? (
          <DataTableRow
            row={row}
            className='portal-log-row'
            getColumnClassName={columnClassName}
            cellRenderColumns={columns}
            onClick={openDetails}
          />
        ) : (
          <TableRow className='portal-log-row' onClick={openDetails}>
            <TableCell className={CALL_COLUMN_CLASSES.created_at}>
              <LogTime log={log} />
            </TableCell>
            <TableCell
              colSpan={row.getVisibleCells().length - 2}
              className='max-w-0'
            >
              <NoteSummary log={log} />
            </TableCell>
            <TableCell className={CALL_COLUMN_CLASSES.details}>
              <OpenDetails />
            </TableCell>
          </TableRow>
        )}
      </Fragment>
    )
  }

  return (
    <div className='portal-log-list'>
      <DataTablePage
        table={table}
        columns={columns}
        isLoading={query.isPending}
        isFetching={query.isFetching}
        emptyTitle={t('No Logs Found')}
        emptyDescription={t(
          'No usage logs available. Logs will appear here once API calls are made.'
        )}
        skeletonKeyPrefix='call-log-skeleton'
        fixedHeight={false}
        hideMobile
        getColumnClassName={columnClassName}
        toolbar={<CommonLogsFilterBar table={table} />}
        renderRow={renderRow}
      />
      {selected && (
        <DetailsDialog
          log={selected}
          isAdmin={false}
          isRoot={false}
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
        />
      )}
    </div>
  )
}

/** Top-ups and notices are a sentence, not a call with numbers. */
function NoteSummary(props: { log: UsageLog }) {
  const { t } = useTranslation()
  const other = parseLogOther(props.log.other)
  const text =
    renderAuditContent(other, t) ??
    renderLogContent(other, t) ??
    props.log.content

  return (
    <p className='truncate' title={text}>
      <span className='text-ring mr-2.5 font-medium'>
        {t(getLogTypeConfig(props.log.type, other).label)}
      </span>
      <span className='text-muted-foreground'>{text}</span>
    </p>
  )
}
