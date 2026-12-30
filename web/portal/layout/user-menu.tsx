import { useNavigate } from '@tanstack/react-router'
import { ChevronsUpDown, LogOut, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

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
        <DropdownMenuTrigger
          render={<SidebarMenuButton size='lg' className='h-12 gap-2.5' />}
        >
          <Avatar className='size-8' aria-label={displayName}>
            <AvatarFallback
              className='text-xs font-semibold text-white'
              style={getUserAvatarStyle(avatarName)}
            >
              {getUserAvatarFallback(avatarName)}
            </AvatarFallback>
          </Avatar>
          <span className='grid min-w-0 flex-1 text-left leading-tight'>
            <span className='flex min-w-0 items-baseline gap-1.5'>
              <span className='truncate text-sm font-medium'>
                {displayName}
              </span>
              {user && (
                <span
                  title={t('User ID')}
                  className='text-muted-foreground shrink-0 text-xs tabular-nums'
                >
                  ID {user.id}
                </span>
              )}
            </span>
            <span className='text-muted-foreground truncate text-xs'>
              {secondaryText}
            </span>
          </span>
          <ChevronsUpDown
            className='text-muted-foreground'
            aria-hidden='true'
          />
        </DropdownMenuTrigger>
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
