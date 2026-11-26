-- Run once in the Supabase SQL editor.
-- Replaces the sign-up trigger that failed with "Database error saving new user".
-- Do not run schema.sql again.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.account_invites%rowtype;
  assigned_name text;
  assigned_dept text;
  org_name text;
  org_id uuid;
  v_invite_code text;
begin
  perform pg_advisory_xact_lock(481516234);

  v_invite_code := nullif(upper(trim(coalesce(new.raw_user_meta_data ->> 'invite_code', ''))), '');

  select * into inv
  from public.account_invites
  where status = 'pending'
    and (
      (v_invite_code is not null and account_invites.invite_code = v_invite_code)
      or email = lower(new.email)
    )
  order by created_at
  limit 1
  for update;

  if found then
    if inv.expires_at < now() then
      update public.account_invites set status = 'expired' where id = inv.id;
      raise exception 'This invite has expired. Ask for a new one.';
    end if;

    assigned_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', inv.full_name)), '');
    if assigned_name is null or char_length(assigned_name) < 2 then
      assigned_name := inv.full_name;
    end if;
    assigned_dept := nullif(trim(coalesce(new.raw_user_meta_data ->> 'department', inv.department, '')), '');

    insert into public.profiles (
      id, organization_id, role, full_name, department, approver_number, public_code, status,
      position
    ) values (
      new.id,
      inv.organization_id,
      inv.role,
      assigned_name,
      assigned_dept,
      inv.approver_number,
      inv.public_code,
      'active',
      case when inv.role = 'approver' then 'Approver' else null end
    );

    insert into public.profile_private (profile_id, email, must_change_password)
    values (new.id, lower(new.email), false);

    update public.account_invites
    set status = 'accepted', accepted_at = now(), accepted_user_id = new.id
    where id = inv.id;
    return new;
  end if;

  org_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'organization_name', '')), '');
  if org_name is null or char_length(org_name) < 2 then
    raise exception 'Register an organization or join with an invitation.';
  end if;

  assigned_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if assigned_name is null or char_length(assigned_name) < 2 then
    assigned_name := left(split_part(new.email, '@', 1), 100);
  end if;
  if char_length(assigned_name) < 2 then
    assigned_name := 'New user';
  end if;

  insert into public.organizations (name) values (org_name) returning id into org_id;

  insert into public.profiles (id, organization_id, role, full_name, status)
  values (new.id, org_id, 'admin', assigned_name, 'active');

  insert into public.profile_private (profile_id, email, must_change_password)
  values (new.id, lower(new.email), false);

  insert into public.organization_documents (organization_id, kind, title)
  values
    (org_id, 'code_of_conduct', 'Code of Conduct'),
    (org_id, 'sanction_table', 'Sanction Table');

  return new;
end;
$$;

grant execute on function public.handle_new_user() to supabase_auth_admin;
grant execute on function public.sync_auth_email() to supabase_auth_admin;

create or replace function public.current_organization_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.profiles where id = auth.uid();
$$;

grant execute on function public.current_organization_id() to authenticated;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or (
      organization_id = public.current_organization_id()
      and (status = 'active' or public.is_hr() or public.is_admin())
    )
  );
