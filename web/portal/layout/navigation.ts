import {
  BookOpen,
  Boxes,
  Gift,
  Info,
  KeyRound,
  LayoutDashboard,
  MessagesSquare,
  ScrollText,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

type PortalNavItem = { titleKey: string; url: string; icon: LucideIcon }
type PortalNavGroup = { titleKey: string; items: PortalNavItem[] }

// Portal-only routes. Typed as string because link types come from the main
// entry, which does not have them.
export const GUIDE_PATH: string = '/guide'
export const ABOUT_PATH = '/about'
export const REFERRAL_PATH: string = '/referral'

export const PORTAL_NAV_GROUPS: PortalNavGroup[] = [
  {
    titleKey: 'Workspace',
    items: [
      {
        titleKey: 'Overview',
        url: '/dashboard/overview',
        icon: LayoutDashboard,
      },
      { titleKey: 'API Keys', url: '/keys', icon: KeyRound },
      { titleKey: 'Usage Logs', url: '/usage-logs/common', icon: ScrollText },
      { titleKey: 'Models', url: '/pricing', icon: Boxes },
      { titleKey: 'Playground', url: '/playground', icon: MessagesSquare },
      { titleKey: 'Integration guide', url: GUIDE_PATH, icon: BookOpen },
    ],
  },
  {
    titleKey: 'Account',
    items: [
      { titleKey: 'Quota', url: '/wallet', icon: Wallet },
      { titleKey: 'Invite friends', url: REFERRAL_PATH, icon: Gift },
      { titleKey: 'Security & Access', url: '/security', icon: ShieldCheck },
      { titleKey: 'About', url: ABOUT_PATH, icon: Info },
    ],
  },
]
