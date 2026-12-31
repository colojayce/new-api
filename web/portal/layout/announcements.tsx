import { NotificationPopover } from '@/components/notification-popover'
import { useNotifications } from '@/hooks/use-notifications'

/** What administrators publish: new models, maintenance, price changes. */
export function Announcements() {
  const notifications = useNotifications()

  return (
    <NotificationPopover
      open={notifications.popoverOpen}
      onOpenChange={(open) => {
        // What is new comes first; otherwise the tab stays as it was left.
        if (open && notifications.unreadAnnouncementsCount > 0) {
          notifications.openPopover('announcements')
          return
        }
        notifications.setPopoverOpen(open)
      }}
      unreadCount={notifications.unreadCount}
      activeTab={notifications.activeTab}
      onTabChange={notifications.setActiveTab}
      notice={notifications.notice}
      announcements={notifications.announcements}
      loading={notifications.loading}
      headerClassName='text-center'
    />
  )
}
