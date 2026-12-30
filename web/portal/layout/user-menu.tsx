import { useNavigate } from '@tanstack/react-router'
import { ChevronsUpDown, LogOut, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { SignOutDialog } from '@/components/sign-out-dialog'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarMenuButton } from '@/components/ui/sidebar'
import { useUserDisplay } from '@/hooks/use-user-display'
import { getUserAvatarFallback, getUserAvatarStyle } from '@/lib/avatar'
import { useAuthStore } from '@/stores/auth-store'

// `ProfileDropdown` cannot be reused: it always links to the profile page and,
// by role, to wallet and system settings, none of which the portal serves.
export function UserMenu() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const user = useAuthStore((state) => state.auth.user)
  const { displayName, secondaryText } = useUserDisplay(user)
  const avatarName = user?.username || displayName

  return (
    <>
      <DropdownMenu modal={false}>
        <div className='relative'>
          {/* Lies under the whole row, because the ID on it is a button too. */}
          <DropdownMenuTrigger
            render={<SidebarMenuButton size='lg' className='h-12' />}
            aria-label={`${displayName} ${secondaryText}`}
          />
          <div className='pointer-events-none absolute inset-0 flex items-center gap-2.5 p-2'>
            <Avatar className='size-8' aria-hidden='true'>
              <AvatarFallback
                className='text-xs font-semibold text-white'
                style={getUserAvatarStyle(avatarName)}
              >
                {getUserAvatarFallback(avatarName)}
              </AvatarFallback>
            </Avatar>
            <div className='grid min-w-0 flex-1 text-left leading-tight'>
              <div className='flex min-w-0 items-center gap-1'>
                <span className='truncate text-sm font-medium'>
                  {displayName}
                </span>
                {user && (
                  <CopyButton
                    value={String(user.id)}
                    aria-label={`${t('Copy {{name}}', { name: t('User ID') })} ${user.id}`}
                    size='sm'
                    className='text-muted-foreground hover:text-foreground pointer-events-auto h-5 flex-row-reverse gap-1 px-1 text-xs font-normal tabular-nums'
                    iconClassName='size-3'
                  >
                    ID {user.id}
                  </CopyButton>
                )}
              </div>
              <span className='text-muted-foreground truncate text-xs'>
                {secondaryText}
              </span>
            </div>
            <ChevronsUpDown
              className='text-muted-foreground size-4 shrink-0'
              aria-hidden='true'
            />
          </div>
        </div>
        <DropdownMenuContent side='top' align='start' className='min-w-52'>
          <DropdownMenuItem onClick={() => navigate({ to: '/security' })}>
            <ShieldCheck />
            {t('Security & Access')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant='destructive'
            onClick={() => setSignOutOpen(true)}
          >
            <LogOut />
            {t('Sign out')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} />
    </>
  )
}
