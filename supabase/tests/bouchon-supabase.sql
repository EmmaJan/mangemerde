-- Bouchon minimal de ce que Supabase fournit.
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
create schema auth; create schema storage; create schema extensions;
create extension pgcrypto with schema extensions;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
create table storage.buckets (id text primary key, name text, public boolean);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create publication supabase_realtime;
grant usage on schema public to authenticated;
alter default privileges in schema public grant all on tables to authenticated;
insert into auth.users values
 ('00000000-0000-0000-0000-00000000000e','emma@x.fr'),
 ('00000000-0000-0000-0000-00000000000a','mel@x.fr'),
 ('00000000-0000-0000-0000-00000000000d','dd@x.fr'),
 ('00000000-0000-0000-0000-0000000000ff','intrus@x.fr');
