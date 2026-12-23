import { sql } from 'drizzle-orm'
import { check, index, integer, pgSchema, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core'

/** Separate from "public", which hosting providers may expose through an automatic API. */
export const app = pgSchema('app')

export const workspaces = app.table('workspaces', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const workspaceMembers = app.table(
  'workspace_members',
  {
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id),
    // Identity comes from the auth provider, so there is deliberately no foreign key.
    userId: uuid('user_id').notNull(),
    role: text({ enum: ['owner'] }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.workspaceId, table.userId] }),
    index('workspace_members_user_id_idx').on(table.userId),
    check('workspace_members_role_check', sql`${table.role} = 'owner'`),
  ],
)

export const workspaceSettings = app.table(
  'workspace_settings',
  {
    workspaceId: uuid('workspace_id')
      .primaryKey()
      .references(() => workspaces.id),
    defaultHourlyRateGrosze: integer('default_hourly_rate_grosze').notNull(),
  },
  (table) => [check('workspace_settings_rate_check', sql`${table.defaultHourlyRateGrosze} >= 0`)],
)
