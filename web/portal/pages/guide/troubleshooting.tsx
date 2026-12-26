import { useTranslation } from 'react-i18next'

const PROBLEMS = [
  {
    code: '401',
    textKey:
      'The key is wrong, turned off or expired. Check it on the keys page.',
  },
  {
    code: '403',
    textKey:
      'The balance is used up, or the key is not allowed to use this model or this network address.',
  },
  {
    code: '404',
    textKey:
      'No such model is available to you. Check the spelling against the models page.',
  },
  {
    code: '429',
    textKey: 'Too many requests in a short time. Wait a moment and try again.',
  },
  {
    code: '5xx',
    textKey:
      'The model service is busy or unavailable. Try again shortly, and contact your administrator if it continues.',
  },
]

export function Troubleshooting() {
  const { t } = useTranslation()

  return (
    <dl className='divide-y'>
      {PROBLEMS.map((problem) => (
        <div
          key={problem.code}
          className='flex gap-5 py-3 text-sm first:pt-0 last:pb-0'
        >
          <dt className='w-10 shrink-0 font-semibold tabular-nums'>
            {problem.code}
          </dt>
          <dd className='text-muted-foreground leading-relaxed'>
            {t(problem.textKey)}
          </dd>
        </div>
      ))}
    </dl>
  )
}
