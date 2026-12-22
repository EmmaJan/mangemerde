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
 ('00000000-0000-0000-0000-00000000000a','lou@x.fr'),
 ('00000000-0000-0000-0000-00000000000d','zoe@x.fr'),
 ('00000000-0000-0000-0000-0000000000ff','intrus@x.fr');

-- Ce que Storage et Realtime fournissent, en version minimale.
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
alter table storage.buckets add column if not exists file_size_limit bigint, add column if not exists allowed_mime_types text[];
create schema if not exists realtime;
create table realtime.messages (id bigint generated always as identity, topic text);
alter table realtime.messages enable row level security;
create or replace function realtime.topic() returns text language sql stable as $$ select current_setting('realtime.topic', true) $$;
grant usage on schema storage, realtime, extensions to authenticated;
grant all on storage.objects, realtime.messages to authenticated;
