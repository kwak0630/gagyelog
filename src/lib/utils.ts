import { createCn } from 'cn/config'

// 커스텀 토큰을 등록하지 않으면 text-label 같은 글자 크기를 글자색으로 보고
// `cn('text-label text-ink')`에서 지워 버린다. globals.css의 @theme과 맞춘다.
export const cn = createCn({
  extend: {
    theme: {
      text: [
        'amount-hero',
        'amount',
        'title-lg',
        'title',
        'body',
        'button',
        'label',
        'caption',
      ],
      font: ['num'],
      shadow: ['fab', 'sheet'],
      spacing: ['tap', 'tap-min', 'tap-lg', 'button', 'control'],
      radius: ['button', 'button-inner'],
    },
  },
})
