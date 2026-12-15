import { useEffect, useState } from 'react'

/** 이만큼 움직여야 방향이 바뀐 것으로 본다. 손가락 떨림에 깜빡이지 않게 한다. */
const THRESHOLD = 8

/**
 * 아래로 내리는 동안 true. 위로 올리거나 맨 위·맨 아래에 닿으면 false.
 * 목록을 읽는 동안 떠 있는 버튼이 금액을 가리지 않게 한다.
 */
export function useHideOnScroll(): boolean {
  const [isHidden, setHidden] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    function onScroll() {
      const y = window.scrollY
      const atEdge =
        y <= 0 ||
        y + window.innerHeight >= document.documentElement.scrollHeight - 2
      if (atEdge) setHidden(false)
      else if (y > last + THRESHOLD) setHidden(true)
      else if (y < last - THRESHOLD) setHidden(false)
      else return
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return isHidden
}
