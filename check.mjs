import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import app from './dist/server/index.js'
const db = new DatabaseSync(':memory:')
for (const f of fs
  .readdirSync('drizzle')
  .filter((f) => f.endsWith('.sql'))
  .sort())
  db.exec(fs.readFileSync('drizzle/' + f, 'utf8'))
const DB = {
  prepare(sql) {
    const q = db.prepare(sql)
    let values = []
    return {
      bind(...a) {
        values = a
        return this
      },
      run() {
        return { meta: q.run(...values) }
      },
      all() {
        return { results: q.all(...values) }
      },
      first() {
        return q.get(...values)
      },
    }
  },
  batch(a) {
    return a.map((x) => x.run())
  },
}
const sessions = new Map()
const secret = crypto.randomUUID()
async function call(actor, path, body, status = 200, method) {
  const headers = { 'X-Campus': '1', Origin: 'https://test.local' }
  if (sessions.has(actor)) headers['X-Campus-Session'] = sessions.get(actor)
  if (body && ['auth/register', 'auth/login'].includes(path))
    body = {
      college: 'Test College',
      department_name: 'AI',
      email: actor + '@example.invalid',
      password: secret,
      ...body,
    }
  if (actor)
    Object.assign(headers, {
      'oai-authenticated-user-id': actor,
      'oai-authenticated-user-email': actor + '@example.invalid',
    })
  const res = await app.fetch(
    new Request('https://test.local/api/' + path, {
      headers,
      method: method || (body ? 'POST' : 'GET'),
      body: body ? JSON.stringify(body) : undefined,
    }),
    { DB },
  )
  const data = await res.json()
  assert.equal(res.status, status, path + ' ' + JSON.stringify(data))
  if (data.session) sessions.set(actor, data.session)
  return data
}
await call(null, 'auth/me', null, 401)
assert.deepEqual(await call('a', 'auth/me'), { user: null })
await call('a', 'auth/login', { role: 'guest' }, 422)
await call('a', 'admin/users', null, 401)
for (const missing of [
  'college',
  'department_name',
  'email',
  'password',
  'full_name',
  'academic_year',
]) {
  await call(
    'a',
    'auth/register',
    {
      role: 'student',
      full_name: 'Valid Name',
      academic_year: 3,
      [missing]: '',
    },
    422,
  )
}
db.exec(
  "INSERT INTO accounts(id,identity,email,role,full_name,is_active,created_at) VALUES ('old','legacy','legacy@example.invalid','student','Existing',1,'2026')",
)
await call('legacy', 'auth/login', { role: 'student' }, 409)
const older = { role: 'student', full_name: 'Existing', academic_year: 2 }
await call('legacy', 'auth/setup', older, 401)
const enrolled = { ...older, email: 'Campus.ID@example.invalid' }
assert.equal((await call('legacy', 'auth/register', enrolled)).user.id, 'old')
assert.equal((await call('legacy', 'auth/me')).user.email, enrolled.email.toLowerCase())
await call('legacy', 'auth/logout', {})
assert.equal((await call('legacy', 'auth/me')).user, null)
await call('legacy', 'auth/login', { role: 'student' }, 403)
await call('legacy', 'auth/login', { ...enrolled, password: secret+'x' }, 403)
await call('other', 'auth/login', enrolled, 403)
await call('legacy', 'auth/register', {...enrolled, password:secret+'bad'}, 409)
assert.equal((await call('legacy', 'auth/login', enrolled)).user.id, 'old')
assert.equal((await call('legacy', 'auth/me')).user.id, 'old')
const a = await call('a', 'auth/register', {
  email: 'college@example.invalid',
  role: 'student',
  full_name: 'Test Student',
  academic_year: 3,
})
assert.equal(a.user.role, 'student')
assert.equal(a.user.college, 'Test College')
assert.equal(a.user.department_name, 'AI')
assert.equal(a.user.academic_year, 3)
assert.ok(!JSON.stringify(a).includes(secret))
sessions.delete('a')
assert.deepEqual(await call('a', 'auth/me'), { user: null })
sessions.set('a', a.session)
await call('a', 'admin/users', null, 403)
await call('a', 'auth/logout', {})
assert.deepEqual(await call('a', 'auth/me'), { user: null })
await call(
  'a',
  'auth/login',
  { role: 'student', password: 'WrongPassword' },
  403,
)
await call(
  'a',
  'auth/login',
  { role: 'student', email: 'wrong@example.invalid' },
  403,
)
await call('a', 'auth/login', { role: 'faculty' }, 403)
await call('b', 'auth/login', { role: 'student' }, 403)
await call('a', 'auth/login', { role: 'student' }, 403)
await call(
  'a',
  'auth/login',
  {
    role: 'student',
    email: 'college@example.invalid',
    password: 'IncorrectPassword',
  },
  403,
)
assert.equal(
  (
    await call('a', 'auth/login', {
      role: 'student',
      email: 'college@example.invalid',
    })
  ).user.id,
  a.user.id,
)
const second = {role:'student', full_name:'Second Student', academic_year:2, password:secret+'two'}
const b2 = await call('a','auth/register',second)
assert.notEqual(b2.user.id,a.user.id)
assert.equal((await call('a','auth/me')).user.id,b2.user.id)
await call('a','auth/logout',{})
await call('a','auth/register',{...second,password:secret},409)
assert.equal((await call('a','auth/me')).user,null)
const repeated = await call('a','auth/register',{...second,email:'A@example.invalid',full_name:'Overwrite'})
assert.equal(repeated.user.id,b2.user.id)
assert.equal(repeated.user.full_name,second.full_name)
await call('a','auth/logout',{})
await call('a','auth/login',{role:'student'},403)
assert.equal((await call('a','auth/login',second)).user.id,b2.user.id)
await call('a','auth/logout',{})
assert.equal((await call('a','auth/login',{role:'student',email:'college@example.invalid'})).user.id,a.user.id)
for (const role of ['faculty', 'admin', 'organiser']) {
  const r = await call(role, 'auth/register', {
    role,
    full_name: 'Approval test',
  })
  assert.equal(r.pending, true)
  if (role === 'admin') await call(role,'auth/register',{role,email:'second@example.invalid',full_name:'Other'},409)
  await call(role, 'auth/login', { role }, 403)
}
db.exec("UPDATE accounts SET is_active=1 WHERE role='admin'")
await call('admin', 'auth/login', { role: 'admin' })
const overview = async () => (await call('admin', 'admin/overview')).stats
const original = await overview()
assert.equal(original.reported_faculty, null)
await call('a', 'admin/faculty-count', {count: 8}, 403)
for (const count of [-1, 1.5, '4', undefined]) {
  await call('admin', 'admin/faculty-count', {count}, 422)
}
for (const count of [31, 0, 28, null]) {
  await call('admin', 'admin/faculty-count', {count})
  const current = await overview()
  assert.equal(current.reported_faculty, count)
  assert.equal(current.faculty, original.faculty)
  assert.equal(current.users, original.users)
}
const list = await call('admin', 'admin/users')
const directoryEmail = id => list.users.find(user => user.id === id).email
assert.equal(directoryEmail(a.user.id), 'college@example.invalid')
assert.equal(directoryEmail(b2.user.id), 'a@example.invalid')
assert.equal(directoryEmail('old'), 'campus.id@example.invalid')
for (const row of list.users) {
  for (const field of ['identity', 'verifier', 'salt', 'login_email']) assert.ok(!(field in row))
}
for (const user of list.users.filter((u) => !u.is_active)) {
  await call('admin', 'admin/membership/' + user.id, { approve: true, department_id:'avs-cse' })
  await call(user.role, 'auth/login', { role: user.role })
}
await call('a','admin/requests',null,403)
for (const role of ['faculty','organiser']) {
  const fields = {role, email:role+'-new@example.invalid', full_name:'New member', academic_year:3}
  assert.equal((await call('admin','auth/register',fields)).pending,true)
  await call('admin','auth/login',fields,403)
  const inbox = (await call('admin','campus/notifications')).items
  assert.equal(inbox.length,1)
  const [request] = (await call('admin','admin/requests')).requests
  assert.equal(request.id,inbox[0].id)
  const route = 'admin/membership/'+request.id
  await call('a',route,{approve:true,department_id:'avs-cse'},403)
  await call('admin',route,{approve:true},422)
  await call('admin',route,{approve:true,department_id:'avs-cse'})
  assert.equal((await call('admin','admin/requests')).requests.length,0)
  await call('admin','auth/logout',{})
  const approved = (await call('admin','auth/login',fields)).user
  assert.equal(approved.role,role)
  assert.equal(approved.academic_year,null)
  assert.equal(approved.department_id,'avs-cse')
  await call('admin','programs/my')
  await call('admin','admin/requests',null,403)
  await call('admin','auth/logout',{})
  await call('admin','auth/login',{role:'admin'})
  await call('admin',route,{approve:false})
  await call('admin','auth/login',fields,403)
  assert.equal((await call('admin','admin/requests')).requests.length,0)
}
db.exec("INSERT INTO catalog(id,kind,name,code) VALUES('old-ai','departments','Ai','Ai25')")
const departments = (await call('admin','departments')).departments
assert.equal(departments.length,11)
assert.equal(new Set(departments.map(d => d.id)).size,11)
assert.equal(departments.find(d=>d.id==='old-ai').code,'AI & DS')
assert.ok(!departments.some(d=>d.name==='Ai'))
await call('admin','admin/catalog',{kind:'departments',name:'---',code:'---'},422)
const cse = departments.find(d=>d.code==='CSE')
await call('admin','admin/assign',{id:a.user.id,department_id:cse.id})
for (const kind of ['departments', 'categories']) {
  const entry = {kind, name:kind, code:'CC'}
  await call('a','admin/catalog',entry,403)
  const {item} = await call('admin','admin/catalog',entry)
  assert.ok(item.id)
  assert.equal((await call('admin','admin/catalog',entry)).item.id,item.id)
  const options = (await call('admin',kind))[kind]
  assert.equal(options.length,kind === 'departments' ? 12 : 1)
  assert.ok(options.some(o=>o.id===item.id))
}
const fields = {
  title: 'Event',
  description: 'Details',
  capacity: 1,
  start_date: '2099-10-01',
  department_id: cse.id,
  category_id: (await call('admin', 'categories')).categories[0].id,
}
for (const faculty_count of [-1, 1.5, '5']) {
  await call('admin', 'programs', {...fields, faculty_count}, 422)
}
const { program } = await call('admin', 'programs', {...fields, faculty_count: 5})
const path = 'programs/' + program.id
const readCount = async () => (await call('admin', path)).program.faculty_count
assert.equal(await readCount(), 5)
assert.equal((await call('admin',path)).program.department_name, cse.name)
for (const faculty_count of [0, null, 3]) {
  await call('admin', path, {...fields, faculty_count}, 200, 'PUT')
  assert.equal(await readCount(), faculty_count)
}
await call('admin', path, fields, 200, 'PUT')
assert.equal(await readCount(), 3)
assert.equal((await overview()).reported_faculty, null)
await call('admin', 'programs/' + program.id + '/submit', {})
await call('admin', 'programs/' + program.id + '/review', {
  decision: 'approve',
})
await call('a', 'registrations', { program_id: program.id })
assert.equal((await call('a', 'registrations/my')).registrations.length, 1)
await call('a', path, null, 403, 'DELETE')
await call('faculty', path, null, 403, 'DELETE')
await call('admin', path + '/review', null, 404, 'DELETE')
await call('admin', path, null, 200, 'DELETE')
await call('admin', path, null, 404, 'DELETE')
await call('a', path, null, 404)
await call('a', 'registrations', {program_id: program.id}, 409)
assert.equal((await call('a', 'registrations/my')).registrations.length, 0)
assert.equal((await call('a', 'campus/calendar')).events.length, 0)
assert.equal(db.prepare('SELECT count(*) AS n FROM registrations WHERE program_id=?').get(program.id).n, 1)
assert.equal((await overview()).registrations, 0)
for (const submit of [false,true]) {
  const created = await call('admin','programs',fields)
  const url = 'programs/' + created.program.id
  if (submit) await call('admin',url+'/submit',{})
  await call('admin',url,null,200,'DELETE')
}
assert.equal((await call('admin','programs/my')).programs.length,0)
assert.equal((await overview()).total_programs,0)
for (const p of ['login', 'register', 'dashboard/student', '']) {
  const res = await app.fetch(new Request('https://test.local/' + p), { DB })
  assert.match(await res.text(), /CampusConnect/)
}
console.log(
  'Passed role checks, approvals, login, signout, catalog, enrollment, assets and routes',
)
