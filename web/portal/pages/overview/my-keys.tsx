import { useQuery } from '@tanstack/react-query'
import { KeyRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { getApiKeys } from '@/features/keys/api'
import { API_KEY_STATUS, API_KEY_STATUSES } from '@/features/keys/constants'
import { formatQuota } from '@/lib/format'
import { requireServerSuccess } from '@/lib/server-error-message'
import { LinkButton } from '~/components/link-button'
import { Panel } from '~/components/panel'
import { TextLink } from '~/components/text-link'

const KEY_COUNT = 5

export function MyKeys() {
  const { t } = useTranslation()
  const query = useQuery({
    queryKey: ['portal', 'my-keys'],
    queryFn: async () =>
      requireServerSuccess(await getApiKeys({ size: KEY_COUNT })),
  })
  const keys = query.data?.data?.items ?? []

  return (
    <Panel
      icon={KeyRound}
      title={t('My keys')}
      action={
        keys.length > 0 && <TextLink to='/keys'>{t('Manage keys')}</TextLink>
      }
    >
      {query.isPending && <Skeleton className='h-48 w-full' />}
      {query.isError && (
        <p className='text-muted-foreground text-sm'>
          {t('Keys could not be loaded')}
        </p>
      )}
      {query.isSuccess && keys.length === 0 && (
        <div className='grid justify-items-start gap-2'>
          <h4 className='text-base font-semibold'>
            {t('Create your first API key')}
          </h4>
          <p className='text-muted-foreground text-sm leading-relaxed'>
            {t(
              'Create a key, point your client at this address and start calling.'
            )}
          </p>
          <LinkButton to='/keys' className='mt-2 h-10 px-5'>
            <KeyRound />
            {t('Create a key')}
          </LinkButton>
        </div>
      )}
      <ul className='-my-3 divide-y'>
        {keys.map((key) => {
          const enabled = key.status === API_KEY_STATUS.ENABLED
          return (
            <li key={key.id} className='flex items-center gap-3 py-3'>
              <div className='min-w-0 flex-1'>
                <p className='truncate text-sm font-medium'>{key.name}</p>
                <p
                  className={
                    enabled
                      ? 'text-success mt-0.5 text-xs'
                      : 'text-muted-foreground mt-0.5 text-xs'
                  }
                >
                  {t(API_KEY_STATUSES[key.status]?.label ?? 'Unknown')}
                </p>
              </div>
              <div className='text-right'>
                <p className='text-sm font-medium tabular-nums'>
                  {formatQuota(key.used_quota)}
                </p>
                <p className='text-muted-foreground mt-0.5 text-xs'>
                  {t('Used')}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
