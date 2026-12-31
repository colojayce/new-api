/** A username, then in the accent colour the ID that new-api's user list goes by. */
export function Person(props: { name: string; id: number }) {
  if (!props.id) return '—'
  return (
    <span className='whitespace-nowrap'>
      <span className='font-medium'>{props.name}</span>{' '}
      <span className='text-ring ml-1.5 font-medium tabular-nums'>
        <span className='sr-only'>ID </span>
        {props.id}
      </span>
    </span>
  )
}
