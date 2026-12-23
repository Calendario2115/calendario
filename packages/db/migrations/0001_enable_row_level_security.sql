-- The application connects as app_user. It owns nothing, so every rule below applies to it.
-- The password is set separately by `pnpm db:provision`.
do $$ begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'app_user') then
    create role app_user nologin nobypassrls;
  end if;
end $$;
--> statement-breakpoint
-- The adapter sets app.user_id for the length of each transaction.
create function app.current_user_id() returns uuid
language sql stable set search_path = ''
as $$ select nullif(pg_catalog.current_setting('app.user_id', true), '')::uuid $$;
--> statement-breakpoint
-- The only way to create a workspace. Runs as the owner, because app_user must not be able
-- to insert memberships: that would let anyone join any workspace.
create function app.ensure_personal_workspace(workspace_name text)
returns table (workspace_id uuid, role text)
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := app.current_user_id();
  new_id uuid;
begin
  if uid is null then
    raise exception 'missing user';
  end if;
  -- Two first requests at the same time must not create two workspaces.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 0));
  if not exists (select 1 from app.workspace_members m where m.user_id = uid) then
    insert into app.workspaces (name) values (workspace_name) returning id into new_id;
    insert into app.workspace_members (workspace_id, user_id, role) values (new_id, uid, 'owner');
  end if;
  return query select m.workspace_id, m.role from app.workspace_members m where m.user_id = uid;
end $$;
--> statement-breakpoint
alter table app.workspaces enable row level security;
--> statement-breakpoint
alter table app.workspace_members enable row level security;
--> statement-breakpoint
alter table app.workspace_settings enable row level security;
--> statement-breakpoint
create policy own_memberships on app.workspace_members for select to app_user
  using (user_id = (select app.current_user_id()));
--> statement-breakpoint
create policy member_reads_workspace on app.workspaces for select to app_user
  using (id in (select m.workspace_id from app.workspace_members m where m.user_id = (select app.current_user_id())));
--> statement-breakpoint
create policy member_uses_settings on app.workspace_settings for all to app_user
  using (workspace_id in (select m.workspace_id from app.workspace_members m where m.user_id = (select app.current_user_id())))
  with check (workspace_id in (select m.workspace_id from app.workspace_members m where m.user_id = (select app.current_user_id())));
--> statement-breakpoint
revoke all on all functions in schema app from public;
--> statement-breakpoint
grant usage on schema app to app_user;
--> statement-breakpoint
grant execute on function app.current_user_id(), app.ensure_personal_workspace(text) to app_user;
--> statement-breakpoint
grant select on app.workspaces, app.workspace_members, app.workspace_settings to app_user;
--> statement-breakpoint
grant insert, update on app.workspace_settings to app_user;
