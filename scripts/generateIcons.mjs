// 앱 아이콘을 만든다: 포인트 색 배경 + 고정 심볼.
// 심볼은 아직 임시다. 모양이 정해지면 SYMBOL만 바꾸고 `pnpm icons`를 다시 실행한다.
// SVG를 PNG로 바꾸는 데 설치된 크롬을 쓴다. 다른 위치면 CHROME 환경 변수로 알려 준다.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CHROME =
  process.env.CHROME ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const root = fileURLToPath(new URL('..', import.meta.url))
const out = join(root, 'public/icons')

// 장부의 줄 세 개. 안드로이드가 둥글게 잘라도 남도록 가운데 80% 안에 둔다.
const SYMBOL = `
  <rect x="136" y="150" width="240" height="48" rx="24"/>
  <rect x="136" y="232" width="168" height="48" rx="24"/>
  <rect x="136" y="314" width="104" height="48" rx="24"/>
  <circle cx="348" cy="338" r="28"/>`

const tokens = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8')
// 파일의 앞쪽이 라이트 값이다.
const presets = [...tokens.split('.dark')[0].matchAll(/--pt-(\w+): (#\w{6})/g)]
if (presets.length !== 7) throw new Error('포인트 색 7개를 찾지 못했습니다.')

const svg = (background, ink, radius = 0) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${radius}" fill="${background}"/><g fill="${ink}">${SYMBOL}\n</g></svg>\n`

const temp = mkdtempSync(join(tmpdir(), 'gagyelog-icons-'))
function writePng(name, size, image) {
  const page = join(temp, 'icon.html')
  writeFileSync(
    page,
    `<style>body{margin:0}svg{display:block;width:${size}px}</style>${image}`,
  )
  execFileSync(
    CHROME,
    [
      '--headless=new',
      `--user-data-dir=${join(temp, 'profile')}`,
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--window-size=${size},${size}`,
      `--screenshot=${join(out, name)}`,
      `file://${page}`,
    ],
    { stdio: 'ignore' },
  )
}

for (const [, name, color] of presets) {
  const ink = name === 'mustard' ? '#14151a' : '#ffffff'
  // 아이폰이 모서리를 직접 깎으므로 네모로 둔다.
  writePng(`apple-${name}.png`, 180, svg(color, ink))
  if (name === 'mustard') {
    writeFileSync(join(out, 'icon.svg'), svg(color, ink, 112))
    writePng('icon-192.png', 192, svg(color, ink))
    writePng('icon-512.png', 512, svg(color, ink))
  }
}
rmSync(temp, { recursive: true, force: true })
