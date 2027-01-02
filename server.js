const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Load .env if present
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach((line) => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match && !process.env[match[1].trim()]) {
      process.env[match[1].trim()] = match[2].trim();
    }
  });
}

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

// In-memory session store (replace with Redis/DB in production)
const sessions = new Map();

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  return crypto.timingSafeEqual(derived, keyBuf);
}

// Demo users with scrypt-hashed passwords
const NOW = new Date().toISOString();
const USERS = [
  {
    id: 'u1',
    farmId: 'farm-1',
    username: 'owner',
    fullName: 'Asha Patel',
    phone: '9876500001',
    role: 'owner',
    isActive: true,
    notes: 'Farm owner',
    createdAt: NOW,
    updatedAt: NOW,
    passwordHash: hashPassword('owner123')
  },
  {
    id: 'u2',
    farmId: 'farm-1',
    username: 'manager',
    fullName: 'Ramesh Patel',
    phone: '9876500002',
    role: 'manager',
    isActive: true,
    notes: 'Daily operations manager',
    createdAt: NOW,
    updatedAt: NOW,
    passwordHash: hashPassword('manager123')
  },
  {
    id: 'u3',
    farmId: 'farm-1',
    username: 'staff',
    fullName: 'Suresh Kumar',
    phone: '9876500003',
    role: 'staff',
    isActive: true,
    notes: 'Milking & shed staff',
    createdAt: NOW,
    updatedAt: NOW,
    passwordHash: hashPassword('staff123')
  }
];

// In-memory Livestock & History store
const ANIMALS = [
  {
    id: 'a1',
    tagNumber: 'COW-101',
    name: 'Lakshmi',
    species: 'cow',
    breed: 'Gir',
    sex: 'female',
    birthDate: '2022-03-14',
    status: 'lactating',
    notes: 'High morning yield',
    isActive: true
  },
  {
    id: 'a2',
    tagNumber: 'COW-104',
    name: 'Gauri',
    species: 'cow',
    breed: 'Jersey',
    sex: 'female',
    birthDate: '2021-08-22',
    status: 'pregnant',
    notes: 'Due Feb 2027',
    isActive: true
  },
  {
    id: 'a3',
    tagNumber: 'BUF-202',
    name: 'Kaali',
    species: 'buffalo',
    breed: 'Murrah',
    sex: 'female',
    birthDate: '2020-11-05',
    status: 'lactating',
    notes: '',
    isActive: true
  }
];

const ANIMAL_HISTORY = {
  a1: {
    milk: [{ date: '2026-12-29', session: 'Morning', qty: '12.5 L' }, { date: '2026-12-28', session: 'Evening', qty: '10.0 L' }],
    health: [{ date: '2026-12-20', type: 'Checkup', notes: 'Routine hoof & udder check' }],
    breeding: [{ date: '2025-11-10', status: 'Calved', notes: 'Healthy female calf' }]
  },
  a2: {
    milk: [{ date: '2026-12-01', session: 'Morning', qty: '8.0 L' }],
    health: [{ date: '2026-12-29', type: 'Vaccination', notes: 'FMD booster scheduled' }],
    breeding: [{ date: '2026-05-12', status: 'Confirmed Pregnant', notes: 'Expected calving: 2027-02-18' }]
  },
  a3: {
    milk: [{ date: '2026-12-29', session: 'Morning', qty: '9.5 L' }],
    health: [],
    breeding: [{ date: '2026-11-04', status: 'Pending Check', notes: 'AI done' }]
  }
};

const MILK_UNIT = 'L';
const MILK_LOGS = [
  { id: 'm1', date: '2026-12-29', session: 'morning', animalId: 'a1', quantity: 12.5, notes: 'Good flow', recordedBy: 'Suresh Kumar' },
  { id: 'm2', date: '2026-12-29', session: 'morning', animalId: 'a3', quantity: 9.5, notes: '', recordedBy: 'Suresh Kumar' },
  { id: 'm3', date: '2026-12-28', session: 'evening', animalId: 'a1', quantity: 10.0, notes: '', recordedBy: 'Suresh Kumar' }
];

const HEALTH_RECORDS = [
  { id: 'h1', animalId: 'a1', date: '2026-12-20', issue: 'Routine Checkup', symptoms: 'None', treatment: 'Hoof & udder check', medicine: '', vet: 'Dr. Mehta', followUpDate: '2027-01-10', outcome: 'recovered', notes: 'Normal' },
  { id: 'h2', animalId: 'a2', date: '2026-12-29', issue: 'FMD Booster', symptoms: 'None', treatment: 'Vaccination', medicine: 'FMD Vaccine', vet: 'Dr. Mehta', followUpDate: '2027-06-29', outcome: 'monitoring', notes: 'Annual booster' }
];

const FEED_RECORDS = [
  { id: 'f1', date: '2026-12-29', target: 'Lactating Group', animalId: '', feedType: 'Green Fodder + Silage', quantity: 180, unit: 'kg', notes: 'Morning ration' },
  { id: 'f2', date: '2026-12-29', target: 'COW-104 (Gauri)', animalId: 'a2', feedType: 'Concentrate Mix', quantity: 4.5, unit: 'kg', notes: 'Pregnancy supplement' }
];

const BREEDING_RECORDS = [
  { id: 'b1', animalId: 'a2', serviceDate: '2026-05-12', method: 'AI', sire: 'Jersey-JR44', outcome: 'pregnant', expectedCalvingDate: '2027-02-18', actualCalvingDate: '', calfDetails: '', notes: 'Confirmed by vet' },
  { id: 'b2', animalId: 'a3', serviceDate: '2026-11-04', method: 'Natural', sire: 'Murrah-M12', outcome: 'pending', expectedCalvingDate: '', actualCalvingDate: '', calfDetails: '', notes: 'Check due in Jan' }
];

const CURRENCY = 'INR';
const FARM_SETTINGS = {
  'farm-1': {
    farmName: 'DairySphere Farm',
    address: 'Local Dairy Road',
    phone: '9876500001',
    email: 'contact@dairysphere.local',
    currency: 'INR',
    milkUnit: 'L',
    timeZone: 'Asia/Kolkata'
  }
};
const CUSTOMERS = [
  { id: 'c1', fullName: 'Anita Sharma', phone: '9876500099', deliveryArea: 'Green Park', isActive: true },
  { id: 'c2', fullName: 'Sunrise Cafe', phone: '9876500100', deliveryArea: 'Main Market', isActive: true }
];

const SALES_RECORDS = [
  { id: 's1', saleDate: '2026-12-29', customerId: 'c1', item: 'Fresh Cow Milk (L)', quantity: 2, unitPrice: 65, total: 130, paidAmount: 130, paymentStatus: 'paid' },
  { id: 's2', saleDate: '2026-12-29', customerId: 'c2', item: 'Fresh Cow Milk (L)', quantity: 10, unitPrice: 60, total: 600, paidAmount: 0, paymentStatus: 'unpaid' }
];

const EXPENSE_RECORDS = [
  { id: 'e1', date: '2026-12-29', category: 'Feed', amount: 2400, payee: 'Kisan Agro Store', notes: 'Cattle feed bags' },
  { id: 'e2', date: '2026-12-28', category: 'Vet', amount: 650, payee: 'Dr. Mehta', notes: 'Routine checkup' }
];

const REMINDERS = [
  { id: 'rem1', type: 'vaccination', animalId: 'a2', title: 'FMD Booster Vaccination', dueDate: '2026-12-29', status: 'pending' },
  { id: 'rem2', type: 'vet_followup', animalId: 'a1', title: 'Hoof & Udder Follow-up', dueDate: '2027-01-10', status: 'pending' },
  { id: 'rem3', type: 'calving', animalId: 'a2', title: 'Expected Calving — Gauri', dueDate: '2027-02-18', status: 'pending' }
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function sendJson(res, status, data, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders
  });
  res.end(JSON.stringify(data));
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  header.split(';').forEach((part) => {
    const [k, ...v] = part.trim().split('=');
    if (k) cookies[k] = decodeURIComponent(v.join('='));
  });
  return cookies;
}

function getSessionUser(req) {
  const { sid } = parseCookies(req);
  if (!sid) return null;
  const session = sessions.get(sid);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    sessions.delete(sid);
    return null;
  }
  return session.user;
}

function requireRole(req, res, allowedRoles) {
  const user = getSessionUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Your session has expired or you are not signed in. Please sign in.' });
    return null;
  }
  if (!allowedRoles.includes(user.role)) {
    sendJson(res, 403, {
      error: `Access denied. Your role (${user.role}) does not have permission to view this resource.`
    });
    return null;
  }
  return user;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e6) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  // Auth API
  if (pathname === '/api/auth/login' && req.method === 'POST') {
    try {
      const { username, password } = await readBody(req);
      if (!username || !password) {
        return sendJson(res, 400, { error: 'Please enter both username and password.' });
      }
      const user = USERS.find((u) => u.username === username.trim().toLowerCase());
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid username or password.' });
      }
      if (!user.isActive) {
        return sendJson(res, 403, { error: 'Your account is inactive. Please contact the farm owner.' });
      }

      const sid = crypto.randomBytes(32).toString('hex');
      const sessionUser = { id: user.id, username: user.username, fullName: user.fullName, role: user.role };
      sessions.set(sid, { user: sessionUser, expiresAt: Date.now() + 8 * 60 * 60 * 1000 });

      return sendJson(res, 200, { user: sessionUser }, {
        'Set-Cookie': `sid=${sid}; HttpOnly; Path=/; SameSite=Lax`
      });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request.' });
    }
  }

  if (pathname === '/api/auth/logout' && req.method === 'POST') {
    const { sid } = parseCookies(req);
    if (sid) sessions.delete(sid);
    return sendJson(res, 200, { ok: true }, {
      'Set-Cookie': 'sid=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax'
    });
  }

  if (pathname === '/api/auth/me' && req.method === 'GET') {
    const user = getSessionUser(req);
    if (!user) return sendJson(res, 401, { error: 'Not signed in.' });
    return sendJson(res, 200, { user });
  }

  if (pathname === '/api/auth/google' && req.method === 'GET') {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || `http://${req.headers.host}/api/auth/google/callback`;
    if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
      res.writeHead(302, { Location: '/app.html?error=To+sign+in+with+your+own+Google+account,+add+GOOGLE_CLIENT_ID+and+GOOGLE_CLIENT_SECRET+to+.env' });
      return res.end();
    }

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid email profile');
    authUrl.searchParams.set('prompt', 'select_account');
    res.writeHead(302, { Location: authUrl.toString() });
    return res.end();
  }

  if (pathname === '/api/auth/google/callback' && req.method === 'GET') {
    const oauthError = url.searchParams.get('error');
    if (oauthError === 'access_denied') {
      res.writeHead(302, { Location: '/app.html?error=Google+sign-in+was+cancelled.' });
      return res.end();
    }
    if (oauthError) {
      res.writeHead(302, { Location: `/app.html?error=${encodeURIComponent('Google sign-in error: ' + oauthError)}` });
      return res.end();
    }
    const code = url.searchParams.get('code');
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || `http://${req.headers.host}/api/auth/google/callback`;
    if (!code || !clientId || !clientSecret) {
      res.writeHead(302, { Location: '/app.html?error=Google+sign-in+failed+or+not+configured.' });
      return res.end();
    }
    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: 'authorization_code' })
      });
      const tokenData = await tokenRes.json();
      const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      const profile = await profileRes.json();
      const email = (profile.email || '').toLowerCase();
      if (!email) {
        res.writeHead(302, { Location: '/app.html?error=Could+not+read+email+from+Google+account.' });
        return res.end();
      }
      let user = USERS.find((u) => u.username === email);
      if (!user) {
        const now = new Date().toISOString();
        user = {
          id: `u${Date.now()}`,
          farmId: 'farm-1',
          username: email,
          fullName: profile.name || email.split('@')[0],
          avatarUrl: profile.picture || '',
          phone: '',
          role: 'staff',
          isActive: true,
          notes: 'Signed in with Google',
          createdAt: now,
          updatedAt: now,
          passwordHash: hashPassword(crypto.randomBytes(16).toString('hex'))
        };
        USERS.push(user);
      } else {
        user.fullName = profile.name || user.fullName;
        user.avatarUrl = profile.picture || user.avatarUrl || '';
        user.updatedAt = new Date().toISOString();
      }
      if (!user.isActive) {
        res.writeHead(302, { Location: '/app.html?error=Your+account+is+inactive.' });
        return res.end();
      }
      const sid = crypto.randomBytes(32).toString('hex');
      const sessionUser = { id: user.id, username: user.username, fullName: user.fullName, role: user.role };
      sessions.set(sid, { user: sessionUser, expiresAt: Date.now() + 8 * 60 * 60 * 1000 });
      res.writeHead(302, { Location: '/app.html', 'Set-Cookie': `sid=${sid}; HttpOnly; Path=/; SameSite=Lax` });
      return res.end();
    } catch {
      res.writeHead(302, { Location: '/app.html?error=Google+authentication+error.' });
      return res.end();
    }
  }

  // Farm Settings API (owner only for updates)
  if (pathname === '/api/settings' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    const farmId = user.farmId || 'farm-1';
    return sendJson(res, 200, { settings: FARM_SETTINGS[farmId] || FARM_SETTINGS['farm-1'] });
  }

  if (pathname === '/api/settings' && req.method === 'PUT') {
    const admin = requireRole(req, res, ['owner']);
    if (!admin) return;
    try {
      const body = await readBody(req);
      const farmId = admin.farmId || 'farm-1';
      const current = FARM_SETTINGS[farmId] || FARM_SETTINGS['farm-1'];
      const farmName = (body.farmName || '').trim();
      const currency = (body.currency || '').trim();
      const milkUnit = (body.milkUnit || '').trim();
      const timeZone = (body.timeZone || '').trim();
      if (!farmName || !currency || !milkUnit || !timeZone) {
        return sendJson(res, 400, { error: 'Farm name, currency, milk unit, and time zone are required.' });
      }
      FARM_SETTINGS[farmId] = {
        farmName,
        address: (body.address || '').trim(),
        phone: (body.phone || '').trim(),
        email: (body.email || '').trim(),
        currency,
        milkUnit,
        timeZone
      };
      return sendJson(res, 200, { settings: FARM_SETTINGS[farmId] });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  // Protected API routes with server-side role checks
  if (pathname === '/api/dashboard' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    const today = new Date().toISOString().slice(0, 10);
    const todayMilk = MILK_LOGS.filter((m) => m.date === today).reduce((sum, m) => sum + m.quantity, 0);
    const upcomingHealthList = HEALTH_RECORDS.filter((h) => h.followUpDate && h.followUpDate >= today).map((h) => {
      const a = ANIMALS.find((x) => x.id === h.animalId);
      return { animalTag: a?.tagNumber || 'Unknown', issue: h.issue, followUpDate: h.followUpDate };
    });
    const upcomingCalvingList = BREEDING_RECORDS.filter((b) => b.expectedCalvingDate && !b.actualCalvingDate && b.expectedCalvingDate >= today).map((b) => {
      const a = ANIMALS.find((x) => x.id === b.animalId);
      return { animalTag: a?.tagNumber || 'Unknown', expectedCalvingDate: b.expectedCalvingDate };
    });
    const outstanding = SALES_RECORDS.reduce((sum, s) => sum + Math.max(0, s.total - s.paidAmount), 0);
    const animalsByStatus = {};
    ANIMALS.filter((a) => a.isActive).forEach((a) => {
      animalsByStatus[a.status] = (animalsByStatus[a.status] || 0) + 1;
    });
    const recentActivity = [
      ...MILK_LOGS.slice(0, 3).map((m) => ({ date: m.date, text: `Milk logged: ${m.quantity} ${MILK_UNIT} (${m.session})` })),
      ...HEALTH_RECORDS.slice(0, 2).map((h) => ({ date: h.date, text: `Health: ${h.issue} (${h.outcome})` })),
      ...SALES_RECORDS.slice(0, 2).map((s) => ({ date: s.saleDate, text: `Sale: ${s.item} — ${CURRENCY} ${s.total} (${s.paymentStatus})` }))
    ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

    return sendJson(res, 200, {
      todaysMilk: `${todayMilk.toFixed(1)} ${MILK_UNIT}`,
      activeHerd: ANIMALS.filter((a) => a.isActive).length,
      animalsByStatus,
      upcomingReminders: upcomingHealthList.length + upcomingCalvingList.length,
      upcomingFollowUps: upcomingHealthList,
      upcomingCalvings: upcomingCalvingList,
      recentActivity,
      outstandingBalance: user.role === 'staff' ? null : `${CURRENCY} ${outstanding.toFixed(2)}`
    });
  }

  // Milk Production API
  if (pathname === '/api/milk' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    const from = url.searchParams.get('from') || '';
    const to = url.searchParams.get('to') || '';
    const session = url.searchParams.get('session') || '';
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();

    const logs = MILK_LOGS.filter((m) => {
      if (from && m.date < from) return false;
      if (to && m.date > to) return false;
      if (session && m.session !== session) return false;
      const animal = ANIMALS.find((a) => a.id === m.animalId);
      if (q) {
        const tag = animal?.tagNumber.toLowerCase() || '';
        const name = animal?.name?.toLowerCase() || '';
        if (!tag.includes(q) && !name.includes(q) && !(m.notes || '').toLowerCase().includes(q)) return false;
      }
      return true;
    }).map((m) => {
      const animal = ANIMALS.find((a) => a.id === m.animalId);
      const isGroup = m.animalId.startsWith('group:');
      return {
        ...m,
        animalTag: isGroup ? m.animalId.replace('group:', '') : (animal ? animal.tagNumber : 'Bulk'),
        animalName: isGroup ? 'Group' : (animal?.name || '')
      };
    });

    const today = new Date().toISOString().slice(0, 10);
    const todayLiters = MILK_LOGS.filter((m) => m.date === today).reduce((sum, m) => sum + m.quantity, 0);
    const totalLiters = logs.reduce((sum, m) => sum + m.quantity, 0);
    return sendJson(res, 200, { unit: MILK_UNIT, todayLiters: Number(todayLiters.toFixed(2)), totalLiters: Number(totalLiters.toFixed(2)), logs });
  }

  if (pathname === '/api/milk' && req.method === 'POST') {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    try {
      const body = await readBody(req);
      const date = (body.date || '').trim();
      const session = (body.session || '').trim();
      const animalId = (body.animalId || '').trim();
      const quantity = Number(body.quantity);
      const notes = (body.notes || '').trim();

      if (!date || !['morning', 'evening'].includes(session) || !animalId) {
        return sendJson(res, 400, { error: 'Date, session (morning/evening), and animal or group are required.' });
      }
      if (!Number.isFinite(quantity) || quantity <= 0) {
        return sendJson(res, 400, { error: 'Quantity must be a positive number.' });
      }
      const duplicate = MILK_LOGS.find((m) => m.date === date && m.session === session && m.animalId === animalId);
      if (duplicate) {
        return sendJson(res, 409, { error: `Duplicate entry: ${session} milk for this animal/group on ${date} is already recorded.` });
      }

      const log = {
        id: `m${Date.now()}`,
        date,
        session,
        animalId,
        quantity: Number(quantity.toFixed(2)),
        notes,
        recordedBy: user.fullName
      };
      MILK_LOGS.unshift(log);
      if (!ANIMAL_HISTORY[animalId]) ANIMAL_HISTORY[animalId] = { milk: [], health: [], breeding: [] };
      ANIMAL_HISTORY[animalId].milk.unshift({ date, session, qty: `${log.quantity} ${MILK_UNIT}` });
      return sendJson(res, 201, { log });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  // Health API
  if (pathname === '/api/health' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const records = HEALTH_RECORDS.filter((r) => {
      const a = ANIMALS.find((x) => x.id === r.animalId);
      if (!q) return true;
      return (a?.tagNumber.toLowerCase().includes(q) || r.issue.toLowerCase().includes(q) || r.treatment.toLowerCase().includes(q));
    }).map((r) => {
      const a = ANIMALS.find((x) => x.id === r.animalId);
      return { ...r, animalTag: a?.tagNumber || 'Unknown' };
    });
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = records.filter((r) => r.followUpDate && r.followUpDate >= today);
    return sendJson(res, 200, { records, upcoming });
  }

  if ((pathname === '/api/health' && req.method === 'POST') || (pathname.startsWith('/api/health/') && req.method === 'PUT')) {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    try {
      const body = await readBody(req);
      if (!body.animalId || !body.date || !body.issue) {
        return sendJson(res, 400, { error: 'Animal, date, and issue are required.' });
      }
      if (body.followUpDate && body.followUpDate < body.date) {
        return sendJson(res, 400, { error: 'Follow-up date cannot be earlier than record date.' });
      }
      if (req.method === 'POST') {
        const rec = { id: `h${Date.now()}`, ...body };
        HEALTH_RECORDS.unshift(rec);
        if (ANIMAL_HISTORY[rec.animalId]) ANIMAL_HISTORY[rec.animalId].health.unshift({ date: rec.date, type: rec.issue, notes: rec.treatment || rec.outcome });
        return sendJson(res, 201, { record: rec });
      }
      const id = pathname.split('/')[3];
      const idx = HEALTH_RECORDS.findIndex((r) => r.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Health record not found.' });
      HEALTH_RECORDS[idx] = { ...HEALTH_RECORDS[idx], ...body };
      return sendJson(res, 200, { record: HEALTH_RECORDS[idx] });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  // Feed API
  if (pathname === '/api/feed' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const from = url.searchParams.get('from') || '';
    const to = url.searchParams.get('to') || '';
    const records = FEED_RECORDS.filter((r) => {
      if (from && r.date < from) return false;
      if (to && r.date > to) return false;
      if (q && !r.target.toLowerCase().includes(q) && !r.feedType.toLowerCase().includes(q)) return false;
      return true;
    });
    const totalQuantity = records.reduce((sum, r) => sum + r.quantity, 0);
    return sendJson(res, 200, { totalQuantity: Number(totalQuantity.toFixed(2)), records });
  }

  if ((pathname === '/api/feed' && req.method === 'POST') || (pathname.startsWith('/api/feed/') && req.method === 'PUT')) {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    try {
      const body = await readBody(req);
      const qty = Number(body.quantity);
      const unit = (body.unit || 'kg').trim();
      if (!body.date || !body.target || !body.feedType || !Number.isFinite(qty) || qty <= 0) {
        return sendJson(res, 400, { error: 'Date, animal/group, feed type, and positive quantity are required.' });
      }
      if (req.method === 'POST') {
        const rec = { id: `f${Date.now()}`, ...body, quantity: qty, unit };
        FEED_RECORDS.unshift(rec);
        return sendJson(res, 201, { record: rec });
      }
      const id = pathname.split('/')[3];
      const idx = FEED_RECORDS.findIndex((r) => r.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Feed record not found.' });
      FEED_RECORDS[idx] = { ...FEED_RECORDS[idx], ...body, quantity: qty, unit };
      return sendJson(res, 200, { record: FEED_RECORDS[idx] });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  // Breeding & Calving API
  if (pathname === '/api/breeding' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const records = BREEDING_RECORDS.filter((r) => {
      const a = ANIMALS.find((x) => x.id === r.animalId);
      if (!q) return true;
      return (a?.tagNumber.toLowerCase().includes(q) || (r.sire || '').toLowerCase().includes(q) || r.outcome.toLowerCase().includes(q));
    }).map((r) => {
      const a = ANIMALS.find((x) => x.id === r.animalId);
      return { ...r, animalTag: a?.tagNumber || 'Unknown' };
    });
    const today = new Date().toISOString().slice(0, 10);
    const upcomingCalvings = records.filter((r) => r.expectedCalvingDate && !r.actualCalvingDate && r.expectedCalvingDate >= today);
    return sendJson(res, 200, { records, upcomingCalvings });
  }

  if ((pathname === '/api/breeding' && req.method === 'POST') || (pathname.startsWith('/api/breeding/') && req.method === 'PUT')) {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    try {
      const body = await readBody(req);
      if (!body.animalId || !body.serviceDate || !body.method) {
        return sendJson(res, 400, { error: 'Animal, service date, and method are required.' });
      }
      if (body.expectedCalvingDate && body.expectedCalvingDate < body.serviceDate) {
        return sendJson(res, 400, { error: 'Expected calving date cannot be before service date.' });
      }
      if (body.actualCalvingDate && body.actualCalvingDate < body.serviceDate) {
        return sendJson(res, 400, { error: 'Actual calving date cannot be before service date.' });
      }
      if (req.method === 'POST') {
        const rec = { id: `b${Date.now()}`, ...body };
        BREEDING_RECORDS.unshift(rec);
        if (ANIMAL_HISTORY[rec.animalId]) ANIMAL_HISTORY[rec.animalId].breeding.unshift({ date: rec.serviceDate, status: rec.outcome, notes: rec.calfDetails || rec.notes || '' });
        return sendJson(res, 201, { record: rec });
      }
      const id = pathname.split('/')[3];
      const idx = BREEDING_RECORDS.findIndex((r) => r.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Breeding record not found.' });
      BREEDING_RECORDS[idx] = { ...BREEDING_RECORDS[idx], ...body };
      return sendJson(res, 200, { record: BREEDING_RECORDS[idx] });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  // Customers, Sales & Payments API
  if (pathname === '/api/customers' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    const customers = CUSTOMERS.map((c) => {
      const custSales = SALES_RECORDS.filter((s) => s.customerId === c.id);
      const outstanding = custSales.reduce((sum, s) => sum + Math.max(0, s.total - s.paidAmount), 0);
      return { ...c, outstanding: Number(outstanding.toFixed(2)) };
    });
    return sendJson(res, 200, { currency: CURRENCY, customers });
  }

  if (pathname === '/api/customers' && req.method === 'POST') {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    try {
      const body = await readBody(req);
      if (!body.fullName || !body.phone || !body.deliveryArea) {
        return sendJson(res, 400, { error: 'Customer name, phone, and delivery area are required.' });
      }
      const customer = {
        id: `c${Date.now()}`,
        fullName: body.fullName.trim(),
        phone: body.phone.trim(),
        deliveryArea: body.deliveryArea.trim(),
        isActive: true
      };
      CUSTOMERS.unshift(customer);
      return sendJson(res, 201, { customer });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  if (pathname.startsWith('/api/customers/') && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    const id = pathname.split('/')[3];
    const customer = CUSTOMERS.find((c) => c.id === id);
    if (!customer) return sendJson(res, 404, { error: 'Customer not found.' });
    const history = SALES_RECORDS.filter((s) => s.customerId === id).map((s) => ({
      ...s,
      balance: Number((s.total - s.paidAmount).toFixed(2))
    }));
    const totalPurchased = history.reduce((sum, s) => sum + s.total, 0);
    const totalPaid = history.reduce((sum, s) => sum + s.paidAmount, 0);
    const outstanding = history.reduce((sum, s) => sum + s.balance, 0);
    return sendJson(res, 200, {
      currency: CURRENCY,
      customer,
      summary: {
        totalPurchased: Number(totalPurchased.toFixed(2)),
        totalPaid: Number(totalPaid.toFixed(2)),
        outstanding: Number(outstanding.toFixed(2))
      },
      history
    });
  }

  if (pathname === '/api/sales' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    const from = url.searchParams.get('from') || '';
    const to = url.searchParams.get('to') || '';
    const customerId = url.searchParams.get('customerId') || '';
    const paymentStatus = url.searchParams.get('paymentStatus') || '';

    const sales = SALES_RECORDS.filter((s) => {
      if (from && s.saleDate < from) return false;
      if (to && s.saleDate > to) return false;
      if (customerId && s.customerId !== customerId) return false;
      if (paymentStatus && s.paymentStatus !== paymentStatus) return false;
      return true;
    }).map((s) => {
      const c = CUSTOMERS.find((x) => x.id === s.customerId);
      return { ...s, customerName: c?.fullName || 'Unknown', balance: Number((s.total - s.paidAmount).toFixed(2)) };
    });

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalOutstanding = sales.reduce((sum, s) => sum + s.balance, 0);
    return sendJson(res, 200, { currency: CURRENCY, totalSales, totalOutstanding, sales });
  }

  if (pathname === '/api/sales' && req.method === 'POST') {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    try {
      const body = await readBody(req);
      const quantity = Number(body.quantity);
      const unitPrice = Number(body.unitPrice);
      const paidAmount = Number(body.paidAmount || 0);
      if (!body.saleDate || !body.customerId || !body.item || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(unitPrice) || unitPrice <= 0) {
        return sendJson(res, 400, { error: 'Date, customer, item, positive quantity, and positive unit price are required.' });
      }
      const total = Number((quantity * unitPrice).toFixed(2));
      if (!Number.isFinite(paidAmount) || paidAmount < 0 || paidAmount > total) {
        return sendJson(res, 400, { error: `Paid amount must be between 0 and ${total}.` });
      }
      const paymentStatus = paidAmount === 0 ? 'unpaid' : paidAmount >= total ? 'paid' : 'partial';
      const sale = { id: `s${Date.now()}`, saleDate: body.saleDate, customerId: body.customerId, item: body.item.trim(), quantity, unitPrice, total, paidAmount, paymentStatus };
      SALES_RECORDS.unshift(sale);
      return sendJson(res, 201, { sale });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  if (pathname.startsWith('/api/sales/') && pathname.endsWith('/pay') && req.method === 'POST') {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    const id = pathname.split('/')[3];
    const sale = SALES_RECORDS.find((s) => s.id === id);
    if (!sale) return sendJson(res, 404, { error: 'Sale not found.' });
    try {
      const body = await readBody(req);
      const amount = Number(body.amount);
      const remaining = Number((sale.total - sale.paidAmount).toFixed(2));
      if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
        return sendJson(res, 400, { error: `Payment amount must be between 0.01 and ${remaining}.` });
      }
      sale.paidAmount = Number((sale.paidAmount + amount).toFixed(2));
      sale.paymentStatus = sale.paidAmount >= sale.total ? 'paid' : 'partial';
      return sendJson(res, 200, { sale });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  if (pathname === '/api/expenses' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    const from = url.searchParams.get('from') || '';
    const to = url.searchParams.get('to') || '';
    const category = url.searchParams.get('category') || '';
    const rows = EXPENSE_RECORDS.filter((e) => (!from || e.date >= from) && (!to || e.date <= to) && (!category || e.category === category));
    const totalExpenses = rows.reduce((sum, e) => sum + e.amount, 0);
    return sendJson(res, 200, { currency: CURRENCY, totalExpenses: Number(totalExpenses.toFixed(2)), rows });
  }

  if (pathname === '/api/expenses' && req.method === 'POST') {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    try {
      const body = await readBody(req);
      const amount = Number(body.amount);
      if (!body.date || !body.category || !Number.isFinite(amount) || amount <= 0) {
        return sendJson(res, 400, { error: 'Date, category, and positive amount are required.' });
      }
      const expense = { id: `e${Date.now()}`, date: body.date, category: body.category.trim(), amount: Number(amount.toFixed(2)), payee: (body.payee || '').trim(), notes: (body.notes || '').trim() };
      EXPENSE_RECORDS.unshift(expense);
      return sendJson(res, 201, { expense });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  if (pathname === '/api/reports' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner']);
    if (!user) return;
    const from = url.searchParams.get('from') || '';
    const to = url.searchParams.get('to') || '';
    const inRange = (d) => (!from || d >= from) && (!to || d <= to);
    const today = new Date().toISOString().slice(0, 10);

    const milkInRange = MILK_LOGS.filter((m) => inRange(m.date));
    const milkByDay = {};
    const milkByAnimal = {};
    milkInRange.forEach((m) => {
      milkByDay[m.date] = (milkByDay[m.date] || 0) + m.quantity;
      const a = ANIMALS.find((x) => x.id === m.animalId);
      const label = a ? `${a.tagNumber}${a.name ? ' (' + a.name + ')' : ''}` : 'Bulk';
      milkByAnimal[label] = (milkByAnimal[label] || 0) + m.quantity;
    });

    const salesInRange = SALES_RECORDS.filter((s) => inRange(s.saleDate));
    const totalSales = salesInRange.reduce((sum, s) => sum + s.total, 0);
    const totalCollected = salesInRange.reduce((sum, s) => sum + s.paidAmount, 0);
    const totalOutstanding = salesInRange.reduce((sum, s) => sum + Math.max(0, s.total - s.paidAmount), 0);

    const expensesInRange = EXPENSE_RECORDS.filter((e) => inRange(e.date));
    const totalExpenses = expensesInRange.reduce((sum, e) => sum + e.amount, 0);

    const healthInRange = HEALTH_RECORDS.filter((h) => inRange(h.date));
    const upcomingFollowUps = HEALTH_RECORDS.filter((h) => h.followUpDate && h.followUpDate >= today);

    const breedingInRange = BREEDING_RECORDS.filter((b) => inRange(b.serviceDate));
    const upcomingCalvings = BREEDING_RECORDS.filter((b) => b.expectedCalvingDate && !b.actualCalvingDate && b.expectedCalvingDate >= today);

    return sendJson(res, 200, {
      unit: MILK_UNIT,
      currency: CURRENCY,
      milk: {
        total: Number(milkInRange.reduce((s, m) => s + m.quantity, 0).toFixed(2)),
        byDay: Object.entries(milkByDay).map(([date, qty]) => ({ date, qty: Number(qty.toFixed(2)) })),
        byAnimal: Object.entries(milkByAnimal).map(([animal, qty]) => ({ animal, qty: Number(qty.toFixed(2)) }))
      },
      sales: {
        total: Number(totalSales.toFixed(2)),
        collected: Number(totalCollected.toFixed(2)),
        outstanding: Number(totalOutstanding.toFixed(2))
      },
      finance: {
        income: Number(totalCollected.toFixed(2)),
        expenses: Number(totalExpenses.toFixed(2)),
        net: Number((totalCollected - totalExpenses).toFixed(2))
      },
      health: {
        eventsCount: healthInRange.length,
        upcomingCount: upcomingFollowUps.length
      },
      breeding: {
        eventsCount: breedingInRange.length,
        upcomingCalvingsCount: upcomingCalvings.length
      }
    });
  }

  // Admin Users API (owner only)
  const sanitizeUser = (u) => ({
    id: u.id,
    farmId: u.farmId,
    username: u.username,
    fullName: u.fullName,
    phone: u.phone,
    role: u.role,
    isActive: u.isActive,
    notes: u.notes || '',
    createdAt: u.createdAt,
    updatedAt: u.updatedAt
  });

  if (pathname === '/api/users' && req.method === 'GET') {
    const admin = requireRole(req, res, ['owner']);
    if (!admin) return;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const role = url.searchParams.get('role') || '';
    const status = url.searchParams.get('status') || '';

    const users = USERS.filter((u) => {
      if (u.farmId !== (admin.farmId || 'farm-1')) return false;
      if (role && u.role !== role) return false;
      if (status === 'active' && !u.isActive) return false;
      if (status === 'inactive' && u.isActive) return false;
      if (q && !u.fullName.toLowerCase().includes(q) && !u.username.toLowerCase().includes(q) && !u.phone.toLowerCase().includes(q)) return false;
      return true;
    }).map(sanitizeUser);
    return sendJson(res, 200, { users });
  }

  if (pathname === '/api/users' && req.method === 'POST') {
    const admin = requireRole(req, res, ['owner']);
    if (!admin) return;
    try {
      const body = await readBody(req);
      const fullName = (body.fullName || '').trim();
      const username = (body.username || '').trim().toLowerCase();
      const phone = (body.phone || '').trim();
      const role = (body.role || '').trim();
      if (!fullName || !username || !phone || !['owner', 'manager', 'staff'].includes(role)) {
        return sendJson(res, 400, { error: 'Full name, username, phone, and valid role are required.' });
      }
      if (USERS.some((u) => u.username === username)) {
        return sendJson(res, 400, { error: `Username "${username}" is already taken.` });
      }
      const tempPassword = crypto.randomBytes(16).toString('hex');
      const now = new Date().toISOString();
      const newUser = {
        id: `u${Date.now()}`,
        farmId: admin.farmId || 'farm-1',
        username,
        fullName,
        phone,
        role,
        isActive: body.isActive !== false && body.isActive !== 'false',
        notes: (body.notes || '').trim(),
        createdAt: now,
        updatedAt: now,
        passwordHash: hashPassword(tempPassword)
      };
      USERS.unshift(newUser);
      return sendJson(res, 201, { user: sanitizeUser(newUser) });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  if (pathname.startsWith('/api/users/') && req.method === 'PUT') {
    const admin = requireRole(req, res, ['owner']);
    if (!admin) return;
    const id = pathname.split('/')[3];
    const target = USERS.find((u) => u.id === id && u.farmId === (admin.farmId || 'farm-1'));
    if (!target) return sendJson(res, 404, { error: 'User not found.' });
    try {
      const body = await readBody(req);
      if (typeof body.isActive === 'boolean' && !body.isActive && target.id === admin.id) {
        return sendJson(res, 400, { error: 'You cannot deactivate your own account.' });
      }
      if (target.id === admin.id && body.role !== undefined && body.role !== 'owner') {
        return sendJson(res, 400, { error: 'You cannot remove your own owner role.' });
      }
      const activeOwners = USERS.filter((u) => u.farmId === target.farmId && u.role === 'owner' && u.isActive).length;
      const removingOwner = target.role === 'owner' && target.isActive && (
        (typeof body.isActive === 'boolean' && !body.isActive) ||
        (body.role !== undefined && body.role !== 'owner')
      );
      if (removingOwner && activeOwners <= 1) {
        return sendJson(res, 400, { error: 'Cannot remove or deactivate the last active owner.' });
      }
      if (body.fullName !== undefined) target.fullName = body.fullName.trim();
      if (body.phone !== undefined) target.phone = body.phone.trim();
      if (body.role !== undefined && ['owner', 'manager', 'staff'].includes(body.role)) target.role = body.role;
      if (body.notes !== undefined) target.notes = body.notes.trim();
      if (typeof body.isActive === 'boolean') {
        target.isActive = body.isActive;
        if (!body.isActive) {
          for (const [sid, sess] of sessions.entries()) {
            if (sess.user.id === target.id) sessions.delete(sid);
          }
        }
      }
      target.updatedAt = new Date().toISOString();
      return sendJson(res, 200, { user: sanitizeUser(target) });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  // Reminders API
  if (pathname === '/api/reminders' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    const status = url.searchParams.get('status') || '';
    const today = new Date().toISOString().slice(0, 10);
    const list = REMINDERS
      .filter((r) => !status || r.status === status)
      .map((r) => {
        const a = ANIMALS.find((x) => x.id === r.animalId);
        return {
          ...r,
          animalTag: a ? a.tagNumber : 'Herd',
          isOverdue: r.status === 'pending' && r.dueDate < today
        };
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    return sendJson(res, 200, { reminders: list });
  }

  if ((pathname === '/api/reminders' && req.method === 'POST') || (pathname.startsWith('/api/reminders/') && req.method === 'PUT')) {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    try {
      const body = await readBody(req);
      if (req.method === 'POST') {
        if (!body.title || !body.dueDate || !body.type) {
          return sendJson(res, 400, { error: 'Title, type, and due date are required.' });
        }
        const rem = {
          id: `rem${Date.now()}`,
          type: body.type,
          animalId: body.animalId || '',
          title: body.title.trim(),
          dueDate: body.dueDate,
          status: 'pending'
        };
        REMINDERS.unshift(rem);
        return sendJson(res, 201, { reminder: rem });
      }
      const id = pathname.split('/')[3];
      const idx = REMINDERS.findIndex((r) => r.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Reminder not found.' });
      REMINDERS[idx] = { ...REMINDERS[idx], ...body };
      return sendJson(res, 200, { reminder: REMINDERS[idx] });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  // Admin-only CSV Export API
  if (pathname === '/api/export' && req.method === 'GET') {
    const admin = requireRole(req, res, ['owner']);
    if (!admin) return;
    const type = (url.searchParams.get('type') || '').trim().toLowerCase();
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const toCsv = (headers, rows) => [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');

    let csv = '';
    if (type === 'animals') {
      csv = toCsv(['Tag Number', 'Name', 'Species', 'Breed', 'Sex', 'Birth Date', 'Status', 'Active', 'Notes'],
        ANIMALS.map((a) => [a.tagNumber, a.name, a.species, a.breed, a.sex, a.birthDate, a.status, a.isActive ? 'Yes' : 'No', a.notes]));
    } else if (type === 'milk') {
      csv = toCsv(['Date', 'Session', 'Animal/Group', `Quantity (${MILK_UNIT})`, 'Notes', 'Recorded By'],
        MILK_LOGS.map((m) => {
          const a = ANIMALS.find((x) => x.id === m.animalId);
          return [m.date, m.session, a ? a.tagNumber : m.animalId, m.quantity, m.notes, m.recordedBy];
        }));
    } else if (type === 'health') {
      csv = toCsv(['Date', 'Animal Tag', 'Issue', 'Symptoms', 'Treatment', 'Medicine', 'Veterinarian', 'Follow-up Date', 'Outcome', 'Notes'],
        HEALTH_RECORDS.map((h) => {
          const a = ANIMALS.find((x) => x.id === h.animalId);
          return [h.date, a?.tagNumber || h.animalId, h.issue, h.symptoms, h.treatment, h.medicine, h.vet, h.followUpDate, h.outcome, h.notes];
        }));
    } else if (type === 'breeding') {
      csv = toCsv(['Animal Tag', 'Service Date', 'Method', 'Sire', 'Outcome', 'Pregnancy Check Date', 'Expected Calving', 'Actual Calving', 'Calf Details', 'Notes'],
        BREEDING_RECORDS.map((b) => {
          const a = ANIMALS.find((x) => x.id === b.animalId);
          return [a?.tagNumber || b.animalId, b.serviceDate, b.method, b.sire, b.outcome, b.pregnancyCheckDate, b.expectedCalvingDate, b.actualCalvingDate, b.calfDetails, b.notes];
        }));
    } else if (type === 'sales') {
      csv = toCsv(['Sale Date', 'Customer', 'Item', 'Quantity', `Unit Price (${CURRENCY})`, `Total (${CURRENCY})`, `Paid (${CURRENCY})`, 'Payment Status'],
        SALES_RECORDS.map((s) => {
          const c = CUSTOMERS.find((x) => x.id === s.customerId);
          return [s.saleDate, c?.fullName || s.customerId, s.item, s.quantity, s.unitPrice, s.total, s.paidAmount, s.paymentStatus];
        }));
    } else if (type === 'expenses') {
      csv = toCsv(['Date', 'Category', 'Payee', `Amount (${CURRENCY})`, 'Notes'],
        EXPENSE_RECORDS.map((e) => [e.date, e.category, e.payee, e.amount, e.notes]));
    } else {
      return sendJson(res, 400, { error: 'Invalid export type. Use animals, milk, health, breeding, sales, or expenses.' });
    }

    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="dairysphere-${type}.csv"`
    });
    return res.end(csv);
  }

  // Livestock API
  if (pathname === '/api/livestock' && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const species = url.searchParams.get('species') || '';
    const status = url.searchParams.get('status') || '';
    const includeInactive = url.searchParams.get('includeInactive') === 'true';
    const list = ANIMALS.filter((a) => {
      if (!includeInactive && !a.isActive) return false;
      if (species && a.species !== species) return false;
      if (status && a.status !== status) return false;
      if (!q) return true;
      return (
        a.tagNumber.toLowerCase().includes(q) ||
        (a.name || '').toLowerCase().includes(q) ||
        (a.species || '').toLowerCase().includes(q) ||
        (a.breed || '').toLowerCase().includes(q)
      );
    });
    return sendJson(res, 200, { animals: list });
  }

  if (pathname === '/api/livestock' && req.method === 'POST') {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    try {
      const body = await readBody(req);
      const tagNumber = (body.tagNumber || '').trim();
      const species = (body.species || '').trim();
      const sex = (body.sex || '').trim();
      const status = (body.status || '').trim();
      if (!tagNumber || !species || !sex || !status) {
        return sendJson(res, 400, { error: 'Tag number, species, sex, and status are required.' });
      }
      if (ANIMALS.some((a) => a.tagNumber.toLowerCase() === tagNumber.toLowerCase())) {
        return sendJson(res, 400, { error: `Tag number "${tagNumber}" already exists.` });
      }
      const animal = {
        id: `a${Date.now()}`,
        tagNumber,
        name: (body.name || '').trim(),
        species,
        breed: (body.breed || '').trim(),
        sex,
        birthDate: body.birthDate || '',
        status,
        notes: (body.notes || '').trim(),
        isActive: true
      };
      ANIMALS.unshift(animal);
      ANIMAL_HISTORY[animal.id] = { milk: [], health: [], breeding: [] };
      return sendJson(res, 201, { animal });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  if (pathname.startsWith('/api/livestock/') && req.method === 'GET') {
    const user = requireRole(req, res, ['owner', 'manager', 'staff']);
    if (!user) return;
    const id = pathname.split('/')[3];
    const animal = ANIMALS.find((a) => a.id === id);
    if (!animal) return sendJson(res, 404, { error: 'Animal not found.' });
    const baseHistory = ANIMAL_HISTORY[id] || { milk: [], health: [], breeding: [] };
    const feed = FEED_RECORDS.filter((f) => f.animalId === id || f.target.includes(animal.tagNumber));
    return sendJson(res, 200, {
      animal,
      history: { ...baseHistory, feed }
    });
  }

  if (pathname.startsWith('/api/livestock/') && req.method === 'PUT') {
    const user = requireRole(req, res, ['owner', 'manager']);
    if (!user) return;
    const id = pathname.split('/')[3];
    const animal = ANIMALS.find((a) => a.id === id);
    if (!animal) return sendJson(res, 404, { error: 'Animal not found.' });
    try {
      const body = await readBody(req);
      const tagNumber = (body.tagNumber ?? animal.tagNumber).trim();
      if (!tagNumber) return sendJson(res, 400, { error: 'Tag number cannot be empty.' });
      if (ANIMALS.some((a) => a.id !== id && a.tagNumber.toLowerCase() === tagNumber.toLowerCase())) {
        return sendJson(res, 400, { error: `Tag number "${tagNumber}" already exists.` });
      }
      animal.tagNumber = tagNumber;
      animal.name = (body.name ?? animal.name).trim();
      animal.species = (body.species ?? animal.species).trim();
      animal.breed = (body.breed ?? animal.breed).trim();
      animal.sex = body.sex ?? animal.sex;
      animal.birthDate = body.birthDate ?? animal.birthDate;
      animal.status = body.status ?? animal.status;
      animal.notes = (body.notes ?? animal.notes).trim();
      if (typeof body.isActive === 'boolean') animal.isActive = body.isActive;
      return sendJson(res, 200, { animal });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }
  }

  // Static file serving
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(ROOT, safePath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`DairySphere server running at http://localhost:${PORT}`);
});
