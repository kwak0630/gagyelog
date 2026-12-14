/** 저장하는 프로필 사진의 한 변(px). 가장 크게 보이는 곳의 3배 화면까지 선명하다. */
export const AVATAR_SIZE = 384

export interface Crop {
  /** 1이면 짧은 변에 꽉 맞춘다. */
  zoom: number
  /** 0(왼쪽·위)~100(오른쪽·아래) */
  x: number
  y: number
}

export const DEFAULT_CROP: Crop = { zoom: 1, x: 50, y: 50 }

/** 원본에서 잘라낼 정사각형 */
export function getCropRect(
  width: number,
  height: number,
  { zoom, x, y }: Crop,
) {
  const size = Math.min(width, height) / zoom
  return {
    left: ((width - size) * x) / 100,
    top: ((height - size) * y) / 100,
    size,
  }
}

export function drawCrop(
  canvas: HTMLCanvasElement,
  image: ImageBitmap,
  crop: Crop,
) {
  const context = canvas.getContext('2d')
  if (!context) return
  const { left, top, size } = getCropRect(image.width, image.height, crop)
  // JPEG에는 투명이 없어 투명한 곳이 검게 나오지 않게 흰색을 깐다.
  context.fillStyle = 'white'
  context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE)
  context.imageSmoothingQuality = 'high'
  context.drawImage(
    image,
    left,
    top,
    size,
    size,
    0,
    0,
    AVATAR_SIZE,
    AVATAR_SIZE,
  )
}

// 사파리는 캔버스를 WebP로 저장하지 못해 어디서나 되는 JPEG를 쓴다.
export function toAvatarBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('사진을 만들지 못했어요.')),
      'image/jpeg',
      0.85,
    )
  })
}
