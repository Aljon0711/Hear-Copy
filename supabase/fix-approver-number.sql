-- Run this once in the Supabase SQL Editor.
-- Add approver skips a number that is already used, including an approver
-- inserted by hand. Do not run schema.sql again.

create or replace function public.invite_approver(p_full_name text, p_email text)
returns public.account_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(p_full_name);
  v_email text := lower(trim(p_email));
  v_org uuid;
  v_number bigint;
  v_row public.account_invites;
begin
  if auth.role() is distinct from 'service_role' then
    if not public.is_hr() or not public.password_ready() then
      raise exception 'Only HR can add an approver';
    end if;
  end if;

  select organization_id into v_org from public.profiles where id = auth.uid();
  if v_org is null then
    raise exception 'HR account is missing an organization';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'Enter the approver''s full name';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid work email';
  end if;
  if exists (select 1 from public.profile_private where email = v_email)
    or exists (select 1 from public.account_invites where email = v_email and status = 'pending')
  then
    raise exception 'That email already has an account or a pending invite';
  end if;

  loop
    v_number := nextval('public.approver_code_seq');
    exit when not exists (
      select 1
      from public.profiles
      where approver_number = v_number
         or public_code = public.format_code('APR', v_number)
      union all
      select 1
      from public.account_invites
      where approver_number = v_number
         or public_code = public.format_code('APR', v_number)
    );
  end loop;

  insert into public.account_invites (
    organization_id, email, full_name, role, department, invite_code, public_code, approver_number, invited_by
  ) values (
    v_org,
    v_email,
    v_name,
    'approver',
    null,
    public.next_invite_code('approver'),
    public.format_code('APR', v_number),
    v_number,
    auth.uid()
  )
  returning * into v_row;

  insert into public.audit_logs (organization_id, actor_id, action)
  values (v_org, auth.uid(), 'Invited ' || v_name || ' as Approver ' || v_number::text);

  return v_row;
end;
$$;

grant execute on function public.invite_approver(text, text) to authenticated;
grant execute on function public.list_approver_accounts() to authenticated;
