/** 아이폰 단축어로 결제 문자를 클립보드에 쌓아 두는 방법 */
export function ShortcutGuide() {
  return (
    <details className="rounded-lg bg-surface p-4">
      <summary className="cursor-pointer text-title">
        아이폰 단축어 설정하기
      </summary>
      <div className="mt-3 space-y-3 text-label">
        <p className="text-ink-muted">
          아이폰은 다른 앱의 알림을 읽을 수 없어서, 카드사 결제 문자를 단축어로
          모아 둔 뒤 여기서 붙여 넣어요. 먼저 카드사 앱에서 결제 문자 알림을
          신청해 주세요.
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>단축어 앱을 열고 아래쪽 자동화 → 오른쪽 위 + 를 눌러요.</li>
          <li>
            메시지를 고르고, 메시지에 포함에 승인을 적어요. 즉시 실행을 골라요.
          </li>
          <li>
            새로운 빈 자동화에 동작을 차례로 넣어요.
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>클립보드 가져오기</li>
              <li>
                텍스트: 클립보드를 넣고 한 줄 띄운 뒤, 단축어 입력을 넣어
                내용으로 바꿔요.
              </li>
              <li>클립보드에 복사: 위의 텍스트</li>
            </ul>
          </li>
          <li>
            결제 문자가 오면 문자들이 클립보드에 쌓여요. 가계log를 열어 복사한
            문자 붙여넣기를 누르면 돼요. 넣고 나면 클립보드는 비워요.
          </li>
        </ol>
        <p className="text-ink-muted">
          취소 문자가 승인취소가 아니라 취소로만 온다면, 같은 방법으로 취소를
          넣은 자동화를 하나 더 만들어요.
        </p>
      </div>
    </details>
  )
}
