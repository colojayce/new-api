import dayjs from 'dayjs'

/** Heading for the calls of one day, such as "Today · December 24, Thursday". */
export function formatLogDay(
  unixSeconds: number,
  locale: string | undefined,
  todayLabel: string,
  now: dayjs.Dayjs = dayjs()
): string {
  const day = dayjs.unix(unixSeconds)
  const date = new Intl.DateTimeFormat(locale, {
    year: day.isSame(now, 'year') ? undefined : 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(day.toDate())
  return day.isSame(now, 'day') ? `${todayLabel} · ${date}` : date
}

export function isSameLogDay(a: number, b: number): boolean {
  return dayjs.unix(a).isSame(dayjs.unix(b), 'day')
}
