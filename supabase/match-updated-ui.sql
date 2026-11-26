-- Upgrade an existing Hear database to the updated UI.
-- Run this once in the Supabase SQL editor if schema.sql was already applied.
-- Do not run schema.sql again, and do not run this file on a brand-new project.
-- A new project should run schema.sql once instead.
--
-- Existing rows are kept. Approver codes APV-001 become APR-001.
-- Case statuses move onto the words used in the HR workspace.

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  created_at timestamptz not null default now()
);

create table if not exists public.tracking_code_counters (
  year int primary key,
  last_value int not null
);

create sequence if not exists public.invite_code_seq;

alter table public.profiles add column if not exists organization_id uuid references public.organizations (id);
alter table public.profiles add column if not exists position text;

alter table public.profile_private add column if not exists email_notifications boolean not null default true;
alter table public.profile_private add column if not exists in_app_notifications boolean not null default true;

alter table public.account_invites add column if not exists organization_id uuid references public.organizations (id);
alter table public.account_invites add column if not exists invite_code text;

alter table public.reports add column if not exists organization_id uuid references public.organizations (id);
alter table public.reports add column if not exists tracking_code text;
alter table public.reports add column if not exists verification_token text;
alter table public.reports add column if not exists subject text;
alter table public.reports add column if not exists department text;
alter table public.reports add column if not exists incident_end_date date;
alter table public.reports add column if not exists persons_involved text;
alter table public.reports add column if not exists source_of_knowledge text;
alter table public.reports add column if not exists assigned_hr_id uuid references public.profiles (id);
alter table public.reports add column if not exists investigator_id uuid references public.profiles (id);
alter table public.reports add column if not exists conflict_hr_id uuid references public.profiles (id);
alter table public.reports add column if not exists rejection_remarks text;
alter table public.reports add column if not exists forwarded_to text;
alter table public.reports add column if not exists handoff_status text;
alter table public.reports add column if not exists final_summary text;

insert into public.organizations (name)
select 'Workspace'
where not exists (select 1 from public.organizations);

update public.profiles
set organization_id = (select id from public.organizations order by created_at limit 1)
where organization_id is null;

update public.account_invites
set organization_id = (select id from public.organizations order by created_at limit 1)
where organization_id is null;

update public.profiles
set public_code = regexp_replace(public_code, '^APV-', 'APR-')
where public_code like 'APV-%';

update public.account_invites
set public_code = regexp_replace(public_code, '^APV-', 'APR-')
where public_code like 'APV-%';

update public.profiles set status = 'inactive' where status = 'disabled';

update public.account_invites
set invite_code = 'LEGACY-' || upper(substr(id::text, 1, 8))
where invite_code is null;

update public.reports
set organization_id = (
  select p.organization_id from public.profiles p where p.id = reports.reporter_id
)
where organization_id is null;

update public.reports
set
  department = coalesce(department, 'Unassigned'),
  persons_involved = coalesce(persons_involved, 'Not recorded'),
  source_of_knowledge = coalesce(source_of_knowledge, 'Not recorded'),
  tracking_code = coalesce(tracking_code, 'HEAR-LEGACY-' || upper(substr(id::text, 1, 8))),
  verification_token = coalesce(verification_token, upper(substr(md5(id::text), 1, 10))),
  status = case status
    when 'Under Investigation' then 'In review'
    when 'Explanation Received' then 'In review'
    when 'Closed' then 'Resolved'
    when 'Rejected' then 'Needs attention'
    else status
  end;

alter table public.profiles alter column organization_id set not null;
alter table public.account_invites alter column organization_id set not null;
alter table public.account_invites alter column invite_code set not null;
alter table public.reports alter column organization_id set not null;
alter table public.reports alter column department set not null;
alter table public.reports alter column persons_involved set not null;
alter table public.reports alter column source_of_knowledge set not null;
alter table public.reports alter column tracking_code set not null;
alter table public.reports alter column verification_token set not null;

alter table public.profiles drop constraint if exists profiles_status_check;
alter table public.profiles add constraint profiles_status_check check (status in ('active', 'inactive'));
alter table public.profiles drop constraint if exists profiles_position_check;
alter table public.profiles add constraint profiles_position_check
  check (position is null or char_length(trim(position)) between 1 and 80);

alter table public.account_invites drop constraint if exists account_invites_role_check;
alter table public.account_invites add constraint account_invites_role_check
  check (role in ('employee', 'hr', 'approver'));
alter table public.account_invites drop constraint if exists account_invites_check;
alter table public.account_invites add constraint account_invites_check check (
  (role = 'approver' and approver_number is not null)
  or (role in ('hr', 'employee') and approver_number is null)
);

alter table public.reports drop constraint if exists reports_status_check;
alter table public.reports add constraint reports_status_check check (status in (
  'Pending Approval',
  'In review',
  'NTE Issued',
  'Awaiting response',
  'Needs attention',
  'Resolved'
));
alter table public.reports drop constraint if exists reports_handoff_status_check;
alter table public.reports add constraint reports_handoff_status_check check (
  handoff_status is null
  or handoff_status in ('Awaiting acknowledgment', 'Acknowledged')
);
alter table public.reports drop constraint if exists reports_incident_end_date_check;
alter table public.reports add constraint reports_incident_end_date_check
  check (incident_end_date is null or incident_end_date >= incident_date);

create unique index if not exists account_invites_invite_code_key on public.account_invites (invite_code);
create unique index if not exists reports_tracking_code_key on public.reports (tracking_code);
create index if not exists profiles_organization_id_idx on public.profiles (organization_id);
create index if not exists reports_organization_id_idx on public.reports (organization_id);

create table if not exists public.positions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  label text not null check (char_length(trim(label)) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (organization_id, label)
);

create table if not exists public.reference_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind text not null check (kind in ('category', 'subcategory', 'department', 'location', 'source')),
  label text not null check (char_length(trim(label)) between 1 and 80),
  parent_id uuid references public.reference_items (id),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (organization_id, kind, label)
);

create table if not exists public.organization_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  kind text not null check (kind in ('code_of_conduct', 'sanction_table')),
  title text not null,
  body text not null default '',
  updated_at timestamptz not null default now(),
  unique (organization_id, kind)
);

insert into public.organization_documents (organization_id, kind, title)
select o.id, d.kind, d.title
from public.organizations o
cross join (
  values
    ('code_of_conduct', 'Code of Conduct'),
    ('sanction_table', 'Sanction Table')
) as d(kind, title)
on conflict (organization_id, kind) do nothing;

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_id uuid references public.profiles (id),
  action text not null check (char_length(action) between 1 and 300),
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_organization_id_idx
  on public.audit_logs (organization_id, created_at desc);

create table if not exists public.case_evidence (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.reports (id) on delete cascade,
  file_name text not null check (char_length(trim(file_name)) between 1 and 200),
  content_type text not null check (content_type in ('application/pdf', 'image/png', 'image/jpeg', 'image/webp')),
  file_bytes bytea not null,
  uploaded_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  check (octet_length(file_bytes) between 1 and 5242880)
);

create index if not exists case_evidence_case_id_idx on public.case_evidence (case_id);

drop function if exists public.file_report(uuid, uuid, text, text, date, text, text, boolean);
drop function if exists public.invite_hr(text, text);
drop function if exists public.invite_approver(text, text);
drop function if exists public.revoke_invite(uuid);
drop function if exists public.approve_report(uuid, boolean);
drop function if exists public.mark_report_reviewed(uuid);
drop function if exists public.mark_explanation_reviewed(uuid);

drop view if exists public.visible_reports;
drop view if exists public.reportable_people;

-- Replaced functions and views

create or replace function public.next_tracking_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  y int := extract(year from now())::int;
  n int;
begin
  insert into public.tracking_code_counters as c (year, last_value)
  values (y, 1)
  on conflict (year) do update
    set last_value = c.last_value + 1
  returning last_value into n;

  return 'HEAR-' || y::text || '-' || lpad(n::text, 4, '0');
end;
$$;


create or replace function public.next_invite_code(p_role text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  prefix text;
begin
  prefix := case p_role
    when 'hr' then 'HR-INV-'
    when 'approver' then 'APR-INV-'
    else 'EMP-INV-'
  end;
  return prefix || extract(year from now())::text || '-' || lpad(nextval('public.invite_code_seq')::text, 3, '0');
end;
$$;


create or replace function public.assign_profile_code()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  n bigint;
begin
  if new.public_code is not null then
    if new.role = 'approver' and new.approver_number is null then
      raise exception 'Approver accounts need an approver number';
    end if;
    return new;
  end if;

  if new.role = 'employee' then
    n := nextval('public.employee_code_seq');
    new.public_code := public.format_code('EMP', n);
  elsif new.role = 'hr' then
    n := nextval('public.hr_code_seq');
    new.public_code := public.format_code('HR', n);
  elsif new.role = 'approver' then
    if new.approver_number is null then
      n := nextval('public.approver_code_seq');
      new.approver_number := n;
    else
      n := new.approver_number;
    end if;
    new.public_code := public.format_code('APR', n);
  elsif new.role = 'admin' then
    n := nextval('public.admin_code_seq');
    new.public_code := public.format_code('ADM', n);
  else
    raise exception 'Unknown role';
  end if;

  return new;
end;
$$;


create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.role is distinct from old.role
    or new.public_code is distinct from old.public_code
    or new.approver_number is distinct from old.approver_number
    or new.status is distinct from old.status
    or new.organization_id is distinct from old.organization_id
    or new.id is distinct from old.id
  then
    raise exception 'This account field cannot be changed here';
  end if;

  return new;
end;
$$;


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


create or replace function public.can_view_case(p_case_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.password_ready() and exists (
    select 1
    from public.reports r
    where r.id = p_case_id
      and r.organization_id = (select organization_id from public.profiles where id = auth.uid())
      and (
        public.is_hr()
        or r.reporter_id = auth.uid()
        or r.assigned_approver_id = auth.uid()
        or public.is_group_participant(r.id)
        or (
          r.accused_id = auth.uid()
          and exists (
            select 1 from public.case_documents d
            where d.case_id = r.id
              and d.status = 'approved'
              and d.kind in ('NTE', 'NOD')
          )
        )
      )
  );
$$;


create or replace function public.invite_hr(p_full_name text, p_email text)
returns public.account_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(p_full_name);
  v_email text := lower(trim(p_email));
  v_org uuid;
  v_row public.account_invites;
begin
  if auth.role() is distinct from 'service_role' then
    if not public.is_admin() or not public.password_ready() then
      raise exception 'Only a system admin can invite HR';
    end if;
  end if;

  select organization_id into v_org from public.profiles where id = auth.uid();
  if v_org is null then
    raise exception 'Create the system admin account before inviting HR';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'Enter the HR officer''s full name';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid work email';
  end if;
  if exists (select 1 from public.profile_private where email = v_email)
    or exists (select 1 from public.account_invites where email = v_email and status = 'pending')
  then
    raise exception 'That email already has an account or a pending invite';
  end if;

  insert into public.account_invites (
    organization_id, email, full_name, role, department, invite_code, public_code, invited_by
  ) values (
    v_org,
    v_email,
    v_name,
    'hr',
    null,
    public.next_invite_code('hr'),
    public.format_code('HR', nextval('public.hr_code_seq')),
    auth.uid()
  )
  returning * into v_row;

  insert into public.audit_logs (organization_id, actor_id, action)
  values (v_org, auth.uid(), 'Invited ' || v_name || ' as HR');

  return v_row;
end;
$$;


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


create or replace function public.invite_member(
  p_full_name text,
  p_email text,
  p_role text,
  p_department text default null
)
returns public.account_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(p_full_name);
  v_email text := lower(trim(p_email));
  v_department text := nullif(trim(coalesce(p_department, '')), '');
  v_org uuid;
  v_caller_role text;
  v_number bigint;
  v_code text;
  v_row public.account_invites;
begin
  if auth.role() is distinct from 'service_role' then
    perform public.assert_ready();
  end if;

  select organization_id, role into v_org, v_caller_role
  from public.profiles
  where id = auth.uid() and status = 'active';

  if v_org is null then
    raise exception 'Sign in with an organization account first';
  end if;
  if p_role not in ('employee', 'hr', 'approver') then
    raise exception 'Choose Employee, HR, or Approver';
  end if;
  if v_caller_role = 'admin' and p_role = 'approver' then
    raise exception 'HR invites approvers';
  end if;
  if v_caller_role = 'hr' and p_role not in ('employee', 'hr', 'approver') then
    raise exception 'HR can invite an employee, HR, or approver';
  end if;
  if v_caller_role not in ('admin', 'hr') and auth.role() is distinct from 'service_role' then
    raise exception 'Only an admin or HR can invite a member';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'Enter the member''s full name';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Enter a valid work email';
  end if;
  if exists (select 1 from public.profile_private where email = v_email)
    or exists (select 1 from public.account_invites where email = v_email and status = 'pending')
  then
    raise exception 'That email already has an account or a pending invite';
  end if;

  if p_role = 'approver' then
    v_number := nextval('public.approver_code_seq');
    v_code := public.format_code('APR', v_number);
  elsif p_role = 'hr' then
    v_code := public.format_code('HR', nextval('public.hr_code_seq'));
  else
    v_code := public.format_code('EMP', nextval('public.employee_code_seq'));
  end if;

  insert into public.account_invites (
    organization_id, email, full_name, role, department, invite_code, public_code, approver_number, invited_by
  ) values (
    v_org,
    v_email,
    v_name,
    p_role,
    v_department,
    public.next_invite_code(p_role),
    v_code,
    v_number,
    auth.uid()
  )
  returning * into v_row;

  insert into public.audit_logs (organization_id, actor_id, action)
  values (v_org, auth.uid(), 'Invited ' || v_name || ' as ' || p_role);

  return v_row;
end;
$$;


create or replace function public.revoke_invite(p_invite_id uuid)
returns public.account_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.account_invites;
begin
  select * into v_row from public.account_invites where id = p_invite_id for update;
  if not found then
    raise exception 'Invite not found';
  end if;
  if v_row.status <> 'pending' then
    raise exception 'Only a pending invite can be revoked';
  end if;

  if auth.role() is distinct from 'service_role' then
    if v_row.role = 'hr' and (not public.is_admin() or not public.password_ready()) then
      raise exception 'Only a system admin can revoke an HR invite';
    end if;
    if v_row.role = 'approver' and (not public.is_hr() or not public.password_ready()) then
      raise exception 'Only HR can revoke an approver invite';
    end if;
    if v_row.role = 'employee' and not (
      (public.is_hr() or public.is_admin()) and public.password_ready()
    ) then
      raise exception 'Only HR or an admin can revoke an employee invite';
    end if;
  end if;

  update public.account_invites
  set status = 'revoked'
  where id = p_invite_id
  returning * into v_row;

  return v_row;
end;
$$;


create or replace function public.file_report(
  p_accused_id uuid,
  p_assigned_approver_id uuid,
  p_category text,
  p_subcategory text,
  p_incident_date date,
  p_incident_location text,
  p_description text,
  p_department text,
  p_persons_involved text,
  p_source_of_knowledge text,
  p_incident_end_date date default null,
  p_subject text default null,
  p_anonymous boolean default true
)
returns public.reports
language plpgsql
security definer
set search_path = public
as $$
declare
  v_description text := trim(p_description);
  v_location text := trim(p_incident_location);
  v_category text := trim(p_category);
  v_subcategory text := trim(p_subcategory);
  v_department text := trim(p_department);
  v_persons text := trim(p_persons_involved);
  v_source text := trim(p_source_of_knowledge);
  v_subject text := nullif(trim(coalesce(p_subject, '')), '');
  v_org uuid;
  v_row public.reports;
begin
  perform public.assert_ready();

  select organization_id into v_org from public.profiles where id = auth.uid();
  if not public.can_file() or v_org is null then
    raise exception 'Your role cannot file a report';
  end if;
  if p_accused_id = auth.uid() then
    raise exception 'You cannot report yourself';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = p_accused_id
      and organization_id = v_org
      and status = 'active'
      and role in ('employee', 'hr', 'approver', 'admin')
  ) then
    raise exception 'Choose a person you can report';
  end if;
  if not exists (
    select 1
    from public.profiles p
    join public.profile_private pv on pv.profile_id = p.id
    where p.id = p_assigned_approver_id
      and p.organization_id = v_org
      and p.role = 'approver'
      and p.status = 'active'
      and pv.must_change_password = false
      and p.id <> auth.uid()
      and p.id <> p_accused_id
  ) then
    raise exception 'Choose an approver who can review this report';
  end if;
  if char_length(v_category) < 1 or char_length(v_subcategory) < 1 then
    raise exception 'Choose a category and subcategory';
  end if;
  if char_length(v_department) < 1 or char_length(v_department) > 100 then
    raise exception 'Choose a department';
  end if;
  if p_incident_date is null or char_length(v_location) < 1 or char_length(v_location) > 200 then
    raise exception 'Enter the incident date and location';
  end if;
  if p_incident_end_date is not null and p_incident_end_date < p_incident_date then
    raise exception 'The incident end date cannot be before the start date';
  end if;
  if char_length(v_persons) < 1 or char_length(v_source) < 1 then
    raise exception 'Enter the people involved and how you learned about it';
  end if;
  if char_length(v_description) < 10 or char_length(v_description) > 2000 then
    raise exception 'Describe what happened in 10 to 2000 characters';
  end if;

  insert into public.reports (
    organization_id, code, tracking_code, verification_token, subject,
    reporter_id, accused_id, assigned_approver_id,
    category, subcategory, department, incident_date, incident_end_date,
    incident_location, persons_involved, source_of_knowledge,
    description, anonymous, status
  ) values (
    v_org,
    public.next_case_code(),
    public.next_tracking_code(),
    upper(substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 10)),
    coalesce(v_subject, v_category),
    auth.uid(),
    p_accused_id,
    p_assigned_approver_id,
    v_category,
    v_subcategory,
    v_department,
    p_incident_date,
    p_incident_end_date,
    v_location,
    v_persons,
    v_source,
    v_description,
    coalesce(p_anonymous, true),
    'Pending Approval'
  )
  returning * into v_row;

  perform public.log_case_event(v_row.id, 'Report filed', auth.uid());
  insert into public.audit_logs (organization_id, actor_id, action)
  values (v_org, auth.uid(), 'Filed report ' || v_row.code);
  return v_row;
end;
$$;


create or replace function public.approve_report(p_case_id uuid, p_accept boolean)
returns public.reports
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.reports;
begin
  perform public.assert_ready();

  select * into v_row from public.reports where id = p_case_id for update;
  if not found then
    raise exception 'Report not found';
  end if;
  if v_row.assigned_approver_id <> auth.uid() then
    raise exception 'This report is assigned to another approver';
  end if;
  if v_row.status <> 'Pending Approval' then
    raise exception 'This report is not waiting for approval';
  end if;
  if v_row.reporter_id = auth.uid() or v_row.accused_id = auth.uid() then
    raise exception 'You cannot decide your own report or a report against you';
  end if;

  update public.reports
  set status = case when p_accept then 'In review' else 'Needs attention' end,
      rejection_remarks = case when p_accept then null else coalesce(rejection_remarks, 'Report was not approved') end
  where id = p_case_id
  returning * into v_row;

  perform public.log_case_event(
    p_case_id,
    case when p_accept then 'Report approved' else 'Report rejected' end,
    auth.uid()
  );
  return v_row;
end;
$$;


create or replace function public.mark_report_reviewed(p_case_id uuid)
returns public.reports
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.reports;
begin
  perform public.assert_ready();
  if not public.is_hr() then
    raise exception 'Only HR can review a report';
  end if;

  select * into v_row from public.reports where id = p_case_id for update;
  if not found or v_row.status <> 'In review' or v_row.report_reviewed_at is not null then
    raise exception 'This report is not ready for HR review';
  end if;

  update public.reports
  set report_reviewed_at = now()
  where id = p_case_id
  returning * into v_row;

  perform public.log_case_event(p_case_id, 'Report reviewed by HR', auth.uid());
  return v_row;
end;
$$;


create or replace function public.mark_explanation_reviewed(p_case_id uuid)
returns public.reports
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.reports;
begin
  perform public.assert_ready();
  if not public.is_hr() then
    raise exception 'Only HR can review an explanation';
  end if;

  select * into v_row from public.reports where id = p_case_id for update;
  if not found or v_row.status <> 'In review' or v_row.explanation_reviewed_at is not null then
    raise exception 'This explanation is not ready for HR review';
  end if;

  update public.reports
  set explanation_reviewed_at = now()
  where id = p_case_id
  returning * into v_row;

  perform public.log_case_event(p_case_id, 'Explanation reviewed by HR', auth.uid());
  return v_row;
end;
$$;


create or replace function public.draft_notice(
  p_case_id uuid,
  p_kind text,
  p_body text,
  p_penalty text default null
)
returns public.case_documents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.reports;
  v_doc public.case_documents;
  v_body text := trim(p_body);
begin
  perform public.assert_ready();
  if not public.is_hr() then
    raise exception 'Only HR can draft a notice';
  end if;
  if p_kind not in ('NTE', 'NOD') then
    raise exception 'Choose NTE or NOD';
  end if;
  if char_length(v_body) < 5 then
    raise exception 'Write the notice first';
  end if;

  select * into v_row from public.reports where id = p_case_id for update;
  if not found then
    raise exception 'Report not found';
  end if;
  if exists (select 1 from public.case_documents where case_id = p_case_id and status = 'pending') then
    raise exception 'A notice is already waiting for the approver';
  end if;

  if p_kind = 'NTE' then
    if v_row.status <> 'In review' or v_row.report_reviewed_at is null then
      raise exception 'Review the report before drafting an NTE';
    end if;
    if p_penalty is not null then
      raise exception 'An NTE does not have a penalty';
    end if;
  else
    if v_row.status <> 'In review' or v_row.explanation_reviewed_at is null then
      raise exception 'Review the explanation before drafting an NOD';
    end if;
    if not exists (
      select 1 from public.case_documents
      where case_id = p_case_id and kind = 'Explanation' and status = 'approved'
    ) then
      raise exception 'An approved explanation is required before an NOD';
    end if;
    if p_penalty is null or p_penalty not in (
      'Cleared — no violation',
      'Verbal warning',
      'Written warning',
      'Suspension',
      'Termination'
    ) then
      raise exception 'Choose a decision for the NOD';
    end if;
  end if;

  insert into public.case_documents (case_id, kind, body, author_id, status, penalty)
  values (p_case_id, p_kind, v_body, auth.uid(), 'pending', p_penalty)
  returning * into v_doc;

  perform public.log_case_event(p_case_id, p_kind || ' drafted — awaiting approval', auth.uid());
  return v_doc;
end;
$$;


create or replace function public.decide_notice(p_document_id uuid, p_accept boolean)
returns public.case_documents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_doc public.case_documents;
  v_row public.reports;
  v_next_status text;
begin
  perform public.assert_ready();

  select * into v_doc from public.case_documents where id = p_document_id for update;
  if not found or v_doc.status <> 'pending' or v_doc.kind not in ('NTE', 'NOD') then
    raise exception 'This notice is not waiting for approval';
  end if;

  select * into v_row from public.reports where id = v_doc.case_id for update;
  if v_row.assigned_approver_id <> auth.uid()
    or v_row.reporter_id = auth.uid()
    or v_row.accused_id = auth.uid()
  then
    raise exception 'You cannot decide this notice';
  end if;
  if p_accept and v_doc.kind = 'NTE' and v_row.status <> 'In review' then
    raise exception 'This notice can no longer be approved';
  end if;
  if p_accept and v_doc.kind = 'NOD' and v_row.status <> 'In review' then
    raise exception 'This notice can no longer be approved';
  end if;

  if p_accept and v_doc.kind = 'NTE' then
    v_next_status := 'NTE Issued';
  elsif p_accept and v_doc.kind = 'NOD' then
    v_next_status := 'Resolved';
  else
    v_next_status := v_row.status;
  end if;

  update public.case_documents
  set status = case when p_accept then 'approved' else 'rejected' end
  where id = p_document_id
  returning * into v_doc;

  update public.reports
  set status = v_next_status
  where id = v_row.id;

  perform public.log_case_event(
    v_row.id,
    v_doc.kind || case when p_accept then ' approved and issued' else ' rejected' end,
    auth.uid()
  );
  return v_doc;
end;
$$;


create or replace function public.submit_explanation(p_case_id uuid, p_body text)
returns public.case_documents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.reports;
  v_doc public.case_documents;
  v_body text := trim(p_body);
begin
  perform public.assert_ready();
  if char_length(v_body) < 5 then
    raise exception 'Write your explanation first';
  end if;

  select * into v_row from public.reports where id = p_case_id for update;
  if not found or v_row.accused_id <> auth.uid() or v_row.status not in ('NTE Issued', 'Awaiting response') then
    raise exception 'You cannot submit an explanation for this report';
  end if;
  if exists (select 1 from public.case_documents where case_id = p_case_id and kind = 'Explanation') then
    raise exception 'An explanation was already submitted';
  end if;

  insert into public.case_documents (case_id, kind, body, author_id, status)
  values (p_case_id, 'Explanation', v_body, auth.uid(), 'approved')
  returning * into v_doc;

  update public.reports
  set status = 'In review'
  where id = p_case_id;

  perform public.log_case_event(p_case_id, 'Explanation submitted', auth.uid());
  return v_doc;
end;
$$;


create or replace function public.add_chat_participant(p_case_id uuid, p_profile_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.reports;
  v_candidate public.profiles;
  v_opened boolean;
begin
  perform public.assert_ready();
  if not public.is_hr() then
    raise exception 'Only HR can add a person to the case chat';
  end if;

  select * into v_row from public.reports where id = p_case_id for update;
  if not found or v_row.status = 'Resolved' then
    raise exception 'This case is not open for chat';
  end if;

  select * into v_candidate from public.profiles where id = p_profile_id and status = 'active';
  if not found then
    raise exception 'Choose a person to add';
  end if;
  if v_row.anonymous and v_candidate.id = v_row.reporter_id then
    raise exception 'An anonymous reporter stays out of the group chat';
  end if;
  if not (
    v_candidate.role in ('employee', 'hr')
    or v_candidate.id = v_row.accused_id
    or v_candidate.id = v_row.reporter_id
  ) then
    raise exception 'That person cannot be added to this chat';
  end if;
  if exists (
    select 1 from public.case_participants
    where case_id = p_case_id and profile_id = v_candidate.id
  ) then
    raise exception 'That person is already in the chat';
  end if;

  v_opened := not exists (select 1 from public.case_participants where case_id = p_case_id);

  insert into public.case_participants (case_id, profile_id, added_by)
  values (p_case_id, auth.uid(), auth.uid())
  on conflict do nothing;

  if not v_row.anonymous then
    insert into public.case_participants (case_id, profile_id, added_by)
    values (p_case_id, v_row.reporter_id, auth.uid())
    on conflict do nothing;
  end if;

  insert into public.case_participants (case_id, profile_id, added_by)
  values (p_case_id, v_candidate.id, auth.uid())
  on conflict do nothing;

  perform public.log_case_event(
    p_case_id,
    case when v_opened then 'Case group chat opened by HR' else 'HR added a case chat participant' end,
    auth.uid()
  );
end;
$$;


create or replace function public.send_message(p_case_id uuid, p_channel text, p_body text)
returns public.case_messages
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.reports;
  v_body text := trim(p_body);
  v_message public.case_messages;
begin
  perform public.assert_ready();
  if p_channel not in ('reporter_hr', 'group') then
    raise exception 'Unknown chat';
  end if;
  if char_length(v_body) < 1 or char_length(v_body) > 2000 then
    raise exception 'Enter a message';
  end if;

  select * into v_row from public.reports where id = p_case_id;
  if not found or v_row.status = 'Resolved' then
    raise exception 'This case is closed';
  end if;

  if p_channel = 'reporter_hr' then
    if not public.is_hr() and v_row.reporter_id is distinct from auth.uid() then
      raise exception 'This conversation is only for the reporter and HR';
    end if;
  elsif not exists (
    select 1 from public.case_participants
    where case_id = p_case_id and profile_id = auth.uid()
  ) then
    raise exception 'You are not a chat participant';
  end if;

  insert into public.case_messages (case_id, channel, author_id, body)
  values (p_case_id, p_channel, auth.uid(), v_body)
  returning * into v_message;

  return v_message;
end;
$$;


create or replace function public.approver_choices(p_accused_id uuid)
returns table (
  id uuid,
  public_code text,
  approver_number int,
  full_name text,
  label text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.public_code,
    p.approver_number,
    p.full_name,
    'Approver ' || p.approver_number::text || ' — ' || p.full_name as label
  from public.profiles p
  join public.profile_private pv on pv.profile_id = p.id
  where public.password_ready()
    and p.role = 'approver'
    and p.status = 'active'
    and p.organization_id = (select organization_id from public.profiles where id = auth.uid())
    and pv.must_change_password = false
    and p.id is distinct from auth.uid()
    and p.id is distinct from p_accused_id
  order by p.approver_number;
$$;


create or replace function public.list_approver_accounts()
returns table (
  public_code text,
  approver_number int,
  full_name text,
  email text,
  state text,
  must_change_password boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.role() is distinct from 'service_role'
    and (not public.password_ready() or (not public.is_hr() and not public.is_admin()))
  then
    raise exception 'Only HR can view approver accounts';
  end if;

  return query
    select
      p.public_code,
      p.approver_number,
      p.full_name,
      pv.email,
      p.status,
      pv.must_change_password
    from public.profiles p
    join public.profile_private pv on pv.profile_id = p.id
    where p.role = 'approver'
      and p.organization_id = (select organization_id from public.profiles where id = auth.uid())
    union all
    select
      i.public_code,
      i.approver_number,
      i.full_name,
      i.email,
      i.status,
      true
    from public.account_invites i
    where i.role = 'approver'
      and i.status = 'pending'
      and i.organization_id = (select organization_id from public.profiles where id = auth.uid())
    order by 2;
end;
$$;


create or replace function public.list_hr_invites()
returns setof public.account_invites
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.role() is distinct from 'service_role' and (not public.is_admin() or not public.password_ready()) then
    raise exception 'Only a system admin can view HR invites';
  end if;

  return query
    select *
    from public.account_invites
    where role = 'hr'
      and organization_id = (select organization_id from public.profiles where id = auth.uid())
    order by created_at desc;
end;
$$;


create or replace function public.add_case_evidence(
  p_case_id uuid,
  p_file_name text,
  p_content_type text,
  p_file_bytes bytea
)
returns public.case_evidence
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.reports;
  v_file public.case_evidence;
  v_name text := trim(p_file_name);
begin
  perform public.assert_ready();
  if not public.can_view_case(p_case_id) then
    raise exception 'You cannot add evidence to this case';
  end if;

  select * into v_row from public.reports where id = p_case_id;
  if v_row.reporter_id <> auth.uid() and not public.is_hr() then
    raise exception 'Only the reporter or HR can attach evidence';
  end if;
  if p_content_type not in ('application/pdf', 'image/png', 'image/jpeg', 'image/webp') then
    raise exception 'Attach a PDF or an image';
  end if;
  if p_file_bytes is null or octet_length(p_file_bytes) < 1 or octet_length(p_file_bytes) > 5242880 then
    raise exception 'Each file must be 5 MB or smaller';
  end if;
  if char_length(v_name) < 1 then
    raise exception 'The file needs a name';
  end if;

  insert into public.case_evidence (case_id, file_name, content_type, file_bytes, uploaded_by)
  values (p_case_id, v_name, p_content_type, p_file_bytes, auth.uid())
  returning * into v_file;

  perform public.log_case_event(p_case_id, 'Evidence added', auth.uid());
  return v_file;
end;
$$;


create or replace function public.track_case(p_code text, p_token text)
returns table (status text, summary text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  select r.status into v_status
  from public.reports r
  where upper(r.tracking_code) = upper(trim(p_code))
    and upper(r.verification_token) = upper(trim(p_token));

  if not found then
    return;
  end if;

  status := v_status;
  summary := case v_status
    when 'Pending Approval' then 'Case received and waiting for approval'
    when 'In review' then 'Case received and in review'
    when 'NTE Issued' then 'A notice was issued'
    when 'Awaiting response' then 'Waiting for a response'
    when 'Needs attention' then 'This case needs attention'
    else 'This case is resolved'
  end;
  return next;
end;
$$;


create or replace function public.assign_position(p_profile_id uuid, p_position text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_label text := nullif(trim(coalesce(p_position, '')), '');
begin
  perform public.assert_ready();
  if not public.is_hr() and not public.is_admin() then
    raise exception 'Only HR can assign a position';
  end if;
  select organization_id into v_org from public.profiles where id = auth.uid();
  if v_label is not null and lower(v_label) <> 'unassigned' then
    if not exists (
      select 1 from public.positions
      where organization_id = v_org and label = v_label
    ) then
      raise exception 'Create that position first';
    end if;
  else
    v_label := null;
  end if;

  update public.profiles
  set position = v_label
  where id = p_profile_id
    and organization_id = v_org;

  if not found then
    raise exception 'That member is not in your organization';
  end if;
end;
$$;


create or replace function public.create_position(p_label text)
returns public.positions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_label text := trim(p_label);
  v_row public.positions;
begin
  perform public.assert_ready();
  if not public.is_hr() and not public.is_admin() then
    raise exception 'Only HR can create a position';
  end if;
  select organization_id into v_org from public.profiles where id = auth.uid();
  insert into public.positions (organization_id, label)
  values (v_org, v_label)
  returning * into v_row;
  return v_row;
end;
$$;


create or replace function public.save_reference_item(
  p_kind text,
  p_label text,
  p_parent_id uuid default null,
  p_active boolean default true
)
returns public.reference_items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_label text := trim(p_label);
  v_row public.reference_items;
begin
  perform public.assert_ready();
  if not public.is_admin() then
    raise exception 'Only a system admin can edit reference data';
  end if;
  if p_kind not in ('category', 'subcategory', 'department', 'location', 'source') then
    raise exception 'Choose a reference list';
  end if;
  select organization_id into v_org from public.profiles where id = auth.uid();
  if p_kind = 'subcategory' and p_parent_id is not null and not exists (
    select 1 from public.reference_items
    where id = p_parent_id and organization_id = v_org and kind = 'category'
  ) then
    raise exception 'A subcategory belongs to a category';
  end if;

  insert into public.reference_items (organization_id, kind, label, parent_id, active)
  values (v_org, p_kind, v_label, p_parent_id, coalesce(p_active, true))
  on conflict (organization_id, kind, label) do update
    set parent_id = excluded.parent_id,
        active = excluded.active
  returning * into v_row;
  return v_row;
end;
$$;


create or replace function public.save_organization_document(p_kind text, p_title text, p_body text)
returns public.organization_documents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_row public.organization_documents;
begin
  perform public.assert_ready();
  if not public.is_admin() and not public.is_hr() then
    raise exception 'Only HR or an admin can edit this document';
  end if;
  if p_kind not in ('code_of_conduct', 'sanction_table') then
    raise exception 'Choose Code of Conduct or Sanction Table';
  end if;
  select organization_id into v_org from public.profiles where id = auth.uid();
  insert into public.organization_documents (organization_id, kind, title, body)
  values (v_org, p_kind, trim(p_title), coalesce(p_body, ''))
  on conflict (organization_id, kind) do update
    set title = excluded.title,
        body = excluded.body
  returning * into v_row;
  return v_row;
end;
$$;

create view public.reportable_people
with (security_invoker = true) as
select
  id,
  public_code,
  role,
  full_name,
  department,
  position,
  approver_number,
  case
    when role = 'approver' then 'Approver ' || approver_number::text || ' — ' || full_name
    else full_name || coalesce(' — ' || department, '')
  end as label
from public.profiles
where public.password_ready()
  and status = 'active'
  and role in ('employee', 'hr', 'approver', 'admin')
  and organization_id = (select organization_id from public.profiles where id = auth.uid())
  and id <> auth.uid();

create view public.visible_reports
with (security_barrier = true, security_invoker = false) as
select
  r.id,
  r.organization_id,
  r.code,
  r.tracking_code,
  case
    when r.reporter_id = auth.uid()
      or public.is_hr()
      or r.assigned_approver_id = auth.uid()
    then r.verification_token
    else null
  end as verification_token,
  r.subject,
  r.category,
  r.subcategory,
  r.department,
  r.incident_date,
  r.incident_end_date,
  r.incident_location,
  r.persons_involved,
  r.source_of_knowledge,
  r.assigned_hr_id,
  r.investigator_id,
  r.rejection_remarks,
  r.handoff_status,
  r.final_summary,
  case
    when r.accused_id = auth.uid()
      and not public.is_hr()
      and r.assigned_approver_id is distinct from auth.uid()
    then null
    else r.description
  end as description,
  r.anonymous,
  case
    when r.anonymous
      and (
        public.is_hr()
        or r.reporter_id = auth.uid()
        or r.assigned_approver_id = auth.uid()
      )
    then r.reporter_id
    when r.anonymous then null
    else r.reporter_id
  end as reporter_id,
  r.accused_id,
  r.assigned_approver_id,
  r.status,
  r.report_reviewed_at,
  r.explanation_reviewed_at,
  r.created_at,
  r.updated_at
from public.reports r
where public.can_view_case(r.id);



drop trigger if exists organization_documents_touch on public.organization_documents;
create trigger organization_documents_touch
  before update on public.organization_documents
  for each row execute function public.touch_updated_at();

alter table public.organizations enable row level security;
alter table public.positions enable row level security;
alter table public.reference_items enable row level security;
alter table public.organization_documents enable row level security;
alter table public.audit_logs enable row level security;
alter table public.case_evidence enable row level security;
alter table public.tracking_code_counters enable row level security;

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

drop policy if exists organizations_select on public.organizations;
create policy organizations_select on public.organizations
  for select to authenticated
  using (id = public.current_organization_id());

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

drop policy if exists invites_select on public.account_invites;
create policy invites_select on public.account_invites
  for select to authenticated
  using (
    organization_id = (select organization_id from public.profiles where id = auth.uid())
    and (
      (role = 'hr' and public.is_admin())
      or (role in ('approver', 'employee') and (public.is_hr() or public.is_admin()))
      or (role = 'hr' and public.is_hr())
    )
  );

drop policy if exists reports_select on public.reports;
create policy reports_select on public.reports
  for select to authenticated
  using (
    public.password_ready()
    and organization_id = (select organization_id from public.profiles where id = auth.uid())
    and (
      public.is_hr()
      or reporter_id = auth.uid()
      or assigned_approver_id = auth.uid()
    )
  );

drop policy if exists positions_select on public.positions;
create policy positions_select on public.positions
  for select to authenticated
  using (organization_id = (select organization_id from public.profiles where id = auth.uid()));

drop policy if exists reference_items_select on public.reference_items;
create policy reference_items_select on public.reference_items
  for select to authenticated
  using (organization_id = (select organization_id from public.profiles where id = auth.uid()));

drop policy if exists organization_documents_select on public.organization_documents;
create policy organization_documents_select on public.organization_documents
  for select to authenticated
  using (organization_id = (select organization_id from public.profiles where id = auth.uid()));

drop policy if exists audit_logs_select on public.audit_logs;
create policy audit_logs_select on public.audit_logs
  for select to authenticated
  using (
    public.is_admin()
    and organization_id = (select organization_id from public.profiles where id = auth.uid())
  );

drop policy if exists case_evidence_select on public.case_evidence;
create policy case_evidence_select on public.case_evidence
  for select to authenticated
  using (
    public.can_view_case(case_id)
    and (
      uploaded_by = auth.uid()
      or public.is_hr()
      or exists (
        select 1 from public.reports r
        where r.id = case_id and r.assigned_approver_id = auth.uid()
      )
    )
  );

grant select on
  public.organizations,
  public.positions,
  public.reference_items,
  public.organization_documents,
  public.audit_logs,
  public.case_evidence,
  public.reportable_people,
  public.visible_reports
to authenticated;

revoke all on function public.file_report(uuid, uuid, text, text, date, text, text, text, text, text, date, text, boolean) from public, anon;
revoke all on function public.invite_hr(text, text) from public, anon;
revoke all on function public.invite_approver(text, text) from public, anon;
revoke all on function public.revoke_invite(uuid) from public, anon;
revoke all on function public.approve_report(uuid, boolean) from public, anon;
revoke all on function public.mark_report_reviewed(uuid) from public, anon;
revoke all on function public.mark_explanation_reviewed(uuid) from public, anon;
revoke all on function public.next_tracking_code() from public, anon, authenticated;
revoke all on function public.next_invite_code(text) from public, anon, authenticated;
revoke all on function public.invite_member(text, text, text, text) from public, anon;
revoke all on function public.add_case_evidence(uuid, text, text, bytea) from public, anon;
revoke all on function public.assign_position(uuid, text) from public, anon;
revoke all on function public.create_position(text) from public, anon;
revoke all on function public.save_reference_item(text, text, uuid, boolean) from public, anon;
revoke all on function public.save_organization_document(text, text, text) from public, anon;
revoke all on function public.track_case(text, text) from public;

grant execute on function public.file_report(uuid, uuid, text, text, date, text, text, text, text, text, date, text, boolean) to authenticated;
grant execute on function public.invite_hr(text, text) to authenticated;
grant execute on function public.invite_approver(text, text) to authenticated;
grant execute on function public.revoke_invite(uuid) to authenticated;
grant execute on function public.approve_report(uuid, boolean) to authenticated;
grant execute on function public.mark_report_reviewed(uuid) to authenticated;
grant execute on function public.mark_explanation_reviewed(uuid) to authenticated;
grant execute on function public.invite_member(text, text, text, text) to authenticated;
grant execute on function public.add_case_evidence(uuid, text, text, bytea) to authenticated;
grant execute on function public.assign_position(uuid, text) to authenticated;
grant execute on function public.create_position(text) to authenticated;
grant execute on function public.save_reference_item(text, text, uuid, boolean) to authenticated;
grant execute on function public.save_organization_document(text, text, text) to authenticated;
grant execute on function public.track_case(text, text) to anon, authenticated;

grant execute on function public.handle_new_user() to supabase_auth_admin;
grant execute on function public.sync_auth_email() to supabase_auth_admin;
