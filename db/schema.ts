import {sql} from 'drizzle-orm'
import {sqliteTable,text,integer,uniqueIndex} from 'drizzle-orm/sqlite-core'
export const accounts=sqliteTable('accounts',{
 id:text().primaryKey(),identity:text().notNull(),role:text().notNull(),email:text().notNull(),full_name:text().notNull(),academic_year:integer(),suspended:integer().notNull().default(0),college:text(),department_name:text(),department_id:text(),contact_id:text(),is_active:integer().notNull(),created_at:text().notNull()
},t=>[uniqueIndex('admin_member_role').on(t.identity,t.role).where(sql`role = 'admin'`),uniqueIndex('accounts_contact_id').on(t.contact_id).where(sql`contact_id IS NOT NULL`)])
export const selections=sqliteTable('selections',{identity:text().primaryKey(),member:text().notNull().references(()=>accounts.id),session_hash:text(),expires:integer().notNull()})
export const catalog=sqliteTable('catalog',{id:text().primaryKey(),kind:text().notNull(),name:text().notNull(),code:text()},t=>[uniqueIndex('catalog_name').on(t.kind,t.name)])
export const programs=sqliteTable('programs',{id:text().primaryKey(),owner:text().notNull().references(()=>accounts.id),status:text().notNull(),data:text().notNull(),created_at:text().notNull()})
export const posts=sqliteTable('posts',{id:text().primaryKey(),authorId:text().notNull().references(()=>accounts.id),kind:text().notNull(),audience:text().notNull(),title:text().notNull(),body:text().notNull(),created:text().notNull()})
export const registrations=sqliteTable('registrations',{id:text().primaryKey(),member:text().notNull().references(()=>accounts.id),program_id:text().notNull().references(()=>programs.id),created:text().notNull()},t=>[uniqueIndex('enrolled_once').on(t.member,t.program_id)])
export const credentials=sqliteTable('credentials',{member:text().primaryKey().references(()=>accounts.id),login_email:text().notNull(),role:text().notNull(),salt:text().notNull(),verifier:text().notNull(),attempts:integer().notNull().default(0),window_start:integer().notNull().default(0)},t=>[uniqueIndex('login_role').on(t.login_email,t.role)])

export const institutionStats = sqliteTable('institution_stats', {
  id: integer().primaryKey(),
  faculty_count: integer().notNull(),
})
