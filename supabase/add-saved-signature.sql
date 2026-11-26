-- Add reusable e-signature storage to a Hear. database that already ran schema.sql.
-- Run once in the Supabase SQL Editor. Do not run schema.sql again.
-- This is not connected to the app.

create table if not exists public.saved_signatures (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  image bytea not null,
  content_type text not null check (content_type in ('image/png', 'image/jpeg', 'image/webp')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (octet_length(image) between 32 and 512000)
);

comment on table public.saved_signatures is
  'One reusable e-signature per account. Only that account can read it.';

drop trigger if exists saved_signatures_touch on public.saved_signatures;
create trigger saved_signatures_touch
  before update on public.saved_signatures
  for each row execute function public.touch_updated_at();

create or replace function public.save_signature(p_image bytea, p_content_type text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_ready();
  if p_content_type not in ('image/png', 'image/jpeg', 'image/webp') then
    raise exception 'Use a PNG, JPEG, or WebP signature';
  end if;
  if p_image is null or octet_length(p_image) < 32 or octet_length(p_image) > 512000 then
    raise exception 'The signature image must be between 32 bytes and 500 KB';
  end if;

  insert into public.saved_signatures (profile_id, image, content_type)
  values (auth.uid(), p_image, p_content_type)
  on conflict (profile_id) do update
    set image = excluded.image,
        content_type = excluded.content_type;
end;
$$;

create or replace function public.my_signature()
returns table (image bytea, content_type text, updated_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.assert_ready();
  return query
    select s.image, s.content_type, s.updated_at
    from public.saved_signatures s
    where s.profile_id = auth.uid();
end;
$$;

create or replace function public.clear_signature()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_ready();
  delete from public.saved_signatures where profile_id = auth.uid();
end;
$$;

alter table public.saved_signatures enable row level security;

drop policy if exists saved_signatures_select on public.saved_signatures;
create policy saved_signatures_select on public.saved_signatures
  for select to authenticated
  using (profile_id = auth.uid() and public.password_ready());

revoke all on table public.saved_signatures from anon, authenticated;
grant select on table public.saved_signatures to authenticated;

revoke all on function public.save_signature(bytea, text) from public, anon;
revoke all on function public.my_signature() from public, anon;
revoke all on function public.clear_signature() from public, anon;
grant execute on function public.save_signature(bytea, text) to authenticated;
grant execute on function public.my_signature() to authenticated;
grant execute on function public.clear_signature() to authenticated;
