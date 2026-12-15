-- 참여자 대표 색과 프로필 사진. schema.sql을 이미 실행했다면 SQL Editor에서 이 파일을 한 번 실행한다.
-- 색은 포인트 색 7종 중 하나. 사진은 공유를 고른 사람만 작은 JPEG(data URL)로 올린다.
alter table public.challenge_members
  add column color text not null default 'mustard'
    check (color in ('mustard', 'cobalt', 'indigo', 'sage', 'terracotta', 'coral', 'charcoal')),
  add column avatar text
    check (avatar is null or (avatar like 'data:image/jpeg;base64,%' and length(avatar) <= 40000));

-- 고칠 수 있는 칸만 연다(다른 챌린지로 옮기거나 user_id를 바꾸지 못하게).
revoke update on public.challenge_members from authenticated;
grant update (nickname, progress, categories, updated_at, color, avatar)
  on public.challenge_members to authenticated;
