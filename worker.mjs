// AVS Engineering College, Salem — https://avsenggcollege.ac.in/ (Departments)
const campusDepartments = [
  ['AI & DS', 'Artificial Intelligence and Data Science'],
  ['IT', 'Information Technology'],
  ['BME', 'Biomedical Engineering'],
  ['CSE', 'Computer Science and Engineering'],
  ['CSE (AI & ML)', 'Computer Science and Engineering (AI & ML)'],
  ['ECE', 'Electronics and Communication Engineering'],
  ['EEE', 'Electrical and Electronics Engineering'],
  ['MECH', 'Mechanical Engineering'],
  ['CIVIL', 'Civil Engineering'],
  ['MBA', 'Master of Business Administration'],
  ['MCA', 'Master of Computer Applications'],
]
function departmentList(rows) {
  const departments = rows.map(row => row.code === 'Ai25' && row.name === 'Ai'
    ? { ...row, code: campusDepartments[0][0], name: campusDepartments[0][1] }
    : row)
  for (const [code, name] of campusDepartments) {
    if (!departments.some(d => d.name.toLowerCase() === name.toLowerCase()))
      departments.push({ id: 'avs-' + code.toLowerCase().replace(/[^a-z]/g, ''), name, code })
  }
  return departments.sort((a,b) => a.name.localeCompare(b.name))
}
const ownerHash =
  '47040ee89c6e23e0d41fd28bc9ca7a4b932af0428fc02fad96104faf0e744c73'
const roles = ['student', 'faculty', 'organiser', 'admin']
const uuid = () => crypto.randomUUID()
const iso = () => new Date().toISOString()
function assert(ok, message = 'Access denied.', status = 403) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
function input(v, n = 150) {
  assert(
    typeof v === 'string' && v.trim() && v.length <= n,
    'Check required fields.',
    422,
  )
  return v.trim()
}
const digest = async (s) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)),
    ),
    (x) => x.toString(16).padStart(2, '0'),
  ).join('')
async function passwordProof(password, salt, stored) {
  const raw = new TextEncoder()
  const material = await crypto.subtle.importKey(
    'raw',
    raw.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: raw.encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    material,
    { name: 'HMAC', hash: 'SHA-256', length: 256 },
    false,
    ['sign', 'verify'],
  )
  const context = raw.encode('CampusConnect password v1')
  if (stored)
    return crypto.subtle.verify(
      'HMAC',
      key,
      Uint8Array.from(atob(stored), (c) => c.charCodeAt(0)),
      context,
    )
  return btoa(
    String.fromCharCode(
      ...new Uint8Array(await crypto.subtle.sign('HMAC', key, context)),
    ),
  )
}
function profile(a) {
  if (!a) return null
  const { identity, login_email, ...u } = a
  return { ...u, email: login_email || u.email, is_active: !!u.is_active }
}
function details(b, role) {
  const full_name = input(b.full_name, 90),
    academic_year = ['faculty','organiser'].includes(role) ? 0 : Number(b.academic_year || 0)
  assert(
    full_name.length >= 2 &&
      Number.isInteger(academic_year) &&
      academic_year >= 0 &&
      academic_year <= 6,
    'Check name and academic year.',
    422,
  )
  return [full_name, academic_year || null]
}
async function handle(req, env) {
  const url = new URL(req.url),
    path = url.pathname.slice(4),
    method = req.method
  const identity = req.headers.get('oai-authenticated-user-id'),
    email = req.headers
      .get('oai-authenticated-user-email')
      ?.trim()
      .toLowerCase()
  assert(identity && email, 'Sign in with ChatGPT to continue.', 401)
  const write = method !== 'GET'
  if (write)
    assert(
      req.headers.get('X-Campus') === '1' &&
        (!req.headers.has('Origin') ||
          req.headers.get('Origin') === url.origin),
      'Invalid origin.',
    )
  const raw = write ? await req.text() : ''
  assert(raw.length < 90000, 'Request too large.', 413)
  let b = {}
  if (raw) {
    try {
      b = JSON.parse(raw)
    } catch {
      assert(false, 'Invalid JSON.', 400)
    }
  }
  assert(
    b && typeof b === 'object' && !Array.isArray(b),
    'Invalid request.',
    400,
  )
  const stmt = (sql, ...args) =>
    args.length ? env.DB.prepare(sql).bind(...args) : env.DB.prepare(sql)
  const first = (...args) => stmt(...args).first(),
    all = async (...args) => (await stmt(...args).all()).results,
    run = (...args) => stmt(...args).run()
  const sessionHash = await digest(req.headers.get('X-Campus-Session') || '')
  const current = () =>
    first(
      'SELECT a.*, c.login_email FROM accounts a JOIN credentials c ON c.member=a.id JOIN selections s ON a.id=s.member AND a.identity=s.identity WHERE a.identity=? AND a.is_active=1 AND s.expires>? AND s.session_hash=?',
      identity,
      Date.now(),
      sessionHash,
    )
  if (method === 'GET' && path === '/auth/me')
    return { user: profile(await current()) }
  if (method === 'POST' && path === '/auth/logout') {
    await run(
      'DELETE FROM selections WHERE identity=? AND session_hash=?',
      identity,
      sessionHash,
    )
    return { ok: true }
  }
  if (method === 'POST' && ['/auth/login', '/auth/register'].includes(path)) {
    const role = b.role
    assert(roles.includes(role), 'Choose a valid role.', 422)
    const loginEmail = input(b.email, 254).toLowerCase()
    assert(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail),
      'Enter a valid email address.',
      422,
    )
    assert(
      typeof b.password === 'string' &&
        b.password.length > 0 &&
        b.password.length <= 128,
      'Enter a password of up to 128 characters.',
      422,
    )
    const getMember = () =>
      first(
        `SELECT a.* FROM accounts a LEFT JOIN credentials c ON c.member=a.id
         WHERE a.identity=? AND a.role=? AND
           (a.role = 'admin' OR c.login_email=? OR c.member IS NULL)
         ORDER BY c.member IS NULL LIMIT 1`,
        identity,
        role,
        loginEmail,
      )
    let member = await getMember()
    const credential =
      member &&
      (await first('SELECT * FROM credentials WHERE member=?', member.id))
    const invalid = 'Check the selected role, email and password.'
    // A repeated sign-up can resume only after the usual password and approval checks.
    const repeat = path === '/auth/register' && credential?.login_email === loginEmail
    if (path === '/auth/login' || repeat) {
      assert(member, 'No registration for this role on this account. Check your role or choose Sign up.')
      assert(
        credential,
        'Choose Sign up once for this role to register your email and password.',
        409,
      )
      const now = Date.now(),
        cutoff = now - 900000
      const attempt = await run(
        'UPDATE credentials SET attempts=CASE WHEN window_start<? THEN 1 ELSE attempts+1 END, window_start=CASE WHEN window_start<? THEN ? ELSE window_start END WHERE member=? AND (attempts<10 OR window_start<?)',
        cutoff,
        cutoff,
        now,
        member.id,
        cutoff,
      )
      assert(
        attempt.meta.changes,
        'Too many attempts. Try again in 15 minutes.',
        429,
      )
      const valid = await passwordProof(
        b.password,
        credential.salt,
        credential.verifier,
      )
      assert(valid && credential.login_email === loginEmail,
        repeat ? 'Already registered. Enter the password originally used for this email.' : invalid,
        repeat ? 409 : 403)
      assert(!member.suspended, 'Access suspended. Contact your administrator.')
      if (repeat && !member.is_active) return { pending: true }
      await run('UPDATE credentials SET attempts=0 WHERE member=?', member.id)
      assert(member.is_active, 'This role is awaiting administrator approval.')
    } else {
      assert(
        b.password.trim().length >= 10,
        'Use at least 10 characters for your password.',
        422,
      )
      assert(
        !credential,
        'This staff role already has an account. Log in using the original email for this role.',
        409,
      )
      // Only the authenticated identity can enroll its own passwordless role.
      // The hosting email is separate from the user-selected login address.
      const salt = uuid(),
        verifier = await passwordProof(b.password, salt),
        id = member?.id || uuid()
      const save = stmt(
        'INSERT INTO credentials(member,login_email,role,salt,verifier) VALUES(?,?,?,?,?)',
        id,
        loginEmail,
        role,
        salt,
        verifier,
      )
      const changes = []

      const [name, year] = details(b, role)
      assert(role !== 'student' || year, 'Select your academic year.', 422)
      const college = input(b.college, 160),
        dept = input(b.department_name, 120)
      if (member) {
        changes.push(
          stmt(
            'UPDATE accounts SET full_name=?,academic_year=?,college=?,department_name=? WHERE id=? AND identity=? AND role=?',
            name,
            year,
            college,
            dept,
            id,
            identity,
            role,
          ),
        )
      } else {
        const active =
          role === 'student' ||
          (role === 'admin' && (await digest(email)) === ownerHash)
        changes.push(
          stmt(
            'INSERT INTO accounts(id,identity,email,role,full_name,academic_year,is_active,created_at,college,department_name) VALUES(?,?,?,?,?,?,?,?,?,?)',
            id,
            identity,
            email,
            role,
            name,
            year,
            active ? 1 : 0,
            iso(),
            college,
            dept,
          ),
        )
      }
      try {
        await env.DB.batch([...changes, save])
      } catch (err) {
        if (/unique constraint/i.test(String(err)))
          assert(false, 'This email and role are already registered.', 409)
        throw err
      }
      member = await getMember()
      if (!member.is_active) return { pending: true }
    }
    const session = uuid() + uuid()
    await run(
      'INSERT INTO selections(identity,member,expires,session_hash) VALUES(?,?,?,?) ON CONFLICT(identity) DO UPDATE SET member=excluded.member,expires=excluded.expires,session_hash=excluded.session_hash',
      identity,
      member.id,
      Date.now() + 8 * 3600000,
      await digest(session),
    )
    return { user: profile({ ...member, login_email: loginEmail }), session }
  }
  const me = await current()
  assert(me, 'Please log in.', 401)
  const admin = me.role === 'admin',
    staff = me.role !== 'student'
  const get = method === 'GET',
    post = method === 'POST'
  if (path === '/auth/profile' && method === 'PUT') {
    const [name, year] = details(b, me.role)
    await run(
      'UPDATE accounts SET full_name=?, academic_year=?,college=?,department_name=? WHERE id=?',
      name,
      year,
      input(b.college, 160),
      input(b.department_name, 120),
      me.id,
    )
    return { user: profile(await current()) }
  }
  if (path.startsWith('/admin/')) assert(admin)
  const requests = () => all(`SELECT a.id, a.full_name, a.role, a.created_at, a.department_id,
      a.department_name, a.college, c.login_email AS email
      FROM accounts a JOIN credentials c ON c.member=a.id AND c.role=a.role
      WHERE a.is_active=0 AND a.suspended=0 AND a.role IN ('faculty','organiser')
      ORDER BY a.created_at DESC`)
  if (path === '/admin/requests' && get) return { requests: await requests() }
  const catalog = (kind) =>
    all('SELECT id,name,code FROM catalog WHERE kind=? ORDER BY name', kind)
  const departmentsForCampus = async () => departmentList(await catalog('departments'))
  if (path === '/admin/faculty-count' && post) {
    const count = b.count
    if (count === null) {
      await run('DELETE FROM institution_stats WHERE id=1')
    } else {
      assert(Number.isSafeInteger(count) && count >= 0, 'Enter a non-negative whole number.', 422)
      await run(
        'INSERT INTO institution_stats(id,faculty_count) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET faculty_count=excluded.faculty_count',
        count,
      )
    }
    return { count }
  }
  if (path === '/admin/users' && get)
    return {
      users: (
        await all(`SELECT a.id, a.full_name, a.role, a.is_active, a.department_id,
                         a.department_name, a.academic_year, a.college, a.created_at,
                         c.login_email AS email
                    FROM accounts a
                    LEFT JOIN credentials c ON c.member = a.id AND c.role = a.role
                   ORDER BY a.is_active, a.created_at DESC`)
      ).map(profile),
    }
  if (path.startsWith('/admin/membership/') && post) {
    const id = path.split('/').pop(),
      a = await first('SELECT * FROM accounts WHERE id=?', id)
    assert(
      a && a.id !== me.id && typeof b.approve === 'boolean' &&
        (a.identity !== identity || ['faculty','organiser'].includes(a.role)),
      'Another administrator must review this request.',
    )
    if (a.role === 'admin')
      assert(
        (await digest(email)) === ownerHash,
        'Only the site owner may approve administrators.',
      )
    let department = a.department_id
    if (b.approve && ['faculty','organiser'].includes(a.role)) {
      department = b.department_id || department
      assert((await departmentsForCampus()).some(d => d.id === department), 'Select a department to approve this account.', 422)
    }
    await env.DB.batch([
      stmt('UPDATE accounts SET is_active=?,suspended=?,department_id=? WHERE id=?',
        b.approve ? 1 : 0, b.approve ? 0 : 1, department, id),
      stmt('DELETE FROM selections WHERE member=?', id),
    ])
    return { ok: true }
  }
  if (path === '/admin/catalog' && post) {
    assert(['departments', 'categories'].includes(b.kind), 'Invalid list.', 422)
    const name = input(b.name, 100)
    const code = input(b.code, 18)
    if (b.kind === 'departments') {
      assert(/\p{L}/u.test(name) && /[a-z0-9]/i.test(code), 'Enter a valid department name and code.', 422)
      const options = await departmentsForCampus()
      const match = options.find(d => d.name.toLowerCase() === name.toLowerCase())
      if (match) return { ok: true, item: match }
      assert(!options.some(d => d.code?.toLowerCase() === code.toLowerCase()), 'Department code already exists.', 409)
    }
    const item = await first(
      'INSERT INTO catalog(id,kind,name,code) VALUES(?,?,?,?) ON CONFLICT(kind,name) DO UPDATE SET name=excluded.name RETURNING id,name,code',
      uuid(), b.kind, name, code,
    )
    return { ok: true, item }
  }
  if (path === '/admin/assign' && post) {
    assert((await departmentsForCampus()).some(d => d.id === b.department_id))
    await run(
      'UPDATE accounts SET department_id=? WHERE id=?',
      b.department_id,
      input(b.id),
    )
    return { ok: true }
  }
  const depts = await departmentsForCampus(),
    cats = await catalog('categories')
  if (path === '/categories' && get) return { categories: cats }
  const rows = await all(
    "SELECT p.*,a.full_name FROM programs p JOIN accounts a ON p.owner=a.id WHERE p.status != 'Deleted' ORDER BY p.created_at DESC LIMIT 500",
  )
  const roster = await all("SELECT r.* FROM registrations r JOIN programs p ON p.id=r.program_id WHERE p.status != 'Deleted' ORDER BY r.created,r.id")
  const count = (id) => roster.filter((r) => r.program_id === id).length
  const programs = rows.map((r) => {
    const v = JSON.parse(r.data)
    return {
      ...v,
      id: r.id,
      status: r.status,
      creator_name: r.full_name,
      created_by: r.owner,
      created_at: r.created_at,
      ...(admin ? { enrollment_count: count(r.id) } : {}),
      registered_count: Math.min(count(r.id), v.capacity),
      sessions: v.sessions || [],
      department_name: depts.find((x) => x.id === v.department_id)?.name,
      category_name: cats.find((x) => x.id === v.category_id)?.name,
    }
  })
  const published = programs
    .filter((x) => x.status === 'Registration open')
    .map(({ review_note, ...p }) => p)
  const mine = roster
    .filter((r) => r.member === me.id)
    .map((r) => {
      const p = published.find((p) => p.id === r.program_id)
      if (!p) return null
      const index = roster
        .filter((i) => i.program_id === r.program_id)
        .findIndex((i) => i.id === r.id)
      return {
        ...r,
        status: index < p.capacity ? 'registered' : 'waitlisted',
        program_title: p.title,
        start_date: p.start_date,
        format: p.format,
        venue: p.venue,
        department_name: p.department_name,
      }
    })
    .filter(Boolean)
  if (path.startsWith('/registrations')) {
    assert(me.role === 'student')
    if (get && path === '/registrations/my') return { registrations: mine }
    if (get && path.startsWith('/registrations/program/'))
      return {
        registration:
          mine.find((r) => r.program_id === path.split('/').pop()) || null,
      }
    if (post && path === '/registrations') {
      const p = published.find((p) => p.id === b.program_id)
      assert(
        p &&
          Date.parse(p.start_date) > Date.now() &&
          (!p.registration_deadline ||
            Date.parse(p.registration_deadline) > Date.now()),
        'Registration closed.',
        409,
      )
      const id = uuid()
      const result = await run(
        "INSERT OR IGNORE INTO registrations(id,member,program_id,created) SELECT ?,?,id,? FROM programs WHERE id=? AND status='Registration open'",
        id,
        me.id,
        iso(),
        p.id,
      )
      assert(result.meta.changes, 'Already registered or registration closed.', 409)
      const index = (
        await all(
          'SELECT id FROM registrations WHERE program_id=? ORDER BY created,id',
          p.id,
        )
      ).findIndex((r) => r.id === id)
      return {
        registration: {
          id,
          status: index < p.capacity ? 'registered' : 'waitlisted',
        },
      }
    }
    if (method === 'DELETE') {
      const r = mine.find((r) => r.id === path.split('/').pop())
      assert(r && Date.parse(r.start_date) > Date.now())
      await run(
        'DELETE FROM registrations WHERE member=? AND id=?',
        me.id,
        r.id,
      )
      return { ok: true }
    }
  }
  const members = await all(
    'SELECT department_id,role,count(*) AS total FROM accounts WHERE is_active=1 GROUP BY department_id,role',
  )
  const num = (d, r) =>
    members.find((a) => a.department_id === d.id && a.role === r)?.total || 0
  const departments = depts.map((d) => ({
    ...d,
    faculty_count: num(d, 'faculty'),
    student_count: num(d, 'student'),
    program_count: published.filter((p) => p.department_id === d.id).length,
  }))
  if (path === '/departments' && get) return { departments }
  if (path.startsWith('/departments/') && get) {
    const department = departments.find((d) => d.id === path.split('/').pop())
    assert(department, 'Unknown department.', 404)
    return {
      department,
      programs: published.filter((p) => p.department_id === department.id),
      faculty: [],
    }
  }
  if (path === '/programs' && get) {
    const q = url.searchParams
    let list = published.filter(
      (p) =>
        ['format', 'department', 'category'].every(
          (k) => !q.get(k) || q.get(k) === p[k === 'format' ? k : k + '_id'],
        ) &&
        [p.title, p.description, p.department_name, p.category_name]
          .join(' ')
          .toLowerCase()
          .includes((q.get('search') || '').toLowerCase()),
    )
    if (q.get('sort') !== 'recent')
      list.sort((a, b) => Date.parse(a.start_date) - Date.parse(b.start_date))
    return { programs: list }
  }
  if (path === '/programs/my' && get) {
    assert(staff)
    return { programs: programs.filter((p) => admin || p.created_by === me.id) }
  }
  if (path.startsWith('/programs/') || path === '/programs') {
    const [, _, id, action] = path.split('/'),
      p = programs.find((x) => x.id === id)
    const allowed = staff && (admin || p?.created_by === me.id)
    if (get) {
      const program = allowed ? p : published.find((x) => x.id === id)
      assert(program, 'Program unavailable.', 404)
      return { program }
    }
    assert(staff && (!id || allowed))
    if (id) assert(p, 'Unknown program.', 404)
    if (action === 'review' && post) {
      assert(
        admin &&
          p.status === 'Submitted' &&
          ['approve', 'reject'].includes(b.decision),
      )
      const status = b.decision === 'approve' ? 'Registration open' : 'Rejected'
      await run(
        "UPDATE programs SET status=?,data=json_set(data,'$.review_note',?) WHERE id=? AND status='Submitted'",
        status,
        String(b.note || '').slice(0, 500),
        id,
      )
      return { program: { ...p, status } }
    }
    assert(!id || (admin && method === 'DELETE') || ['Draft', 'Rejected'].includes(p.status))
    if (action === 'submit' && post) {
      await run(
        "UPDATE programs SET status='Submitted' WHERE id=? AND status IN ('Draft','Rejected')",
        id,
      )
      return { ok: true }
    }
    if (id && method === 'DELETE') {
      assert(path === '/programs/' + id, 'Invalid program path.', 404)
      const result = admin
        ? await run("UPDATE programs SET status='Deleted' WHERE id=? AND status=?", id, p.status)
        : await run(
            "DELETE FROM programs WHERE id=? AND owner=? AND status IN ('Draft','Rejected')",
            id, me.id,
          )
      assert(result.meta.changes === 1, 'Program changed or cannot be deleted. Refresh the list.', 409)
      return { ok: true }
    }
    assert((!id && post) || (id && method === 'PUT'))
    assert(admin || (me.department_id && me.department_id === b.department_id))
    const data = {
      title: input(b.title),
      description: input(b.description, 10000),
      updated_at: iso(),
    }
    for (const k of [
      'category_id',
      'department_id',
      'format',
      'venue',
      'start_date',
      'end_date',
      'registration_deadline',
      'learning_objectives',
      'prerequisites',
      'eligibility',
      'trainer_name',
      'contact_details',
    ])
      data[k] = typeof b[k] === 'string' ? b[k] : null
    data.faculty_count = b.faculty_count === undefined ? (p?.faculty_count ?? null) : b.faculty_count
    assert(
      data.faculty_count === null || (Number.isSafeInteger(data.faculty_count) && data.faculty_count >= 0),
      'Faculty count must be a whole number of 0 or more.',
      422,
    )
    data.capacity = Number(b.capacity)
    assert(
      Number.isInteger(data.capacity) &&
        data.capacity > 0 &&
        Number.isFinite(Date.parse(data.start_date)) &&
        depts.some((d) => d.id === data.department_id) &&
        cats.some((c) => c.id === data.category_id),
      'Check department, category, date and capacity.',
      422,
    )
    data.sessions = Array.isArray(b.sessions)
      ? b.sessions.map((s) => ({
          id: uuid(),
          title: input(s.title),
          start_time: input(s.start_time),
          end_time: input(s.end_time),
          session_date: input(s.session_date),
          venue: String(s.venue || ''),
        }))
      : []
    const key = id || uuid()
    if (id)
      await run(
        "UPDATE programs SET data=? WHERE id=? AND status IN ('Draft','Rejected')",
        JSON.stringify(data),
        id,
      )
    else
      await run(
        "INSERT INTO programs VALUES(?,?,'Draft',?,?)",
        key,
        me.id,
        JSON.stringify(data),
        iso(),
      )
    return { program: { ...data, id: key } }
  }
  if (path === '/admin/overview' && get) {
    const a = await all('SELECT role FROM accounts WHERE is_active=1'),
      n = (r) => a.filter((x) => x.role === r).length
    const pending_programs = programs.filter((p) => p.status === 'Submitted')
    return {
      stats: {
        users: a.length,
        students: n('student'),
        admins: n('admin'),
        faculty: n('faculty'),
        reported_faculty: (await first('SELECT faculty_count FROM institution_stats WHERE id=1'))?.faculty_count ?? null,
        organisers: n('organiser'),
        departments: depts.length,
        total_programs: programs.length,
        live_programs: published.length,
        pending_programs: pending_programs.length,
        registrations: roster.length,
      },
      pending_programs,
    }
  }
  if (path === '/campus/insights' && get) {
    assert(admin)
    return {
      totals: [
        {
          name: 'account',
          count: (await first('SELECT count(*) AS n FROM accounts')).n,
        },
        { name: 'program', count: rows.length },
      ],
      logs: [],
    }
  }
  if (path === '/campus/search' && get) return { hits: [] }
  if (path === '/campus/calendar' && get)
    return {
      events: published.map((p) => ({
        ...p,
        department: { name: p.department_name },
        registrations: mine.filter((r) => r.program_id === p.id),
      })),
    }
  if (path === '/campus/ask' && post) {
    const events = published.filter((p) =>
      p.title.toLowerCase().includes(input(b.question, 600).toLowerCase()),
    )
    return {
      events,
      answer: 'Local program search · ' + events.length + ' results',
    }
  }
  const personal = ['Skills', 'Projects', 'Applications', 'Resume', 'Timetable']
  const official = [
    'Announcements',
    'Resources',
    'Assignments',
    'Opportunities',
    'Map',
  ]
  const board = async (kind, peer) => {
    let audience = 'campus'
    if (personal.includes(kind)) audience = me.id
    else if (kind === 'Department') {
      assert(me.department_id, 'Department required.')
      audience = me.department_id
    } else if (kind === 'Messages') {
      assert(
        await first(
          'SELECT id FROM accounts WHERE id=? AND is_active=1',
          input(peer),
        ),
      )
      audience = [me.id, peer].sort().join(':')
    } else
      assert(
        [
          ...official,
          'Community',
          'Marketplace',
          'Lost and found',
          'Study groups',
          'Clubs',
        ].includes(kind),
      )
    return audience
  }
  const entries = (kind, audience) =>
    all(
      'SELECT p.*,a.full_name FROM posts p JOIN accounts a ON p.authorId=a.id WHERE p.kind=? AND p.audience=? ORDER BY p.created DESC LIMIT 100',
      kind,
      audience,
    )
  if (path.startsWith('/campus/entries/')) {
    const key = decodeURIComponent(path.split('/').pop())
    if (method === 'DELETE') {
      await run('DELETE FROM posts WHERE id=? AND authorId=?', key, me.id)
      return { ok: true }
    }
    if (method === 'PUT') {
      await run(
        'UPDATE posts SET title=?,body=? WHERE id=? AND authorId=?',
        input(b.title),
        input(b.body, 5000),
        key,
        me.id,
      )
      return { ok: true }
    }
    const audience = await board(key, b.peer || url.searchParams.get('peer'))
    if (get)
      return {
        items: (await entries(key, audience)).map((i) => ({
          ...i,
          author: { full_name: i.full_name },
        })),
      }
    assert(
      post && (!official.includes(key) || staff) && (key !== 'Map' || admin),
    )
    assert(!b.file, 'Images are unavailable on this deployment.', 422)
    await run(
      'INSERT INTO posts VALUES(?,?,?,?,?,?,?)',
      uuid(),
      me.id,
      key,
      audience,
      input(b.title),
      input(b.body, 5000),
      iso(),
    )
    return { ok: true }
  }
  if (path === '/campus/career' && get) {
    const career = { Certificates: [] }
    for (const k of [...personal, 'Opportunities'])
      career[k] = await entries(k, await board(k))
    return { career }
  }

  if (get && path === '/campus/notifications' && admin)
    return { items: (await requests()).map(r => ({
      id: r.id, created: r.created_at, approval: true,
      text: r.full_name + ' requested ' + (r.role === 'faculty' ? 'Staff' : 'Organiser') + ' access.',
    })) }
  if (get && path === '/campus/notifications')
    return {
      items: mine.map((r) => ({
        id: r.id,
        created: r.created,
        read: true,
        text: r.program_title + ' · ' + r.status,
      })),
    }
  if (get && path === '/campus/attendance') return { rows: [] }
  assert(false, 'This feature is unavailable on this deployment.', 501)
}
export async function api(req, env) {
  let data,
    status = 200
  try {
    data = await handle(req, env)
  } catch (e) {
    status = e.status || 500
    data = {
      message: e.status ? e.message : 'Database unavailable. Try again.',
    }
  }
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
