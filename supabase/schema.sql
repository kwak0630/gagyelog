-- 가계log 친구 챌린지. 새 프로젝트면 Supabase 대시보드의 SQL Editor에 붙여 넣고 한 번 실행한다.
-- (이미 실행한 프로젝트는 migrations/의 파일을 번호 순서대로 실행한다)
-- 원칙: 서버에는 금액·가게·내역을 올리지 않는다. 쓴 비율(‰)과 분류별 비율만 올린다.

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null check (char_length(title) between 1 and 30),
  goal_amount integer not null check (goal_amount between 1000 and 100000000),
  start_date date not null,
  end_date date not null check (end_date >= start_date and end_date - start_date <= 92),
  created_by uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create table public.challenge_members (
  challenge_id uuid not null references public.challenges on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 12),
  -- 목표 대비 쓴 비율. 1000 = 100%
  progress integer not null default 0 check (progress between 0 and 100000),
  -- [{ "name": "식비", "icon": "utensils", "color": "cat-1", "share": 550 }] share는 ‰
  categories jsonb not null default '[]'::jsonb check (jsonb_typeof(categories) = 'array'),
  -- 대표 색(포인트 색 7종)과 프로필 사진(공유를 고른 사람만, 작은 JPEG data URL)
  color text not null default 'mustard'
    check (color in ('mustard', 'cobalt', 'indigo', 'sage', 'terracotta', 'coral', 'charcoal')),
  avatar text
    check (avatar is null or (avatar like 'data:image/jpeg;base64,%' and length(avatar) <= 40000)),
  updated_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);

-- 앱(로그인한 사용자)에 필요한 권한만 준다. 로그인 전(anon)에는 아무것도 열지 않는다.
-- 대시보드의 "Grant API access to new tables automatically"를 꺼 두어도 동작한다.
revoke all on public.challenges, public.challenge_members from anon, authenticated;
grant select on public.challenges to authenticated;
grant select, delete on public.challenge_members to authenticated;
-- 고칠 수 있는 칸만 연다(다른 챌린지로 옮기거나 user_id를 바꾸지 못하게).
grant update (nickname, progress, categories, updated_at, color, avatar)
  on public.challenge_members to authenticated;

alter table public.challenges enable row level security;
alter table public.challenge_members enable row level security;

-- 정책 안에서 같은 표를 다시 읽으면 무한 반복이 되어 security definer 함수로 확인한다.
create function public.is_challenge_member(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.challenge_members
    where challenge_id = cid and user_id = (select auth.uid())
  )
$$;

create policy "참여한 챌린지만 본다" on public.challenges
  for select to authenticated using (public.is_challenge_member(id));

create policy "같은 챌린지 사람만 본다" on public.challenge_members
  for select to authenticated using (public.is_challenge_member(challenge_id));

create policy "내 진행률만 고친다" on public.challenge_members
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "나만 나간다" on public.challenge_members
  for delete to authenticated using (user_id = (select auth.uid()));

-- 만들기·참여는 아래 함수로만 한다(코드로 챌린지를 찾아야 해서 표를 직접 열 수 없다).
create function public.create_challenge(
  p_title text, p_goal integer, p_start date, p_end date, p_nickname text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_code text;
  -- 헷갈리는 0·O·1·I·L은 뺐다.
  v_letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if auth.uid() is null then raise exception '로그인이 필요해요.'; end if;
  loop
    v_code := (
      select string_agg(substr(v_letters, 1 + floor(random() * length(v_letters))::int, 1), '')
      from generate_series(1, 6)
    );
    exit when not exists (select 1 from public.challenges where code = v_code);
  end loop;
  insert into public.challenges (code, title, goal_amount, start_date, end_date, created_by)
  values (v_code, p_title, p_goal, p_start, p_end, auth.uid())
  returning id into v_id;
  insert into public.challenge_members (challenge_id, user_id, nickname)
  values (v_id, auth.uid(), p_nickname);
  return v_id;
end;
$$;

create function public.join_challenge(p_code text, p_nickname text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_challenge public.challenges;
begin
  if auth.uid() is null then raise exception '로그인이 필요해요.'; end if;
  select * into v_challenge from public.challenges where code = upper(trim(p_code));
  if v_challenge.id is null then raise exception '초대 코드를 찾지 못했어요.'; end if;
  if v_challenge.end_date < current_date then raise exception '이미 끝난 챌린지예요.'; end if;
  if (select count(*) from public.challenge_members where challenge_id = v_challenge.id) >= 10
    and not public.is_challenge_member(v_challenge.id) then
    raise exception '한 챌린지에는 10명까지 함께할 수 있어요.';
  end if;
  insert into public.challenge_members (challenge_id, user_id, nickname)
  values (v_challenge.id, auth.uid(), p_nickname)
  on conflict (challenge_id, user_id) do update set nickname = excluded.nickname;
  return v_challenge.id;
end;
$$;

revoke execute on function public.create_challenge, public.join_challenge, public.is_challenge_member from public, anon;
grant execute on function public.create_challenge, public.join_challenge, public.is_challenge_member to authenticated;

-- 친구가 진행률을 고치면 바로 보이게 실시간 알림을 켠다(보이는 범위는 위 정책을 따른다).
alter publication supabase_realtime add table public.challenge_members;
