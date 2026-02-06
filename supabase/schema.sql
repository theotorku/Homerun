create extension if not exists "pgcrypto";

-- Core tables
create table if not exists families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  role text not null check (role in ('admin', 'member')),
  created_at timestamptz not null default now(),
  unique (family_id, user_id)
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  title text not null,
  description text,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  is_recurring boolean not null default false,
  recurrence_rule text,
  status text not null default 'pending' check (status in ('pending', 'completed')),
  created_by uuid default auth.uid() references auth.users on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists task_assignments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  assigned_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  unique (task_id, user_id)
);

create table if not exists activity_log (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  actor_id uuid references auth.users on delete set null,
  event_type text not null check (event_type in ('task_created', 'task_assigned', 'task_completed')),
  task_id uuid references tasks on delete set null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Performance Indexes
create index if not exists idx_tasks_family_id_status on tasks(family_id, status);
create index if not exists idx_tasks_due_date on tasks(due_date) where status = 'pending';
create index if not exists idx_task_assignments_task_id on task_assignments(task_id);
create index if not exists idx_task_assignments_user_id on task_assignments(user_id);
create index if not exists idx_activity_log_family_id on activity_log(family_id, created_at desc);

-- Helper functions
create or replace function is_family_member(target_family uuid)
returns boolean
language sql
stable
as $$
  select exists(
    select 1
    from family_members fm
    where fm.family_id = target_family
      and fm.user_id = auth.uid()
  );
$$;

create or replace function update_task_with_assignments(
  p_task_id uuid,
  p_title text default null,
  p_description text default null,
  p_priority text default null,
  p_due_date date default null,
  p_status text default null,
  p_assignee_ids uuid[] default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_family_id uuid;
begin
  -- Get family_id and verify permissions
  select family_id into v_family_id
  from tasks
  where id = p_task_id;

  if v_family_id is null then
    raise exception 'Task not found';
  end if;

  if not is_family_admin(v_family_id) then
    raise exception 'Insufficient permissions';
  end if;

  -- Start transaction (implicit in function)
  -- Update task fields if provided
  update tasks
  set
    title = coalesce(p_title, title),
    description = coalesce(p_description, description),
    priority = coalesce(p_priority, priority),
    due_date = coalesce(p_due_date, due_date),
    status = coalesce(p_status, status),
    completed_at = case
      when coalesce(p_status, status) = 'completed' and status != 'completed'
      then now()
      else completed_at
    end
  where id = p_task_id;

  -- Update assignments if provided
  if p_assignee_ids is not null then
    -- Delete old assignments
    delete from task_assignments
    where task_id = p_task_id;

    -- Insert new assignments
    insert into task_assignments (task_id, user_id, assigned_by)
    select p_task_id, unnest(p_assignee_ids), auth.uid();
  end if;
end;
$$;

grant execute on function update_task_with_assignments(uuid, text, text, text, date, text, uuid[]) to authenticated;

create or replace function is_family_admin(target_family uuid)
returns boolean
language sql
stable
as $$
  select exists(
    select 1
    from family_members fm
    where fm.family_id = target_family
      and fm.user_id = auth.uid()
      and fm.role = 'admin'
  );
$$;

create or replace function next_due_date(rule text, base_date date)
returns date
language plpgsql
as $$
declare
  rule_lower text := lower(coalesce(rule, ''));
  base_day date := coalesce(base_date, current_date);
  day_list text[];
  target_dows int[];
  candidate date;
  i int;
begin
  if rule_lower = 'daily' then
    return base_day + 1;
  elsif rule_lower = 'weekly' then
    return base_day + 7;
  elsif rule_lower like 'weekly:%' then
    day_list := string_to_array(split_part(rule_lower, ':', 2), ',');

    select array_agg(val)
    into target_dows
    from (
      select case trim(day)
        when 'mon' then 1
        when 'tue' then 2
        when 'wed' then 3
        when 'thu' then 4
        when 'fri' then 5
        when 'sat' then 6
        when 'sun' then 7
        else null
      end as val
      from unnest(day_list) as day
    ) mapped
    where val is not null;

    if target_dows is null then
      return base_day + 7;
    end if;

    for i in 1..14 loop
      candidate := base_day + i;
      if extract(isodow from candidate)::int = any(target_dows) then
        return candidate;
      end if;
    end loop;

    return base_day + 7;
  else
    return base_day + 1;
  end if;
end;
$$;

create or replace function handle_task_created()
returns trigger
language plpgsql
as $$
begin
  insert into activity_log (family_id, actor_id, event_type, task_id, metadata)
  values (new.family_id, new.created_by, 'task_created', new.id, jsonb_build_object('title', new.title));
  return new;
end;
$$;

create or replace function handle_task_assigned()
returns trigger
language plpgsql
as $$
begin
  insert into activity_log (family_id, actor_id, event_type, task_id, metadata)
  values (
    (select family_id from tasks where id = new.task_id),
    new.assigned_by,
    'task_assigned',
    new.task_id,
    jsonb_build_object('assignee', new.user_id)
  );
  return new;
end;
$$;

create or replace function handle_task_completion()
returns trigger
language plpgsql
as $$
declare
  next_due date;
  next_task_id uuid;
begin
  if new.status = 'completed' and old.status is distinct from new.status then
    insert into activity_log (family_id, actor_id, event_type, task_id, metadata)
    values (new.family_id, auth.uid(), 'task_completed', new.id, jsonb_build_object('title', new.title));

    if new.is_recurring then
      next_due := next_due_date(new.recurrence_rule, new.due_date);
      insert into tasks (
        family_id,
        title,
        description,
        priority,
        due_date,
        is_recurring,
        recurrence_rule,
        status,
        created_by
      )
      values (
        new.family_id,
        new.title,
        new.description,
        new.priority,
        next_due,
        new.is_recurring,
        new.recurrence_rule,
        'pending',
        new.created_by
      )
      returning id into next_task_id;

      insert into task_assignments (task_id, user_id, assigned_by)
      select next_task_id, user_id, new.created_by
      from task_assignments
      where task_id = new.id;
    end if;
  end if;

  return new;
end;
$$;

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into profiles (user_id, display_name)
  values (new.id, new.email);
  return new;
end;
$$;

-- Triggers
create trigger trg_task_created
after insert on tasks
for each row execute function handle_task_created();

create trigger trg_task_assigned
after insert on task_assignments
for each row execute function handle_task_assigned();

create trigger trg_task_completed
after update on tasks
for each row execute function handle_task_completion();

create trigger trg_handle_new_user
after insert on auth.users
for each row execute function handle_new_user();

-- Invite join RPC
create or replace function join_family_by_invite(invite_code_input text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_family_id uuid;
begin
  select id into target_family_id
  from families
  where invite_code = invite_code_input;

  if target_family_id is null then
    raise exception 'Invalid invite code';
  end if;

  insert into family_members (family_id, user_id, role)
  values (target_family_id, auth.uid(), 'member')
  on conflict (family_id, user_id) do nothing;
end;
$$;

grant execute on function join_family_by_invite(text) to authenticated;

-- Row Level Security
alter table families enable row level security;
alter table family_members enable row level security;
alter table tasks enable row level security;
alter table task_assignments enable row level security;
alter table activity_log enable row level security;
alter table profiles enable row level security;

-- Families policies
create policy "Families are viewable by members" on families
for select using (is_family_member(id));

create policy "Members can create families" on families
for insert with check (auth.role() = 'authenticated');

create policy "Admins can update families" on families
for update using (is_family_admin(id)) with check (is_family_admin(id));

create policy "Admins can delete families" on families
for delete using (is_family_admin(id));

-- Family members policies
create policy "Members can view family members" on family_members
for select using (is_family_member(family_id));

create policy "Admins can add members" on family_members
for insert with check (
  is_family_admin(family_id)
  or (
    role = 'admin'
    and user_id = auth.uid()
    and exists (
      select 1 from families f where f.id = family_id and f.created_by = auth.uid()
    )
  )
);

create policy "Admins can update members" on family_members
for update using (is_family_admin(family_id)) with check (is_family_admin(family_id));

create policy "Admins can remove members" on family_members
for delete using (is_family_admin(family_id));

-- Tasks policies
create policy "Members can view tasks" on tasks
for select using (is_family_member(family_id));

create policy "Members can create tasks" on tasks
for insert with check (is_family_member(family_id));

create policy "Admins can update tasks" on tasks
for update using (is_family_admin(family_id)) with check (is_family_admin(family_id));

create policy "Assignees can complete tasks" on tasks
for update
using (
  exists (
    select 1 from task_assignments ta where ta.task_id = id and ta.user_id = auth.uid()
  )
)
with check (status = 'completed');

create policy "Admins can delete tasks" on tasks
for delete using (is_family_admin(family_id));

-- Task assignments policies
create policy "Members can view task assignments" on task_assignments
for select using (
  exists (
    select 1 from tasks t where t.id = task_assignments.task_id and is_family_member(t.family_id)
  )
);

create policy "Admins can assign tasks" on task_assignments
for insert with check (
  exists (
    select 1 from tasks t where t.id = task_assignments.task_id and is_family_admin(t.family_id)
  )
);

create policy "Admins can remove assignments" on task_assignments
for delete using (
  exists (
    select 1 from tasks t where t.id = task_assignments.task_id and is_family_admin(t.family_id)
  )
);

-- Activity log policies
create policy "Members can view activity" on activity_log
for select using (is_family_member(family_id));

create policy "Members can insert activity" on activity_log
for insert with check (is_family_member(family_id));

-- Profiles policies
create policy "Profiles are viewable by authenticated users" on profiles
for select using (auth.role() = 'authenticated');

create policy "Users can update own profile" on profiles
for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Users can insert own profile" on profiles
for insert with check (user_id = auth.uid());
