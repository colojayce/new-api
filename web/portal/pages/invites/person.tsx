/** A username with the ID that new-api's user list goes by. */
export function Person(props: { name: string; id: number }) {
  if (!props.id) return '—'
  return (
    <span className='whitespace-nowrap'>
      <span className='font-medium'>{props.name}</span>{' '}
      <span className='text-muted-foreground text-xs tabular-nums'>
        ID {props.id}
      </span>
    </span>
  )
}
