-- Allédjes 2.0 — schéma de base de données (Nhost / PostgreSQL)
-- À exécuter UNE fois (le script setup.html le fait pour toi).

create extension if not exists pgcrypto;

-- ───────── Profils ─────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null,
  bio text,
  avatar_key text,
  cover_key text,
  birth_date date not null,
  talents jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  constraint profiles_username_fmt check (username ~ '^[a-z0-9_]{3,20}$'),
  constraint profiles_name_len check (char_length(display_name) between 1 and 40),
  constraint profiles_bio_len check (bio is null or char_length(bio) <= 160)
);
create unique index if not exists profiles_username_uq on public.profiles (lower(username));

create or replace function public.profiles_age_guard() returns trigger language plpgsql as $$
begin
  if date_part('year', age(new.birth_date)) < 15 or date_part('year', age(new.birth_date)) > 25 then
    raise exception 'Allédjes est réservé aux 15–25 ans.';
  end if;
  return new;
end $$;
drop trigger if exists profiles_age_guard on public.profiles;
create trigger profiles_age_guard before insert on public.profiles
  for each row execute function public.profiles_age_guard();

-- ───────── Challenges ─────────
create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null,
  title text not null,
  description text not null,
  emoji text,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────── Publications ─────────
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text,
  challenge_id uuid references public.challenges(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint posts_body_len check (body is null or char_length(body) <= 1000)
);
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_author_idx on public.posts (author_id);
create index if not exists posts_challenge_idx on public.posts (challenge_id);

create table if not exists public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  kind text not null check (kind in ('image','video','audio')),
  key text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists post_media_post_idx on public.post_media (post_id);
create index if not exists post_media_kind_idx on public.post_media (kind, created_at desc);

create table if not exists public.reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

-- ───────── Amis, messages, blocages, signalements ─────────
create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable as $$
  select exists (select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a))
$$;

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  message text check (message is null or char_length(message) <= 140),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);
create unique index if not exists friendships_pair_uq
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index if not exists friendships_addressee_idx on public.friendships (addressee_id);

create or replace function public.friendships_guard() returns trigger language plpgsql as $$
begin
  if public.is_blocked(new.requester_id, new.addressee_id) then
    raise exception 'Demande impossible.';
  end if;
  return new;
end $$;
drop trigger if exists friendships_guard on public.friendships;
create trigger friendships_guard before insert on public.friendships
  for each row execute function public.friendships_guard();

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_id <> receiver_id)
);
create index if not exists messages_pair_idx on public.messages (sender_id, receiver_id, created_at);
create index if not exists messages_recv_idx on public.messages (receiver_id, read_at);

create or replace function public.messages_guard() returns trigger language plpgsql as $$
begin
  if public.is_blocked(new.sender_id, new.receiver_id) then
    raise exception 'Message impossible.';
  end if;
  if not exists (select 1 from public.friendships f
      where f.status = 'accepted'
        and ((f.requester_id = new.sender_id and f.addressee_id = new.receiver_id)
          or (f.requester_id = new.receiver_id and f.addressee_id = new.sender_id))) then
    raise exception 'Vous devez d''abord être amis pour vous écrire.';
  end if;
  return new;
end $$;
drop trigger if exists messages_guard on public.messages;
create trigger messages_guard before insert on public.messages
  for each row execute function public.messages_guard();

-- Quand une demande est acceptée, le message de présentation devient le 1er message de la conversation.
create or replace function public.friendships_intro() returns trigger language plpgsql as $$
begin
  if new.status = 'accepted' and old.status = 'pending' and new.message is not null and char_length(new.message) > 0 then
    insert into public.messages (sender_id, receiver_id, body)
    values (new.requester_id, new.addressee_id, new.message);
  end if;
  return new;
end $$;
drop trigger if exists friendships_intro on public.friendships;
create trigger friendships_intro after update on public.friendships
  for each row execute function public.friendships_intro();

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','comment','profile')),
  target_id uuid not null,
  reason text not null default 'inappropriate',
  created_at timestamptz not null default now()
);

-- ───────── Progression Academy ─────────
create table if not exists public.lesson_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_slug text not null,
  score int not null default 0,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_slug)
);

-- ───────── Challenges de départ ─────────
insert into public.challenges (slug, category, title, description, emoji) values
 ('histoire-30-secondes','Vidéo','Une histoire, 30 secondes','Raconte une histoire positive en trois plans maximum, filmée avec ton téléphone. Publie la vidéo.','🎬'),
 ('mon-affiche-ideale','Design','Mon affiche idéale','Crée une affiche pour un événement qui rassemble les jeunes de ton quartier, puis publie-la en photo.','🎨'),
 ('beaute-du-quotidien','Photo','La beauté du quotidien','Capture un détail de ton environnement et explique dans le texte pourquoi il compte pour toi.','📸'),
 ('invente-une-solution','Idée','Invente une solution','Propose une petite idée concrète pour améliorer la vie des élèves ou de ton quartier. Texte, photo ou son.','💡'),
 ('ma-voix-mon-son','Musique','Ma voix, mon son','Enregistre 30 secondes de chant, de rap, de slam ou de percussions et partage ton son.','🎤')
on conflict (slug) do nothing;
