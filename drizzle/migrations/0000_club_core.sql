
create type public.app_role as enum ('admin','coach','athlete','parent');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  requested_role public.app_role not null default 'athlete',
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'coach'));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin profile delete" on public.profiles for delete to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "roles read" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "roles admin write" on public.user_roles for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

-- prevent users from self-approving
create or replace function public.protect_profile_status() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(),'admin') and auth.uid() is not null then
    new.status := old.status;
    new.requested_role := old.requested_role;
  end if;
  return new;
end $$;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_profile_status();

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare first_user boolean; req text;
begin
  select not exists (select 1 from public.user_roles where role = 'admin') into first_user;
  req := coalesce(new.raw_user_meta_data->>'requested_role','athlete');
  if req not in ('coach','athlete','parent') then req := 'athlete'; end if;
  insert into public.profiles (id, full_name, email, requested_role, status)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email,
          case when first_user then 'admin' else req end::public.app_role,
          case when first_user then 'active' else 'pending' end);
  if first_user then insert into public.user_roles (user_id, role) values (new.id,'admin'); end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.coaches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  full_name text not null,
  email text, phone text,
  belt_rank text not null default 'Black Belt (1st Dan)',
  specialization text,
  qualifications text,
  years_experience int not null default 0,
  status text not null default 'active',
  created_at timestamptz not null default now()
);
create table public.parents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  full_name text not null,
  email text, phone text, address text,
  created_at timestamptz not null default now()
);
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  level text not null default 'Beginner',
  age_group text,
  coach_id uuid references public.coaches(id) on delete set null,
  monthly_fee numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);
create sequence public.athlete_no_seq start 1001;
create table public.athletes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  membership_no text not null unique default ('DKC-' || nextval('public.athlete_no_seq')),
  full_name text not null,
  date_of_birth date,
  gender text,
  email text, phone text,
  belt_rank text not null default 'White',
  program_id uuid references public.programs(id) on delete set null,
  coach_id uuid references public.coaches(id) on delete set null,
  parent_id uuid references public.parents(id) on delete set null,
  membership_status text not null default 'active',
  joined_on date not null default current_date,
  created_at timestamptz not null default now()
);
create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references public.programs(id) on delete cascade,
  coach_id uuid references public.coaches(id) on delete set null,
  title text not null,
  session_date date not null,
  start_time time not null,
  end_time time not null,
  location text not null default 'Main Dojo',
  status text not null default 'scheduled',
  notes text,
  created_at timestamptz not null default now()
);
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.training_sessions(id) on delete cascade,
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  status text not null default 'present',
  note text,
  recorded_by uuid,
  recorded_at timestamptz not null default now(),
  unique (session_id, athlete_id)
);
create table public.fee_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'monthly',
  amount numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);
create sequence public.receipt_no_seq start 5001;
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  fee_type_id uuid references public.fee_types(id) on delete set null,
  amount numeric(10,2) not null,
  status text not null default 'pending',
  method text not null default 'cash',
  due_date date,
  paid_on date,
  receipt_no text unique,
  note text,
  created_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['coaches','parents','programs','athletes','training_sessions','attendance','fee_types','payments'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "admin all %s" on public.%I for all to authenticated using (public.has_role(auth.uid(),''admin'')) with check (public.has_role(auth.uid(),''admin''))', t, t);
  end loop;
end $$;
grant usage on sequence public.athlete_no_seq, public.receipt_no_seq to authenticated;

create or replace function public.my_coach_id() returns uuid language sql stable security definer set search_path = public as $$ select id from public.coaches where user_id = auth.uid() $$;
create or replace function public.my_athlete_id() returns uuid language sql stable security definer set search_path = public as $$ select id from public.athletes where user_id = auth.uid() $$;
create or replace function public.my_parent_id() returns uuid language sql stable security definer set search_path = public as $$ select id from public.parents where user_id = auth.uid() $$;
create or replace function public.can_see_athlete(_athlete uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.athletes a where a.id = _athlete and (
    a.user_id = auth.uid()
    or (a.coach_id is not null and a.coach_id = public.my_coach_id())
    or (a.parent_id is not null and a.parent_id = public.my_parent_id())))
$$;

create policy "active users read coaches" on public.coaches for select to authenticated using (exists (select 1 from public.user_roles where user_id = auth.uid()));
create policy "coach updates self" on public.coaches for update to authenticated using (user_id = auth.uid());
create policy "parent reads self or coach" on public.parents for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'coach'));
create policy "parent updates self" on public.parents for update to authenticated using (user_id = auth.uid());
create policy "members read programs" on public.programs for select to authenticated using (exists (select 1 from public.user_roles where user_id = auth.uid()));
create policy "members read fee types" on public.fee_types for select to authenticated using (exists (select 1 from public.user_roles where user_id = auth.uid()));
create policy "scoped athlete read" on public.athletes for select to authenticated using (public.can_see_athlete(id));
create policy "coach updates assigned athlete" on public.athletes for update to authenticated using (coach_id = public.my_coach_id());
create policy "members read sessions" on public.training_sessions for select to authenticated using (exists (select 1 from public.user_roles where user_id = auth.uid()));
create policy "coach manages own sessions" on public.training_sessions for update to authenticated using (coach_id = public.my_coach_id());
create policy "scoped attendance read" on public.attendance for select to authenticated using (public.can_see_athlete(athlete_id));
create policy "coach records attendance" on public.attendance for insert to authenticated with check (exists (select 1 from public.training_sessions s where s.id = session_id and s.coach_id = public.my_coach_id()));
create policy "coach edits attendance" on public.attendance for update to authenticated using (exists (select 1 from public.training_sessions s where s.id = session_id and s.coach_id = public.my_coach_id()));
create policy "scoped payments read" on public.payments for select to authenticated using (
  exists (select 1 from public.athletes a where a.id = athlete_id and (a.user_id = auth.uid() or (a.parent_id is not null and a.parent_id = public.my_parent_id()))));

-- Seed data
insert into public.coaches (id, full_name, email, phone, belt_rank, specialization, qualifications, years_experience) values
('11111111-0000-0000-0000-000000000001','Sensei Jean Mugisha','jean@danketsu.club','+250 788 100 001','Black Belt (4th Dan)','Kata','WKF Certified Coach',15),
('11111111-0000-0000-0000-000000000002','Sensei Aline Uwase','aline@danketsu.club','+250 788 100 002','Black Belt (3rd Dan)','Kumite','National Team Coach',11),
('11111111-0000-0000-0000-000000000003','Sensei Eric Habimana','eric@danketsu.club','+250 788 100 003','Black Belt (2nd Dan)','Kids Program','Youth Instructor License',7);
insert into public.programs (id, name, description, level, age_group, coach_id, monthly_fee) values
('22222222-0000-0000-0000-000000000001','Little Dragons','Fundamentals and discipline for young children','Beginner','5-9','11111111-0000-0000-0000-000000000003',15000),
('22222222-0000-0000-0000-000000000002','Junior Kata','Traditional forms for juniors','Intermediate','10-15','11111111-0000-0000-0000-000000000001',20000),
('22222222-0000-0000-0000-000000000003','Competition Kumite','Sparring for competitive athletes','Advanced','14+','11111111-0000-0000-0000-000000000002',25000);
insert into public.parents (id, full_name, email, phone, address) values
('33333333-0000-0000-0000-000000000001','Grace Mukamana','grace@example.com','+250 788 200 001','Kigali, Kicukiro'),
('33333333-0000-0000-0000-000000000002','Patrick Nkurunziza','patrick@example.com','+250 788 200 002','Kigali, Gasabo');
insert into public.athletes (id, full_name, date_of_birth, gender, belt_rank, program_id, coach_id, parent_id) values
('44444444-0000-0000-0000-000000000001','Kevin Ishimwe','2017-03-12','Male','Yellow','22222222-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000003','33333333-0000-0000-0000-000000000001'),
('44444444-0000-0000-0000-000000000002','Diane Ishimwe','2012-07-01','Female','Orange','22222222-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000001'),
('44444444-0000-0000-0000-000000000003','Samuel Nkurunziza','2010-11-20','Male','Green','22222222-0000-0000-0000-000000000003','11111111-0000-0000-0000-000000000002','33333333-0000-0000-0000-000000000002'),
('44444444-0000-0000-0000-000000000004','Ange Uwimana','2009-02-14','Female','Blue','22222222-0000-0000-0000-000000000003','11111111-0000-0000-0000-000000000002',null),
('44444444-0000-0000-0000-000000000005','Yves Kamanzi','2013-05-30','Male','White','22222222-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000001',null),
('44444444-0000-0000-0000-000000000006','Clarisse Iradukunda','2016-09-08','Female','White','22222222-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000003',null);
insert into public.training_sessions (id, program_id, coach_id, title, session_date, start_time, end_time, location, status) values
('55555555-0000-0000-0000-000000000001','22222222-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000003','Basics & stances', current_date - 2,'16:00','17:00','Main Dojo','completed'),
('55555555-0000-0000-0000-000000000002','22222222-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000001','Heian Shodan review', current_date - 1,'17:00','18:30','Main Dojo','completed'),
('55555555-0000-0000-0000-000000000003','22222222-0000-0000-0000-000000000003','11111111-0000-0000-0000-000000000002','Sparring drills', current_date,'18:00','19:30','Amahoro Hall','scheduled'),
('55555555-0000-0000-0000-000000000004','22222222-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000003','Games & kihon', current_date + 1,'16:00','17:00','Main Dojo','scheduled'),
('55555555-0000-0000-0000-000000000005','22222222-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000001','Bunkai workshop', current_date + 3,'17:00','18:30','Main Dojo','scheduled');
insert into public.attendance (session_id, athlete_id, status) values
('55555555-0000-0000-0000-000000000001','44444444-0000-0000-0000-000000000001','present'),
('55555555-0000-0000-0000-000000000001','44444444-0000-0000-0000-000000000006','late'),
('55555555-0000-0000-0000-000000000002','44444444-0000-0000-0000-000000000002','present'),
('55555555-0000-0000-0000-000000000002','44444444-0000-0000-0000-000000000005','absent');
insert into public.fee_types (id, name, category, amount) values
('66666666-0000-0000-0000-000000000001','Registration fee','registration',10000),
('66666666-0000-0000-0000-000000000002','Monthly training fee','monthly',20000),
('66666666-0000-0000-0000-000000000003','Grading exam fee','examination',15000),
('66666666-0000-0000-0000-000000000004','Competition entry','competition',12000);
insert into public.payments (athlete_id, fee_type_id, amount, status, method, due_date, paid_on, receipt_no) values
('44444444-0000-0000-0000-000000000001','66666666-0000-0000-0000-000000000002',15000,'paid','mobile money',current_date - 10,current_date - 9,'RC-5001'),
('44444444-0000-0000-0000-000000000002','66666666-0000-0000-0000-000000000002',20000,'paid','cash',current_date - 10,current_date - 8,'RC-5002'),
('44444444-0000-0000-0000-000000000003','66666666-0000-0000-0000-000000000004',12000,'pending','mobile money',current_date + 5,null,null),
('44444444-0000-0000-0000-000000000004','66666666-0000-0000-0000-000000000003',15000,'overdue','cash',current_date - 3,null,null),
('44444444-0000-0000-0000-000000000005','66666666-0000-0000-0000-000000000001',10000,'paid','bank',current_date - 20,current_date - 20,'RC-5003');
select setval('public.receipt_no_seq', 5003);
