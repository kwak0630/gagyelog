/**
 * 휴대폰에서는 공유 창을 열어 드라이브나 메일로 바로 보낼 수 있게 하고, 아니면 내려받는다.
 * @returns 사용자가 공유를 취소했으면 false
 */
export async function saveFile(
  name: string,
  text: string,
  type: string,
): Promise<boolean> {
  const file = new File([text], name, { type })
  const isTouch = matchMedia('(pointer: coarse)').matches
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return false
      }
      // 공유 창을 열 수 없으면 내려받는다.
    }
  }

  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  // 바로 지우면 저장이 끊기는 브라우저가 있다.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return true
}
