import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { Endpoint } from '~/components/endpoint'
import { inviteLink } from '~/lib/invite-code'

import { addInvite, INVITES_QUERY_KEY } from './api'

const LIFETIMES = [7, 30, 90]

type AddDialogProps = {
  kind: 'code' | 'email'
  portalUrl: string
  onClose: () => void
}

export function AddDialog(props: AddDialogProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const forCode = props.kind === 'code'
  const [emails, setEmails] = useState('')
  const [note, setNote] = useState('')
  const [uses, setUses] = useState('1')
  // A code can be passed on, so it ends by default. An address cannot.
  const [days, setDays] = useState(forCode ? '7' : '')
  const [code, setCode] = useState('')

  const add = useMutation({
    mutationFn: async () => {
      const shared = { note, days: days ? Number(days) : undefined }
      if (forCode) {
        setCode(await addInvite({ ...shared, max_uses: Number(uses) }))
        return
      }
      const failed: string[] = []
      const list = emails.split(/[\s,;，；]+/).filter(Boolean)
      for (const email of list) {
        try {
          await addInvite({ ...shared, email })
        } catch {
          failed.push(email)
        }
      }
      if (failed.length < list.length) {
        toast.success(
          t('{{count}} added', { count: list.length - failed.length })
        )
      }
      // What failed stays in the field, to be corrected.
      setEmails(failed.join('\n'))
      if (failed.length === 0) {
        props.onClose()
        return
      }
      toast.error(
        t('Could not be added: {{list}}', { list: failed.join(', ') })
      )
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: INVITES_QUERY_KEY }),
  })

  if (code) {
    return (
      <Dialog
        open
        onOpenChange={(open) => !open && props.onClose()}
        title={t('Invitation created')}
        description={t('You can also copy it from the list later.')}
        contentClassName='sm:max-w-lg'
        footer={<Button onClick={props.onClose}>{t('Done')}</Button>}
      >
        <div className='grid min-w-0 gap-4'>
          <Endpoint label={t('Invitation code')} value={code} />
          {props.portalUrl.startsWith('http') && (
            <Endpoint
              label={t('Invitation link')}
              value={inviteLink(props.portalUrl, code)}
            />
          )}
        </div>
      </Dialog>
    )
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && props.onClose()}
      title={forCode ? t('New code') : t('Add addresses')}
      contentClassName='sm:max-w-lg'
      footer={
        <Button
          type='submit'
          form='add-invite'
          disabled={add.isPending || (!forCode && !emails.trim())}
        >
          {forCode ? t('Create') : t('Add')}
        </Button>
      }
    >
      <form
        id='add-invite'
        className='grid gap-4'
        onSubmit={(event) => {
          event.preventDefault()
          add.mutate()
        }}
      >
        {!forCode && (
          <div className='grid gap-2'>
            <Label htmlFor='invite-emails'>
              {t('Email addresses, one per line')}
            </Label>
            <Textarea
              id='invite-emails'
              rows={4}
              value={emails}
              onChange={(event) => setEmails(event.target.value)}
              placeholder={'name@example.com\n@example.com'}
              aria-describedby='invite-emails-hint'
              autoCapitalize='none'
              spellCheck={false}
            />
            <p
              id='invite-emails-hint'
              className='text-muted-foreground text-xs'
            >
              {t(
                'A whole address, or @example.com for everyone there. They sign up without a code.'
              )}
            </p>
          </div>
        )}
        <div className='grid gap-2'>
          <Label htmlFor='invite-note'>{t('Note')}</Label>
          <Input
            id='invite-note'
            value={note}
            maxLength={100}
            onChange={(event) => setNote(event.target.value)}
            placeholder={t('Who it is for, only shown here')}
          />
        </div>
        <div className='grid gap-4 sm:grid-cols-2'>
          {forCode && (
            <div className='grid gap-2'>
              <Label htmlFor='invite-uses'>
                {t('How many people can use it')}
              </Label>
              <Input
                id='invite-uses'
                type='number'
                min={1}
                max={10000}
                required
                value={uses}
                onChange={(event) => setUses(event.target.value)}
              />
            </div>
          )}
          <div className='grid gap-2'>
            <Label htmlFor='invite-days'>{t('Valid for')}</Label>
            <NativeSelect
              id='invite-days'
              className='w-full'
              value={days}
              onChange={(event) => setDays(event.target.value)}
            >
              {LIFETIMES.map((count) => (
                <NativeSelectOption key={count} value={String(count)}>
                  {t('{{count}} days', { count })}
                </NativeSelectOption>
              ))}
              <NativeSelectOption value=''>{t('No expiry')}</NativeSelectOption>
            </NativeSelect>
          </div>
        </div>
      </form>
    </Dialog>
  )
}
