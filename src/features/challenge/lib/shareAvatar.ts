/** 친구에게 보일 사진의 한 변(px). 링 안에 작게 보여서 이 정도면 선명하다. */
const SHARE_SIZE = 96

/** 프로필 사진을 작은 JPEG data URL로 줄인다(서버 한도 40,000자 안쪽, 보통 5천 자 안팎). */
export async function makeShareAvatar(image: Blob): Promise<string> {
  const bitmap = await createImageBitmap(image)
  const canvas = document.createElement('canvas')
  canvas.width = SHARE_SIZE
  canvas.height = SHARE_SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('사진을 줄이지 못했어요.')
  // 프로필 사진은 이미 정사각형으로 잘라 저장되어 있다.
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, SHARE_SIZE, SHARE_SIZE)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.8)
}
