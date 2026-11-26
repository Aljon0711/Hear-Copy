-- Hear. database schema for Supabase
-- Run once in a new project: Dashboard → SQL Editor → paste → Run.
-- This file is not connected to the app. The demo still uses browser storage.
--
-- Account codes (stored without spaces):
--   Employee  EMP-001
--   HR        HR-001
--   Approver  APV-001
--   Admin     ADM-001
-- Approver 1 is always APV-001, Approver 2 is always APV-002, and so on.
-- The number is only a label. It is not a two-step approval chain.
-- The reporter picks one approver for that report.
--
-- Passwords stay in Supabase Auth. These tables never store a password.
-- HR and approver invites land with must_change_password = true.
-- The first Auth user with no invite becomes the system admin (ADM-001).
-- Create that admin before inviting anyone.
--
-- Employee sign-up fields are not final. Auth user metadata read today:
--   full_name, department
-- Add columns later when the sign-up form is decided.
--
-- Each account can keep one e-signature image and reuse it later.
-- Replacing that image does not change a signature already placed on a case.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Codes
-- ---------------------------------------------------------------------------

create sequence public.employee_code_seq;
create sequence public.hr_code_seq;
create sequence public.approver_code_seq;
create sequence public.admin_code_seq;

create table public.case_code_counters (
  year int primary key,
  last_value int not null
);

create function public.format_code(prefix text, n bigint)
returns text
language sql
immutable
as $$
  select prefix || '-' || lpad(n::text, 3, '0');
$$;

create function public.next_case_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  y int := extract(year from now())::int;
  n int;
begin
  insert into public.case_code_counters as c (year, last_value)
  values (y, 1)
  on conflict (year) do update
    set last_value = c.last_value + 1
  returning last_value into n;

  return 'WB-' || y::text || '-' || lpad(n::text, 4, '0');
end;
$$;

-- ---------------------------------------------------------------------------
-- Accounts
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  public_code text not null unique,
  role text not null check (role in ('admin', 'hr', 'employee', 'approver')),
  full_name text not null check (char_length(trim(full_name)) between 2 and 100),
  department text check (department is null or char_length(trim(department)) between 1 and 100),
  approver_number int check (approver_number is null or approver_number > 0),
  status text not null default 'active' check (status in ('active', 'disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (role = 'approver' and approver_number is not null)
    or (role <> 'approver' and approver_number is null)
  )
);

create unique index profiles_approver_number_key
  on public.profiles (approver_number)
  where approver_number is not null;

comment on table public.profiles is
  'Workplace accounts. public_code is the visible id (EMP-001, HR-001, APV-001, ADM-001).';
comment on column public.profiles.approver_number is
  'Assigned when HR adds an approver. 1 = Approver 1 = APV-001. Not an approval chain.';

create table public.profile_private (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  email text not null unique,
  must_change_password boolean not null default false,
  password_changed_at timestamptz,
  updated_at timestamptz not null default now()
);

comment on column public.profile_private.must_change_password is
  'True after an HR or approver invite until they set their own password.';

create table public.saved_signatures (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  image bytea not null,
  content_type text not null check (content_type in ('image/png', 'image/jpeg', 'image/webp')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (octet_length(image) between 32 and 512000)
);

comment on table public.saved_signatures is
  'One reusable e-signature per account. Only that account can read it.';

create table public.account_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  full_name text not null check (char_length(trim(full_name)) between 2 and 100),
  role text not null check (role in ('hr', 'approver')),
  department text,
  public_code text not null,
  approver_number int,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid references public.profiles (id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  accepted_user_id uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  check (
    (role = 'approver' and approver_number is not null)
    or (role = 'hr' and approver_number is null)
  ),
  check (email = lower(email))
);

create unique index account_invites_one_pending_email
  on public.account_invites (email)
  where status = 'pending';

create unique index account_invites_public_code_key
  on public.account_invites (public_code);

create unique index account_invites_approver_number_key
  on public.account_invites (approver_number)
  where approver_number is not null;

comment on table public.account_invites is
  'Admin invites HR. HR invites approvers. The number is reserved here, before the email is accepted.';

-- ---------------------------------------------------------------------------
-- Reports, documents, chat
-- ---------------------------------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  reporter_id uuid not null references public.profiles (id),
  accused_id uuid not null references public.profiles (id),
  assigned_approver_id uuid not null references public.profiles (id),
  category text not null check (char_length(trim(category)) between 1 and 80),
  subcategory text not null check (char_length(trim(subcategory)) between 1 and 80),
  incident_date date not null,
  incident_location text not null check (char_length(trim(incident_location)) between 1 and 200),
  description text not null check (char_length(description) between 10 and 2000),
  anonymous boolean not null default true,
  status text not null default 'Pending Approval' check (status in (
    'Pending Approval',
    'Under Investigation',
    'NTE Issued',
    'Explanation Received',
    'Closed',
    'Rejected'
  )),
  report_reviewed_at timestamptz,
  explanation_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (reporter_id <> accused_id),
  check (assigned_approver_id <> reporter_id),
  check (assigned_approver_id <> accused_id)
);

comment on column public.reports.assigned_approver_id is
  'The approver the reporter picked. Only this approver can approve the report and its NTE or NOD.';

create index reports_reporter_id_idx on public.reports (reporter_id);
create index reports_accused_id_idx on public.reports (accused_id);
create index reports_assigned_approver_id_idx on public.reports (assigned_approver_id);
create index reports_status_idx on public.reports (status);

create table public.case_documents (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.reports (id) on delete cascade,
  kind text not null check (kind in ('NTE', 'Explanation', 'NOD')),
  body text not null check (char_length(body) between 5 and 2000),
  author_id uuid not null references public.profiles (id),
  status text not null check (status in ('pending', 'approved', 'rejected')),
  penalty text check (penalty is null or penalty in (
    'Cleared — no violation',
    'Verbal warning',
    'Written warning',
    'Suspension',
    'Termination'
  )),
  created_at timestamptz not null default now(),
  check (kind = 'NOD' or penalty is null),
  check (kind <> 'NOD' or penalty is not null)
);

create unique index one_explanation_per_case
  on public.case_documents (case_id)
  where kind = 'Explanation';

create index case_documents_case_id_idx on public.case_documents (case_id);

create table public.case_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.reports (id) on delete cascade,
  body text not null,
  actor_id uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index case_events_case_id_idx on public.case_events (case_id, created_at);

create table public.case_participants (
  case_id uuid not null references public.reports (id) on delete cascade,
  profile_id uuid not null references public.profiles (id),
  added_by uuid references public.profiles (id),
  added_at timestamptz not null default now(),
  primary key (case_id, profile_id)
);

create table public.case_messages (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.reports (id) on delete cascade,
  channel text not null check (channel in ('reporter_hr', 'group')),
  author_id uuid not null references public.profiles (id),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index case_messages_case_id_idx on public.case_messages (case_id, channel, created_at);

-- ---------------------------------------------------------------------------
-- Account triggers
-- ---------------------------------------------------------------------------

create function public.assign_profile_code()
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
    new.public_code := public.format_code('APV', n);
  elsif new.role = 'admin' then
    n := nextval('public.admin_code_seq');
    new.public_code := public.format_code('ADM', n);
  else
    raise exception 'Unknown role';
  end if;

  return new;
end;
$$;

create trigger profiles_assign_code
  before insert on public.profiles
  for each row execute function public.assign_profile_code();

create function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch
  before update on public.profiles
  for each row execute function public.touch_updated_at();

create trigger profile_private_touch
  before update on public.profile_private
  for each row execute function public.touch_updated_at();

create trigger saved_signatures_touch
  before update on public.saved_signatures
  for each row execute function public.touch_updated_at();

create trigger reports_touch
  before update on public.reports
  for each row execute function public.touch_updated_at();

create function public.protect_profile_fields()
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
    or new.id is distinct from old.id
  then
    raise exception 'This account field cannot be changed here';
  end if;

  return new;
end;
$$;

create trigger profiles_protect
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

create function public.protect_private_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.email is distinct from old.email or new.profile_id is distinct from old.profile_id then
    raise exception 'Email cannot be changed here';
  end if;

  if old.must_change_password = false and new.must_change_password = true then
    raise exception 'Password reset has to be started by an invite';
  end if;

  return new;
end;
$$;

create trigger profile_private_protect
  before update on public.profile_private
  for each row execute function public.protect_private_fields();

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  inv public.account_invites%rowtype;
  assigned_role text;
  assigned_name text;
  assigned_dept text;
begin
  perform pg_advisory_xact_lock(481516234);

  select * into inv
  from public.account_invites
  where email = lower(new.email)
    and status = 'pending'
  order by created_at
  limit 1
  for update;

  if found then
    if inv.expires_at < now() then
      update public.account_invites set status = 'expired' where id = inv.id;
      raise exception 'This invite has expired. Ask for a new one.';
    end if;

    insert into public.profiles (
      id, role, full_name, department, approver_number, public_code, status
    ) values (
      new.id,
      inv.role,
      inv.full_name,
      coalesce(inv.department, case inv.role when 'hr' then 'Human Resources' when 'approver' then 'Approvals' else null end),
      inv.approver_number,
      inv.public_code,
      'active'
    );

    insert into public.profile_private (profile_id, email, must_change_password)
    values (new.id, lower(new.email), true);

    update public.account_invites
    set status = 'accepted', accepted_at = now(), accepted_user_id = new.id
    where id = inv.id;
    return new;
  end if;

  if not exists (select 1 from public.profiles where role = 'admin') then
    assigned_role := 'admin';
  else
    assigned_role := 'employee';
  end if;

  assigned_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if assigned_name is null or char_length(assigned_name) < 2 then
    assigned_name := left(split_part(new.email, '@', 1), 100);
  end if;
  if char_length(assigned_name) < 2 then
    assigned_name := 'New user';
  end if;

  assigned_dept := nullif(trim(coalesce(new.raw_user_meta_data ->> 'department', '')), '');

  insert into public.profiles (id, role, full_name, department, status)
  values (new.id, assigned_role, assigned_name, assigned_dept, 'active');

  insert into public.profile_private (profile_id, email, must_change_password)
  values (new.id, lower(new.email), false);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.sync_auth_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.profile_private
    set email = lower(new.email)
    where profile_id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.sync_auth_email();

-- ---------------------------------------------------------------------------
-- Access helpers
-- ---------------------------------------------------------------------------

create function public.is_hr()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'hr' and status = 'active'
  );
$$;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active'
  );
$$;

create function public.password_ready()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profile_private
    where profile_id = auth.uid() and must_change_password = false
  );
$$;

create function public.assert_ready()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in required';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and status = 'active') then
    raise exception 'This account is not active';
  end if;
  if not public.password_ready() then
    raise exception 'Change your password before continuing';
  end if;
end;
$$;

create function public.can_file()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and status = 'active'
      and role in ('employee', 'hr', 'approver')
  );
$$;

create function public.log_case_event(p_case_id uuid, p_body text, p_actor uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.case_events (case_id, body, actor_id)
  values (p_case_id, p_body, p_actor);
end;
$$;

create function public.is_group_participant(p_case_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.case_participants
    where case_id = p_case_id and profile_id = auth.uid()
  );
$$;

create function public.can_view_case(p_case_id uuid)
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

create function public.can_read_document(p_document_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.case_documents d
    join public.reports r on r.id = d.case_id
    where d.id = p_document_id
      and public.can_view_case(r.id)
      and (
        public.is_hr()
        or r.assigned_approver_id = auth.uid()
        or d.author_id = auth.uid()
        or (
          d.status = 'approved'
          and (
            r.accused_id is distinct from auth.uid()
            or d.kind <> 'Explanation'
            or d.author_id = auth.uid()
          )
        )
      )
  );
$$;

create function public.can_read_message(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.case_messages m
    where m.id = p_message_id
      and public.password_ready()
      and (
        (
          m.channel = 'reporter_hr'
          and (
            public.is_hr()
            or exists (
              select 1 from public.reports r
              where r.id = m.case_id and r.reporter_id = auth.uid()
            )
          )
        )
        or (
          m.channel = 'group'
          and exists (
            select 1 from public.case_participants p
            where p.case_id = m.case_id and p.profile_id = auth.uid()
          )
        )
      )
  );
$$;

-- ---------------------------------------------------------------------------
-- Invites
-- Next approver number is reserved when HR sends the invite.
-- ---------------------------------------------------------------------------

create function public.invite_hr(p_full_name text, p_email text)
returns public.account_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(p_full_name);
  v_email text := lower(trim(p_email));
  v_code text;
  v_row public.account_invites;
begin
  if auth.role() is distinct from 'service_role' then
    if not public.is_admin() or not public.password_ready() then
      raise exception 'Only a system admin can invite HR';
    end if;
  end if;

  if not exists (select 1 from public.profiles where role = 'admin') then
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

  v_code := public.format_code('HR', nextval('public.hr_code_seq'));

  insert into public.account_invites (email, full_name, role, department, public_code, invited_by)
  values (v_email, v_name, 'hr', 'Human Resources', v_code, auth.uid())
  returning * into v_row;

  return v_row;
end;
$$;

create function public.invite_approver(p_full_name text, p_email text)
returns public.account_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(p_full_name);
  v_email text := lower(trim(p_email));
  v_number bigint;
  v_row public.account_invites;
begin
  if auth.role() is distinct from 'service_role' then
    if not public.is_hr() or not public.password_ready() then
      raise exception 'Only HR can add an approver';
    end if;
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

  v_number := nextval('public.approver_code_seq');

  insert into public.account_invites (
    email, full_name, role, department, public_code, approver_number, invited_by
  ) values (
    v_email,
    v_name,
    'approver',
    'Approvals',
    public.format_code('APV', v_number),
    v_number,
    auth.uid()
  )
  returning * into v_row;

  return v_row;
end;
$$;

create function public.revoke_invite(p_invite_id uuid)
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
  end if;

  update public.account_invites
  set status = 'revoked'
  where id = p_invite_id
  returning * into v_row;

  return v_row;
end;
$$;

create function public.complete_password_setup()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in required';
  end if;

  update public.profile_private
  set must_change_password = false,
      password_changed_at = now()
  where profile_id = auth.uid()
    and must_change_password = true;

  if not found then
    raise exception 'Password change is not required';
  end if;
end;
$$;

create function public.save_signature(p_image bytea, p_content_type text)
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

create function public.my_signature()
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

create function public.clear_signature()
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

-- ---------------------------------------------------------------------------
-- Reporting
-- ---------------------------------------------------------------------------

create function public.file_report(
  p_accused_id uuid,
  p_assigned_approver_id uuid,
  p_category text,
  p_subcategory text,
  p_incident_date date,
  p_incident_location text,
  p_description text,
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
  v_row public.reports;
begin
  perform public.assert_ready();

  if not public.can_file() then
    raise exception 'Your role cannot file a report';
  end if;
  if p_accused_id = auth.uid() then
    raise exception 'You cannot report yourself';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = p_accused_id
      and status = 'active'
      and role in ('employee', 'hr', 'approver')
  ) then
    raise exception 'Choose a person you can report';
  end if;
  if not exists (
    select 1
    from public.profiles p
    join public.profile_private pv on pv.profile_id = p.id
    where p.id = p_assigned_approver_id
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
  if p_incident_date is null or char_length(v_location) < 1 or char_length(v_location) > 200 then
    raise exception 'Enter the incident date and location';
  end if;
  if char_length(v_description) < 10 or char_length(v_description) > 2000 then
    raise exception 'Describe what happened in 10 to 2000 characters';
  end if;

  insert into public.reports (
    code, reporter_id, accused_id, assigned_approver_id,
    category, subcategory, incident_date, incident_location,
    description, anonymous, status
  ) values (
    public.next_case_code(),
    auth.uid(),
    p_accused_id,
    p_assigned_approver_id,
    v_category,
    v_subcategory,
    p_incident_date,
    v_location,
    v_description,
    coalesce(p_anonymous, true),
    'Pending Approval'
  )
  returning * into v_row;

  perform public.log_case_event(v_row.id, 'Report filed', auth.uid());
  return v_row;
end;
$$;

create function public.approve_report(p_case_id uuid, p_accept boolean)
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
  set status = case when p_accept then 'Under Investigation' else 'Rejected' end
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

create function public.mark_report_reviewed(p_case_id uuid)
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
  if not found or v_row.status <> 'Under Investigation' or v_row.report_reviewed_at is not null then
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

create function public.mark_explanation_reviewed(p_case_id uuid)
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
  if not found or v_row.status <> 'Explanation Received' or v_row.explanation_reviewed_at is not null then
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

create function public.draft_notice(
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
    if v_row.status <> 'Under Investigation' or v_row.report_reviewed_at is null then
      raise exception 'Review the report before drafting an NTE';
    end if;
    if p_penalty is not null then
      raise exception 'An NTE does not have a penalty';
    end if;
  else
    if v_row.status <> 'Explanation Received' or v_row.explanation_reviewed_at is null then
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

create function public.decide_notice(p_document_id uuid, p_accept boolean)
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
  if p_accept and v_doc.kind = 'NTE' and v_row.status <> 'Under Investigation' then
    raise exception 'This notice can no longer be approved';
  end if;
  if p_accept and v_doc.kind = 'NOD' and v_row.status <> 'Explanation Received' then
    raise exception 'This notice can no longer be approved';
  end if;

  if p_accept and v_doc.kind = 'NTE' then
    v_next_status := 'NTE Issued';
  elsif p_accept and v_doc.kind = 'NOD' then
    v_next_status := 'Closed';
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

create function public.submit_explanation(p_case_id uuid, p_body text)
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
  if not found or v_row.accused_id <> auth.uid() or v_row.status <> 'NTE Issued' then
    raise exception 'You cannot submit an explanation for this report';
  end if;
  if exists (select 1 from public.case_documents where case_id = p_case_id and kind = 'Explanation') then
    raise exception 'An explanation was already submitted';
  end if;

  insert into public.case_documents (case_id, kind, body, author_id, status)
  values (p_case_id, 'Explanation', v_body, auth.uid(), 'approved')
  returning * into v_doc;

  update public.reports
  set status = 'Explanation Received'
  where id = p_case_id;

  perform public.log_case_event(p_case_id, 'Explanation submitted', auth.uid());
  return v_doc;
end;
$$;

-- ---------------------------------------------------------------------------
-- Chat
-- ---------------------------------------------------------------------------

create function public.add_chat_participant(p_case_id uuid, p_profile_id uuid)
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
  if not found or v_row.status in ('Closed', 'Rejected') then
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

create function public.send_message(p_case_id uuid, p_channel text, p_body text)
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
  if not found or v_row.status in ('Closed', 'Rejected') then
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

-- ---------------------------------------------------------------------------
-- Lists
-- ---------------------------------------------------------------------------

create function public.approver_choices(p_accused_id uuid)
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
    and pv.must_change_password = false
    and p.id is distinct from auth.uid()
    and p.id is distinct from p_accused_id
  order by p.approver_number;
$$;

create function public.list_approver_accounts()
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
    order by 2;
end;
$$;

create function public.list_hr_invites()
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
    order by created_at desc;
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
  approver_number,
  case
    when role = 'approver' then 'Approver ' || approver_number::text || ' — ' || full_name
    else full_name || coalesce(' — ' || department, '')
  end as label
from public.profiles
where public.password_ready()
  and status = 'active'
  and role in ('employee', 'hr', 'approver')
  and id <> auth.uid();

comment on view public.reportable_people is
  'People who can be reported, including approvers. Admins and the signed-in user are left out.';

create view public.visible_reports
with (security_barrier = true, security_invoker = false) as
select
  r.id,
  r.code,
  r.category,
  r.subcategory,
  r.incident_date,
  r.incident_location,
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

comment on view public.visible_reports is
  'Case list for the signed-in user. The reported person does not see an anonymous reporter or the write-up.';

create view public.case_timeline
with (security_barrier = true, security_invoker = false) as
select
  e.id,
  e.case_id,
  e.body,
  e.created_at,
  case
    when r.anonymous
      and e.actor_id = r.reporter_id
      and not public.is_hr()
      and r.reporter_id is distinct from auth.uid()
      and r.assigned_approver_id is distinct from auth.uid()
    then null
    else e.actor_id
  end as actor_id
from public.case_events e
join public.reports r on r.id = e.case_id
where public.can_view_case(r.id);

-- ---------------------------------------------------------------------------
-- Row security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.account_invites enable row level security;
alter table public.reports enable row level security;
alter table public.case_documents enable row level security;
alter table public.case_events enable row level security;
alter table public.case_participants enable row level security;
alter table public.case_messages enable row level security;
alter table public.case_code_counters enable row level security;
alter table public.saved_signatures enable row level security;

create policy profiles_select on public.profiles
  for select to authenticated
  using (status = 'active' or id = auth.uid() or public.is_hr() or public.is_admin());

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid() and public.password_ready())
  with check (id = auth.uid());

create policy profile_private_select on public.profile_private
  for select to authenticated
  using (profile_id = auth.uid() or public.is_hr() or public.is_admin());

create policy saved_signatures_select on public.saved_signatures
  for select to authenticated
  using (profile_id = auth.uid() and public.password_ready());

create policy invites_select on public.account_invites
  for select to authenticated
  using (
    (role = 'hr' and public.is_admin())
    or (role = 'approver' and (public.is_hr() or public.is_admin()))
  );

create policy reports_select on public.reports
  for select to authenticated
  using (
    public.password_ready()
    and (
      public.is_hr()
      or reporter_id = auth.uid()
      or assigned_approver_id = auth.uid()
    )
  );

create policy documents_select on public.case_documents
  for select to authenticated
  using (public.can_read_document(id));

create policy events_select on public.case_events
  for select to authenticated
  using (
    public.password_ready()
    and exists (
      select 1 from public.reports r
      where r.id = case_id
        and (
          public.is_hr()
          or r.reporter_id = auth.uid()
          or r.assigned_approver_id = auth.uid()
        )
    )
  );

create policy participants_select on public.case_participants
  for select to authenticated
  using (
    public.password_ready()
    and (
      public.is_hr()
      or profile_id = auth.uid()
      or public.is_group_participant(case_id)
    )
  );

create policy messages_select on public.case_messages
  for select to authenticated
  using (public.can_read_message(id));

-- Writes go through the functions above. Authenticated users can read only.

revoke all on all tables in schema public from anon, authenticated;
grant select on
  public.profiles,
  public.profile_private,
  public.account_invites,
  public.reports,
  public.case_documents,
  public.case_events,
  public.case_participants,
  public.case_messages,
  public.saved_signatures
to authenticated;

grant select on public.reportable_people, public.visible_reports, public.case_timeline to authenticated;

revoke all on all sequences in schema public from anon, authenticated, public;

do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
  loop
    execute format('revoke all on function %s from public, anon', r.signature);
    execute format('grant execute on function %s to authenticated', r.signature);
  end loop;
end;
$$;

revoke all on function public.log_case_event(uuid, text, uuid) from authenticated;
revoke all on function public.next_case_code() from authenticated;
revoke all on function public.format_code(text, bigint) from authenticated;
revoke all on function public.assign_profile_code() from authenticated;
revoke all on function public.handle_new_user() from authenticated;
revoke all on function public.sync_auth_email() from authenticated;
revoke all on function public.protect_profile_fields() from authenticated;
revoke all on function public.protect_private_fields() from authenticated;
revoke all on function public.touch_updated_at() from authenticated;
