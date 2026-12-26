import { Link } from '@tanstack/react-router'
import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { NavGroup } from '@/components/layout'
import { AnimatedOutlet, PageTransition } from '@/components/page-transition'
import { SkipToMain } from '@/components/skip-to-main'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
} from '@/components/ui/sidebar'
import { useAuthStore } from '@/stores/auth-store'

import { NavIndicator } from './nav-indicator'
import { PORTAL_NAV_GROUPS } from './navigation'
import { PortalBrand } from './portal-brand'
import { Topbar } from './topbar'
import { UserMenu } from './user-menu'

export function PortalLayout(props: { children?: ReactNode }) {
  const { t } = useTranslation()
  const signedIn = useAuthStore((state) => Boolean(state.auth.user))
  // Unmount pages on sign-out so their queries do not refetch and toast.
  if (!signedIn) return null

  return (
    <SidebarProvider
      className='portal-app'
      style={{ '--sidebar-width': '15.5rem' } as CSSProperties}
    >
      <SkipToMain />
      <Sidebar>
        <SidebarHeader className='h-26 shrink-0 items-center justify-center px-5 pt-4'>
          <Link to='/' title={t('Home')} className='max-w-full rounded-lg'>
            <PortalBrand large />
          </Link>
        </SidebarHeader>
        <SidebarContent className='relative px-2 pt-2'>
          <NavIndicator />
          {PORTAL_NAV_GROUPS.map((group) => (
            <NavGroup
              key={group.titleKey}
              id={group.titleKey}
              title={t(group.titleKey)}
              items={group.items.map((item) => ({
                title: t(item.titleKey),
                url: item.url,
                icon: item.icon,
              }))}
            />
          ))}
        </SidebarContent>
        <SidebarFooter className='border-t p-3'>
          <UserMenu />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset
        id='content'
        className='@container/content h-svh min-w-0 overflow-hidden bg-transparent'
      >
        <Topbar />
        {props.children ? (
          <PageTransition className='flex min-h-0 flex-1 flex-col'>
            {props.children}
          </PageTransition>
        ) : (
          <AnimatedOutlet />
        )}
      </SidebarInset>
    </SidebarProvider>
  )
}
