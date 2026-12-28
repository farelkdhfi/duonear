import { useEffect } from 'react'
import type { CoatName } from './coats'
import type { FaceName } from './faces'
import { useFluffyDirector } from './fluffy-stage'

/** Keeps each character in a certain mood while the component is shown. */
export function useFeelings(pink: FaceName[], blue: FaceName[], enabled = true) {
  const director = useFluffyDirector()
  useEffect(() => {
    if (enabled) director?.setFeelings({ pink, blue })
  }, [director, enabled, pink, blue])
  useEffect(() => () => director?.setFeelings(null), [director])
}

/** Gives one character another colour while the component is shown. */
export function useCoat(who: 'pink' | 'blue', coat: CoatName) {
  const director = useFluffyDirector()
  useEffect(() => director?.setCoat(who, coat), [director, who, coat])
  useEffect(() => () => director?.setCoat(who, who), [director, who])
}
