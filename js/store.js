// Хранилище Renessans 3.
// Публичный контент (курсы, тесты, баннеры) приходит из data/content.json.
// Аккаунты, результаты, заявки и правки учителей хранятся в браузере (localStorage).
// Чтобы правки учителей увидели все — разработчик выгружает content.json в кабинете и коммитит его в репозиторий.

const KEY = 'renessans3:v1';
const SESSION = 'renessans3:session';

export const uid = (p = 'id') => p + '-' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

export async function hash(text) {
  const data = new TextEncoder().encode('r3::' + text);
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // запасной вариант для http без secure context
  let h = 2166136261;
  for (const b of data) { h ^= b; h = Math.imul(h, 16777619); }
  return 'f' + (h >>> 0).toString(16);
}

let state = null;
const listeners = new Set();

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
  listeners.forEach(fn => fn());
}
export const onChange = fn => listeners.add(fn);

// Стартовые аккаунты. В коде хранятся только хэши паролей.
const SEED_USERS = [
  { id: 'u-dev', login: 'admin', passHash: 'd614dea4f22fd215e82a5ae0243f852b56a19db5adb16f1f9c83a1860b2dc248', name: 'Разработчик', role: 'dev' },
  { id: 'u-teacher', login: 'teacher', passHash: '04b915571aa9503004aecbeb4fe799c6734a6ae24e1f65c59e579ebe69f4167a', name: 'Мадина Каримова', role: 'teacher', subject: 'Биология и химия на английском' },
  { id: 'u-teacher2', login: 'teacher2', passHash: '04b915571aa9503004aecbeb4fe799c6734a6ae24e1f65c59e579ebe69f4167a', name: 'Тимур Расулов', role: 'teacher', subject: 'Математика и физика' },
  { id: 'u-student', login: 'student', passHash: 'e1c3a06ded42983bf383a960f15a352af270325640f5019366c6bad3108baf43', name: 'Азиз Ученик', role: 'student', grade: '8' }
];
const OLD_ADMIN_HASH = 'e76b4ebf2ac5c821cfe857987f3b84f5b2743bf19fa59503a332448de776da6e';

const pickContent = c => ({
  tracks: c.tracks || [], courses: c.courses || [], tests: c.tests || [], banners: c.banners || []
});

export async function init() {
  let content = null;
  try {
    const r = await fetch('data/content.json?v=' + Date.now(), { cache: 'no-store' });
    if (r.ok) content = await r.json();
  } catch (e) { /* офлайн: работаем с локальной копией */ }

  try { state = JSON.parse(localStorage.getItem(KEY)); } catch { state = null; }
  let updated = false;

  if (!state) {
    if (!content) throw new Error('Не удалось загрузить data/content.json');
    state = {
      contentVersion: content.version, ...pickContent(content),
      users: [], results: [], applications: [], progress: {},
      settings: { teacherCode: 'TEACH-2027', strip: true }
    };
    const bios = Object.fromEntries((content.teachers || []).map(t => [t.id, t]));
    for (const u of SEED_USERS) {
      state.users.push({
        id: u.id, login: u.login, name: u.name, role: u.role, subject: u.subject || '', grade: u.grade || '',
        bio: bios[u.id]?.bio || '', pass: u.passHash, createdAt: Date.now()
      });
    }
    save();
  } else if (content && content.version > (state.contentVersion || 0)) {
    // вышла новая опубликованная версия контента — обновляем, аккаунты и результаты не трогаем
    Object.assign(state, pickContent(content), { contentVersion: content.version });
    for (const t of content.teachers || []) {
      const u = state.users.find(x => x.id === t.id);
      if (u) Object.assign(u, { name: t.name, subject: t.subject, bio: t.bio });
    }
    save();
    updated = true;
  }
  // старый пароль админа из первой версии заменяем на новый
  const admin = state.users.find(u => u.id === 'u-dev');
  if (admin && admin.pass === OLD_ADMIN_HASH) { admin.pass = SEED_USERS[0].passHash; save(); }
  return { updated };
}

export const db = () => state;
export const commit = () => save();

/* ---------- Сессия ---------- */
export function session() {
  try { return JSON.parse(localStorage.getItem(SESSION)) || {}; } catch { return {}; }
}
function setSession(s) { localStorage.setItem(SESSION, JSON.stringify(s)); listeners.forEach(fn => fn()); }
export function me() {
  const s = session();
  return state.users.find(u => u.id === s.userId) || null;
}
export function realMe() {
  const s = session();
  return state.users.find(u => u.id === (s.devId || s.userId)) || null;
}
export async function login(loginName, pass) {
  const u = state.users.find(x => x.login.toLowerCase() === String(loginName).trim().toLowerCase());
  if (!u) return { error: 'Такого логина нет' };
  if (u.blocked) return { error: 'Аккаунт заблокирован' };
  if (u.pass !== await hash(pass)) return { error: 'Неверный пароль' };
  setSession({ userId: u.id });
  return { user: u };
}
export function logout() { setSession({}); }
export async function register({ name, login: l, pass, role, code, grade, subject }) {
  l = String(l).trim();
  if (!/^[a-zA-Z0-9_.-]{3,24}$/.test(l)) return { error: 'Логин: 3–24 латинских буквы, цифры, точка, _ или -', field: 'login' };
  if (state.users.some(u => u.login.toLowerCase() === l.toLowerCase())) return { error: 'Этот логин уже занят', field: 'login' };
  if (String(pass).length < 6) return { error: 'Пароль — минимум 6 символов', field: 'pass' };
  if (role === 'teacher' && code !== state.settings.teacherCode) return { error: 'Неверный код учителя. Его выдаёт администратор.', field: 'code' };
  const u = { id: uid('u'), login: l, name: String(name).trim(), role: role === 'teacher' ? 'teacher' : 'student', grade: grade || '', subject: subject || '', bio: '', pass: await hash(pass), createdAt: Date.now() };
  state.users.push(u); save();
  setSession({ userId: u.id });
  return { user: u };
}
// Разработчик смотрит сайт глазами любого пользователя
export function impersonate(userId) {
  const real = realMe();
  if (!real || real.role !== 'dev') return;
  if (userId === real.id) setSession({ userId: real.id });
  else setSession({ userId, devId: real.id });
}

/* ---------- Выборки ---------- */
export const course = id => state.courses.find(c => c.id === id);
export const test = id => state.tests.find(t => t.id === id);
export const user = id => state.users.find(u => u.id === id);
export const track = id => state.tracks.find(t => t.id === id);
export const resultsOf = userId => state.results.filter(r => r.userId === userId).sort((a, b) => b.at - a.at);
export const resultsFor = testId => state.results.filter(r => r.testId === testId);
export const teachers = () => state.users.filter(u => u.role === 'teacher' && !u.blocked);

export function isDone(userId, lessonId) { return !!state.progress[userId]?.[lessonId]; }
export function markDone(userId, lessonId, v = true) {
  state.progress[userId] ||= {};
  if (v) state.progress[userId][lessonId] = Date.now(); else delete state.progress[userId][lessonId];
  save();
}

/* ---------- Проверка ответов ---------- */
const norm = s => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[₀-₉]/g, d => '0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(d)]).replace(',', '.');
export function isCorrect(q, ans) {
  if (q.type === 'text') return String(q.answer || '').split('|').some(a => norm(a) === norm(ans));
  const a = [...(ans || [])].sort().join(','), c = [...(q.correct || [])].sort().join(',');
  return a.length > 0 && a === c;
}
export function grade(t, answers) {
  let score = 0;
  const detail = t.questions.map(q => { const ok = isCorrect(q, answers[q.id]); if (ok) score++; return { id: q.id, ok }; });
  return { score, total: t.questions.length, detail };
}
export function saveResult(r) {
  const res = { id: uid('r'), at: Date.now(), ...r };
  state.results.push(res); save();
  return res;
}

/* ---------- Выгрузка контента для публикации ---------- */
export function exportContent() {
  return {
    version: (state.contentVersion || 0) + 1,
    banners: state.banners, tracks: state.tracks, courses: state.courses, tests: state.tests,
    teachers: teachers().map(u => ({ id: u.id, name: u.name, subject: u.subject, bio: u.bio }))
  };
}
export function exportAll() { return { ...state, exportedAt: new Date().toISOString() }; }
export function importAll(obj) {
  if (!obj || !Array.isArray(obj.users) || !Array.isArray(obj.courses)) throw new Error('Это не резервная копия Renessans 3');
  delete obj.exportedAt;
  state = obj; save();
}
export function resetAll() { localStorage.removeItem(KEY); localStorage.removeItem(SESSION); }
