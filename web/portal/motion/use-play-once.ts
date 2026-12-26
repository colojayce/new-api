import { useEffect, useState } from 'react'

const played = new Set<string>()

/** True for the first visit since the page was loaded, so entrances never nag. */
export function usePlayOnce(key: string): boolean {
  const [play] = useState(() => !played.has(key))
  useEffect(() => {
    played.add(key)
  }, [key])
  return play
}
