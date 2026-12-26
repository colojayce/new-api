/** What the glass is seen against. Static, so nothing has to re-blur. */
export function PortalBackdrop() {
  return (
    <div aria-hidden='true' className='portal-backdrop'>
      <i className='portal-orb' />
    </div>
  )
}
