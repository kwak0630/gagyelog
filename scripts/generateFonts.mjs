// "Gagye Sans" 선언(src/styles/fonts.css)을 만든다.
// 한글은 Pretendard 다이나믹 서브셋, 라틴·숫자는 Jost를 쓴다.
// 폰트 패키지를 올린 뒤 `pnpm fonts`로 다시 실행한다.
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')

const pretendardDir = 'pretendard/dist/web/variable/'
const pretendard = read(
  `node_modules/${pretendardDir}pretendardvariable-dynamic-subset.css`,
)
const jost = read('node_modules/@fontsource-variable/jost/index.css')

const latinRange = jost.match(
  /jost-latin-wght-normal\.woff2[^}]*?unicode-range:\s*([^;]+);/,
)?.[1]
const subsets = [
  ...pretendard.matchAll(
    /url\(\.\/([^)]+\.woff2)\)[^}]*?unicode-range:\s*([^;]+);/g,
  ),
]
if (!latinRange || subsets.length === 0) {
  throw new Error('폰트 패키지의 CSS 형식이 바뀌어 선언을 만들 수 없습니다.')
}

// 굵기 범위가 다르면 서로 다른 글꼴로 취급되므로 모든 선언을 100 900으로 맞춘다.
const face = (family, src, range) => `@font-face {
  font-family: '${family}';
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  src: url('${src}') format('woff2');
  unicode-range: ${range};
}
`
const jostSrc = '@fontsource-variable/jost/files/jost-latin-wght-normal.woff2'

const css = [
  '/* scripts/generateFonts.mjs가 만든 파일. 직접 고치지 않는다. */\n',
  ...subsets.map(([, file, range]) =>
    face('Gagye Sans', `../../node_modules/${pretendardDir}${file}`, range),
  ),
  // 범위가 겹치면 나중 선언이 이기므로 Jost를 마지막에 둔다.
  face('Gagye Sans', jostSrc, latinRange),
  face('Jost', jostSrc, latinRange),
].join('\n')

writeFileSync(new URL('src/styles/fonts.css', root), css)
console.log(`fonts.css 생성: Pretendard ${subsets.length}개 + Jost`)
