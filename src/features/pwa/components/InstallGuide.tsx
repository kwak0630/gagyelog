import { Link } from 'react-router'

/** 아이폰·아이패드에만 있는 값. 홈 화면에서 열면 true다. */
const isIosBrowser = () =>
  (navigator as Navigator & { standalone?: boolean }).standalone === false

/**
 * 아이폰 브라우저에서만 보인다. 설치한 앱은 사파리와 저장 공간이 달라서
 * 내역을 적기 전에 설치하도록 알린다.
 */
export function InstallGuide() {
  if (!isIosBrowser()) return null
  return (
    <section aria-label="앱 설치 안내" className="rounded-lg bg-surface p-4">
      <p className="font-semibold">홈 화면에 추가하고 시작하세요</p>
      <p className="mt-1 text-label text-ink-muted">
        사파리의 공유 버튼에서 ‘홈 화면에 추가’를 누르면 앱처럼 쓸 수 있어요.
        여기 적은 내역은 앱으로 저절로 옮겨지지 않아요.
      </p>
      <Link
        to="/more/backup"
        className="flex min-h-tap items-center text-label font-semibold text-primary-text underline"
      >
        이미 적었다면 백업 파일로 옮기기
      </Link>
    </section>
  )
}
