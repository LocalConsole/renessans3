import * as S from './store.js';
import { icon, COLORS, TRACK_CLASS, SUBJECT_NAME } from './icons.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = () => $('#app');
const fmtDate = t => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtTime = t => new Date(t).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const initials = n => String(n || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const AV_COLORS = ['#0f7d45', '#2a63c9', '#d9601f', '#c8363d', '#221e1a', '#8a6d1d'];
const avColor = id => AV_COLORS[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % AV_COLORS.length];
const avatar = (u, cls = '') => `<span class="avatar ${cls}" style="background:${avColor(u?.id)}" aria-hidden="true">${esc(initials(u?.name))}</span>`;
const ROLE = { student: 'Ученик', teacher: 'Учитель', dev: 'Разработчик' };
const trackColor = id => ({ science: 'var(--green)', math: 'var(--blue)', president: 'var(--orange)', university: 'var(--red)' }[id] || 'var(--accent)');

export function toast(msg, ms = 2800) {
  $$('.toast').forEach(t => t.remove());
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), ms);
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti';
  const cols = ['#0f7d45', '#2a63c9', '#d9601f', '#f2b630', '#c8363d'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = cols[i % cols.length];
    p.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
    p.style.animationDelay = Math.random() * .4 + 's';
    box.append(p);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 4000);
}
function download(name, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* Мини-markdown для уроков */
function md(src) {
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '<code>$1</code>');
  const out = []; let list = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const line of String(src || '').split('\n')) {
    let m;
    if (/^##\s+/.test(line)) { close(); out.push(`<h2>${inline(line.replace(/^##\s+/, ''))}</h2>`); }
    else if ((m = line.match(/^[-*]\s+(.*)/))) { if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; } out.push(`<li>${inline(m[1])}</li>`); }
    else if ((m = line.match(/^\d+\.\s+(.*)/))) { if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; } out.push(`<li>${inline(m[1])}</li>`); }
    else if (/^>\s?/.test(line)) { close(); out.push(`<blockquote>${inline(line.replace(/^>\s?/, ''))}</blockquote>`); }
    else if (line.trim() === '') { close(); }
    else { close(); out.push(`<p>${inline(line)}</p>`); }
  }
  close();
  return out.join('');
}

/* ---------- Каркас: шапка, баннер-строка, футер ---------- */
function renderChrome() {
  const db = S.db(), u = S.me(), real = S.realMe();
  const active = db.banners.filter(b => b.active);
  const strip = $('#strip');
  if (db.settings.strip && active.length && !sessionStorage.getItem('r3:strip-closed')) {
    const items = active.map(b => `<span><i class="dot"></i>${esc(b.tag)}: ${esc(b.title)} — <a href="${linkOf(b.link)}">${esc(b.cta)}</a></span>`).join('');
    strip.innerHTML = `<div class="promo-strip" role="region" aria-label="Объявления"><div class="wrap"><div class="ticker"><div class="ticker-in">${items}${items}${items}${items}</div></div><button class="x" aria-label="Скрыть объявления">×</button></div></div>`;
    $('.x', strip).onclick = () => { sessionStorage.setItem('r3:strip-closed', '1'); strip.innerHTML = ''; };
  } else strip.innerHTML = '';

  const links = [['#/courses', 'Курсы'], ['#/tests', 'Тесты'], ['#/s/teachers', 'Учителя'], ['#/s/apply', 'Записаться']];
  const cab = u ? (u.role === 'dev' ? '#/dev' : u.role === 'teacher' ? '#/teach' : '#/me') : '#/login';
  $('#nav').innerHTML = `
    <div class="wrap">
      <a class="logo" href="#/" aria-label="Renessans 3 — на главную"><span class="logo-mark">R3</span>Renessans 3</a>
      <ul class="nav-links" id="nav-links">
        ${links.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}
        ${u ? `<li><a href="${cab}">Кабинет</a></li>` : ''}
      </ul>
      <div class="nav-actions">
        ${u ? `<a class="user-chip" href="${cab}">${avatar(u)}<span class="nm">${esc(u.name.split(' ')[0])}</span><span class="role-badge rb-${u.role}">${ROLE[u.role]}</span></a>`
            : `<a class="btn btn-dark btn-sm" href="#/login">Войти</a>`}
        <button class="burger" aria-label="Меню" aria-expanded="false" aria-controls="nav-links"><span></span><span></span><span></span></button>
      </div>
    </div>`;
  const burger = $('.burger'), nl = $('#nav-links');
  burger.onclick = () => { const o = nl.classList.toggle('open'); burger.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; };
  nl.onclick = e => { if (e.target.closest('a')) { nl.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; } };
  const path = location.hash.split('?')[0];
  $$('a', nl).forEach(a => { if (path.startsWith(a.getAttribute('href')) && a.getAttribute('href') !== '#/') a.classList.add('on'); });

  // Панель разработчика: смотреть сайт глазами любого пользователя
  const bar = $('#devbar');
  if (real?.role === 'dev') {
    const opts = db.users.map(x => `<option value="${x.id}" ${x.id === u?.id ? 'selected' : ''}>${esc(x.name)} · ${ROLE[x.role]}</option>`).join('');
    bar.innerHTML = `<div class="dev-bar" role="region" aria-label="Режим разработчика"><span>DEV</span><label class="sr" for="dev-as">Смотреть как</label><select id="dev-as">${opts}</select><a class="btn btn-sm btn-primary" href="#/dev">Панель</a></div>`;
    $('#dev-as').onchange = e => { S.impersonate(e.target.value); toast('Вы смотрите сайт как: ' + S.me().name); route(); };
  } else bar.innerHTML = '';

  $('#footer').innerHTML = `
    <div class="wrap">
      <div class="footer-top">
        <div>
          <div class="big">Renessans 3</div>
          <p style="margin-top:20px;max-width:420px">Учебный центр: Science на английском, математика, подготовка в Президентскую школу и в вуз.</p>
        </div>
        <ul aria-label="Разделы">
          <li><a href="#/courses">Курсы</a></li><li><a href="#/tests">Тесты</a></li>
          <li><a href="#/s/apply">Записаться на пробный урок</a></li><li><a href="${cab}">${u ? 'Кабинет' : 'Войти'}</a></li>
        </ul>
      </div>
      <div class="footer-bottom"><span>© ${new Date().getFullYear()} Renessans 3</span><span>Science · Math · Prep</span></div>
    </div>`;
}
const linkOf = l => !l ? '#/' : l.startsWith('#/') ? l : l.startsWith('#') ? '#/s/' + l.slice(1) : l;

/* ---------- Главная ---------- */
function viewHome(section) {
  const db = S.db();
  const banners = db.banners.filter(b => b.active);
  const tCount = db.tests.filter(t => t.published).length;
  const lCount = db.courses.reduce((a, c) => a + c.lessons.length, 0);
  const tracks = db.tracks.map(t => {
    const first = db.courses.find(c => c.track === t.id);
    return `<a class="track ${TRACK_CLASS[t.id] || ''}" href="#/courses/${t.id}">
      <span class="ico">${icon(t.id)}</span>
      <h3>${esc(t.title)}</h3><p>${esc(t.short)}</p>
      <span class="go">${first ? first.lessons.length + ' урока в первом курсе' : 'Открыть'} <i>→</i></span></a>`;
  }).join('');
  const teachers = S.teachers().map(u => `<article class="teacher">${avatar(u)}<h3>${esc(u.name)}</h3><div class="subj">${esc(u.subject)}</div><p class="muted">${esc(u.bio)}</p></article>`).join('');
  const demo = db.tests.find(t => t.id === 't-bio-cell') || db.tests[0];

  app().innerHTML = `
  <section class="hero" aria-labelledby="hero-h">
    <div class="wrap">
      <div data-enter>
        <span class="eyebrow"><b>Набор открыт</b> Первое занятие — бесплатно</span>
        <h1 id="hero-h">Science на <span class="hl">английском</span> и&nbsp;математика <span class="h1-sub">Подготовка в Президентскую школу и в вуз</span></h1>
        <p class="hero-sub">Биология, химия и физика на английском языке, алгебра и геометрия. Уроки, словарь терминов и тесты с разбором — в одном кабинете.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#/s/apply">Записаться на пробный урок <span class="arr">→</span></a>
          <a class="btn btn-ghost" href="#/test/${demo?.id || ''}">Пройти тест</a>
        </div>
        <div class="hero-facts">
          <div><b>${db.tracks.length}</b>направления</div>
          <div><b>${lCount}</b>уроков</div>
          <div><b>${tCount}</b>тестов с разбором</div>
        </div>
      </div>
      <div class="orbit-stage" id="orbit" aria-hidden="false">
        <div class="ring"></div><div class="ring r2"></div><div class="ring r3"></div>
        <div class="spin">
          <div class="planet" style="left:50%;top:0">${icon('biology')}</div>
          <div class="planet" style="left:100%;top:50%">${icon('chemistry')}</div>
          <div class="planet" style="left:50%;top:100%">${icon('physics')}</div>
          <div class="planet" style="left:0;top:50%">${icon('math')}</div>
        </div>
        <div class="spin s2">
          <div class="planet" style="left:85%;top:15%">${icon('president')}</div>
          <div class="planet" style="left:15%;top:85%">${icon('university')}</div>
        </div>
        <div class="spin s3">
          <div class="planet" style="left:50%;top:0;background:var(--yellow)"></div>
          <div class="planet" style="left:50%;top:100%;background:var(--accent)"></div>
        </div>
        <div class="orbit-core"><span>R3</span></div>
        <button class="pause-btn" aria-label="Остановить анимацию" aria-pressed="false">❚❚</button>
      </div>
    </div>
  </section>

  <section class="section" id="tracks" aria-labelledby="tracks-h" style="padding-top:40px">
    <div class="wrap">
      <div class="section-head">
        <div><span class="kicker">Направления</span><h2 id="tracks-h">Четыре направления обучения</h2></div>
        <p>Выберите направление — внутри курсы с уроками, словарём и тестами. Прогресс сохраняется в кабинете ученика.</p>
      </div>
      <div class="tracks">${tracks}</div>
    </div>
  </section>

  <section class="section" id="how" aria-labelledby="how-h" style="background:var(--surface)">
    <div class="wrap split">
      <div>
        <span class="kicker">Science in English</span>
        <h2 id="how-h">Естественные науки на английском языке</h2>
        <ol class="steps">
          <li><b>01</b><div><h4>Урок на английском</h4><p>Короткий текст, формулы и примеры. Каждый термин — с переводом по нажатию.</p></div></li>
          <li><b>02</b><div><h4>Словарь урока</h4><p>Карточки терминов: английский на одной стороне, русский на другой.</p></div></li>
          <li><b>03</b><div><h4>Тест с разбором</h4><p>Сразу после сдачи — оценка и объяснение к каждому вопросу.</p></div></li>
        </ol>
      </div>
      <div class="lesson-demo">
        <div class="bar"><span class="pill c" style="--c:var(--green)">Biology · Lesson 1</span><span>нажмите на термин</span></div>
        <h3>What is a cell?</h3>
        <p>The <button class="term" data-tr="клетка">cell</button> is the smallest unit of life. Its control centre is the <button class="term" data-tr="ядро">nucleus</button>, which holds the DNA. A thin <button class="term" data-tr="мембрана">membrane</button> controls what goes in and out.</p>
        <div class="formula">6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂</div>
        <a class="link" href="#/lesson/c-bio/l-bio-1">Открыть урок полностью →</a>
      </div>
    </div>
  </section>

  <section class="section" id="promo" aria-labelledby="promo-h">
    <div class="wrap">
      ${banners.length ? `<h2 class="sr" id="promo-h">Объявления</h2>
      <div id="ad"></div>
      ${banners.length > 1 ? `<div class="ad-dots" role="group" aria-label="Выбор объявления">${banners.map((b, i) => `<button aria-label="Объявление ${i + 1}" aria-current="${i === 0}"></button>`).join('')}</div>` : ''}` : ''}
    </div>
  </section>

  <section class="section" id="try" aria-labelledby="try-h" style="padding-top:0">
    <div class="wrap">
      <div class="quiz-card">
        <div class="section-head" style="margin-bottom:28px">
          <div><span class="kicker" style="color:#b8afa6">Попробуйте сейчас</span><h2 id="try-h">Три вопроса по биологии на английском</h2></div>
          <p class="muted">Без регистрации. Полные тесты с таймером и историей — в кабинете ученика.</p>
        </div>
        <div id="mini-quiz"></div>
      </div>
    </div>
  </section>

  <section class="section" id="teachers" aria-labelledby="teachers-h" style="padding-top:0">
    <div class="wrap">
      <div class="section-head"><div><span class="kicker">Команда</span><h2 id="teachers-h">Учителя центра</h2></div>
      <p>У каждого учителя свой кабинет: он пишет уроки, составляет и меняет тесты, видит результаты учеников.</p></div>
      <div class="teachers">${teachers}<a class="teacher join" href="#/register"><span class="avatar" aria-hidden="true">+</span><h3>Вы учитель?</h3><p class="muted" style="margin:6px 0 16px">Зарегистрируйтесь с кодом центра — получите кабинет для уроков и тестов.</p><span class="link" style="margin-top:auto">Создать кабинет учителя →</span></a></div>
    </div>
  </section>

  <section class="section" id="apply" aria-labelledby="apply-h" style="background:var(--surface)">
    <div class="wrap apply">
      <div>
        <span class="kicker">Пробный урок</span>
        <h2 id="apply-h">Запишитесь на бесплатное пробное занятие</h2>
        <p class="muted" style="margin-top:20px;max-width:440px">Оставьте заявку — администратор свяжется, подберёт группу по уровню и направлению и назначит время первого урока.</p>
      </div>
      <form class="form" id="apply-form" novalidate>
        <div class="row2">
          <div class="field"><label for="a-name">Имя ученика</label><input id="a-name" name="name" autocomplete="name" required><div class="err" id="a-name-err"></div></div>
          <div class="field"><label for="a-grade">Класс</label><select id="a-grade" name="grade">${Array.from({ length: 8 }, (_, i) => `<option>${i + 4}</option>`).join('')}<option>Выпускник</option></select></div>
        </div>
        <div class="field"><label for="a-phone">Телефон или Telegram</label><input id="a-phone" name="contact" autocomplete="tel" required><div class="err" id="a-phone-err"></div></div>
        <div class="field"><label for="a-track">Направление</label><select id="a-track" name="track">${db.tracks.map(t => `<option value="${t.id}">${esc(t.title)}</option>`).join('')}</select></div>
        <div class="field"><label for="a-msg">Комментарий</label><textarea id="a-msg" name="msg" placeholder="Например: готовимся в Президентскую школу в этом году"></textarea></div>
        <button class="btn btn-primary" type="submit">Отправить заявку <span class="arr">→</span></button>
        <div id="apply-ok" aria-live="polite"></div>
      </form>
    </div>
  </section>`;

  // Термины
  $$('.term').forEach(b => b.onclick = () => { const o = b.dataset.open === 'true'; $$('.term').forEach(x => x.dataset.open = 'false'); b.dataset.open = String(!o); });
  // Пауза орбиты
  const pb = $('.pause-btn');
  pb.onclick = () => { const p = $('#orbit').classList.toggle('paused'); pb.setAttribute('aria-pressed', p); pb.textContent = p ? '▶' : '❚❚'; pb.setAttribute('aria-label', p ? 'Запустить анимацию' : 'Остановить анимацию'); };
  // Баннеры
  if (banners.length) {
    let i = 0;
    const show = n => {
      i = n; const b = banners[i];
      $('#ad').innerHTML = `<div class="ad-banner ${esc(b.tone)}" style="animation:fadein .5s var(--ease)">
        <div><span class="tag">${esc(b.tag)}</span><h2 id="promo-h-${i}">${esc(b.title)}</h2><p>${esc(b.text)}</p>
        <a class="btn" href="${linkOf(b.link)}">${esc(b.cta)} <span class="arr">→</span></a></div>
        <div class="ad-shapes" aria-hidden="true"><span></span><span></span><span></span></div></div>`;
      $$('.ad-dots button').forEach((d, k) => d.setAttribute('aria-current', k === i));
    };
    show(0);
    $$('.ad-dots button').forEach((d, k) => d.onclick = () => show(k));
  }
  // Мини-тест
  if (demo) miniQuiz($('#mini-quiz'), demo);
  // Заявка
  $('#apply-form').onsubmit = e => {
    e.preventDefault();
    const f = e.target, name = f.name.value.trim(), contact = f.contact.value.trim();
    $('#a-name-err').textContent = name ? '' : 'Напишите имя';
    $('#a-phone-err').textContent = contact.length >= 5 ? '' : 'Укажите телефон или Telegram';
    if (!name || contact.length < 5) return;
    S.db().applications.push({ id: S.uid('a'), name, contact, grade: f.grade.value, track: f.track.value, msg: f.msg.value.trim(), at: Date.now(), status: 'new' });
    S.commit();
    f.reset();
    $('#apply-ok').innerHTML = `<div class="notice">Заявка принята, ${esc(name)}. Администратор свяжется с вами.</div>`;
  };
  if (section) requestAnimationFrame(() => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' }));
}

function miniQuiz(root, t) {
  const qs = t.questions.filter(q => q.type === 'single').slice(0, 3);
  let i = 0, score = 0;
  const draw = () => {
    if (i >= qs.length) {
      root.innerHTML = `<div style="text-align:center;padding:20px 0"><h3 style="font-size:clamp(28px,4vw,44px)">${score} из ${qs.length}</h3>
        <p class="muted" style="margin:12px 0 24px">${score === qs.length ? 'Отлично! Вы готовы к нашим курсам.' : 'Неплохо — на курсе разберём остальное.'}</p>
        <div class="hero-actions" style="justify-content:center"><a class="btn btn-primary" href="#/test/${t.id}">Пройти полный тест</a><button class="btn btn-ghost" style="color:var(--bg);border-color:rgba(255,255,255,.2)" id="mq-again">Ещё раз</button></div></div>`;
      if (score === qs.length) confetti();
      $('#mq-again', root).onclick = () => { i = 0; score = 0; draw(); };
      return;
    }
    const q = qs[i];
    root.innerHTML = `<div class="progress"><i style="width:${pct(i, qs.length)}%"></i></div>
      <p class="muted" style="margin-bottom:10px">Вопрос ${i + 1} из ${qs.length}</p>
      <h3 style="font-size:clamp(20px,2.4vw,28px);margin-bottom:22px;line-height:1.25">${esc(q.text)}</h3>
      <div class="opts">${q.options.map((o, k) => `<button class="opt" data-k="${k}"><span class="k">${'ABCD'[k]}</span>${esc(o)}</button>`).join('')}</div>
      <p class="muted" id="mq-exp" style="margin-top:16px;min-height:26px" aria-live="polite"></p>`;
    $$('.opt', root).forEach(b => b.onclick = () => {
      const k = +b.dataset.k, ok = q.correct.includes(k);
      $$('.opt', root).forEach(x => { x.disabled = true; if (q.correct.includes(+x.dataset.k)) x.classList.add('ok'); });
      if (!ok) b.classList.add('bad'); else score++;
      $('#mq-exp', root).textContent = (ok ? 'Верно. ' : 'Неверно. ') + (q.explain || '');
      setTimeout(() => { i++; draw(); }, 1700);
    });
  };
  draw();
}

/* ---------- Курсы ---------- */
function viewCourses(trackId) {
  const db = S.db(), u = S.me();
  const list = db.courses.filter(c => !trackId || c.track === trackId);
  app().innerHTML = `<div class="page"><div class="wrap">
    <div class="page-head"><div><div class="crumbs"><a href="#/">Главная</a>/<span>Курсы</span></div><h1>Курсы</h1></div></div>
    <div class="filters" role="group" aria-label="Направление">
      <button class="chip" data-t="" aria-pressed="${!trackId}">Все</button>
      ${db.tracks.map(t => `<button class="chip" data-t="${t.id}" aria-pressed="${trackId === t.id}">${esc(t.title)}</button>`).join('')}
    </div>
    <div class="grid">${list.map(c => courseCard(c, u)).join('') || '<div class="empty">Курсов в этом направлении пока нет.</div>'}</div>
  </div></div>`;
  $$('.chip').forEach(b => b.onclick = () => location.hash = b.dataset.t ? '#/courses/' + b.dataset.t : '#/courses');
}
function courseCard(c, u) {
  const t = S.track(c.track), teacher = S.user(c.teacherId);
  const done = u ? c.lessons.filter(l => S.isDone(u.id, l.id)).length : 0;
  return `<a class="card" href="#/course/${c.id}" style="--c:${trackColor(c.track)}">
    <div style="width:52px;height:52px;border-radius:16px;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 12%,transparent)"><span style="width:30px;height:30px;display:block">${icon(c.subject)}</span></div>
    <div class="meta"><span class="pill c">${esc(t?.title || '')}</span><span>${esc(c.level)}</span></div>
    <h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p>
    <div class="foot"><span class="muted">${c.lessons.length} урок(ов)${teacher ? ' · ' + esc(teacher.name) : ''}</span>${u ? `<span class="pill">${done}/${c.lessons.length}</span>` : ''}</div>
  </a>`;
}
function viewCourse(id) {
  const c = S.course(id), u = S.me();
  if (!c) return notFound();
  const t = S.track(c.track), teacher = S.user(c.teacherId);
  const done = u ? c.lessons.filter(l => S.isDone(u.id, l.id)).length : 0;
  const tests = [...new Set(c.lessons.map(l => l.testId).filter(Boolean))].map(S.test).filter(x => x?.published);
  app().innerHTML = `<div class="page"><div class="wrap">
    <div class="crumbs"><a href="#/">Главная</a>/<a href="#/courses">Курсы</a>/<a href="#/courses/${c.track}">${esc(t?.title)}</a></div>
    <div class="course-hero" style="--c:${trackColor(c.track)}">
      <div><div class="meta" style="margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap"><span class="pill c">${esc(t?.title)}</span><span class="pill">${esc(c.level)}</span></div>
      <h1 style="font-size:clamp(28px,4vw,48px)">${esc(c.title)}</h1><p class="muted" style="margin:14px 0 0;max-width:620px">${esc(c.desc)}</p>
      ${teacher ? `<div style="display:flex;gap:10px;align-items:center;margin-top:20px">${avatar(teacher)}<span>${esc(teacher.name)}<br><span class="muted" style="font-size:14px">${esc(teacher.subject)}</span></span></div>` : ''}
      ${u ? `<div style="margin-top:22px;max-width:360px"><div class="progress" style="margin:0 0 6px"><i style="width:${pct(done, c.lessons.length)}%"></i></div><span class="muted" style="font-size:14px">Пройдено ${done} из ${c.lessons.length}</span></div>` : ''}
      </div>
      <div class="ico">${icon(c.subject)}</div>
    </div>
    <h2 style="font-size:24px;margin:32px 0 16px">Уроки</h2>
    <ul class="lesson-list">${c.lessons.map((l, i) => `<li><a class="lesson-item ${u && S.isDone(u.id, l.id) ? 'done' : ''}" href="#/lesson/${c.id}/${l.id}"><span class="n">${u && S.isDone(u.id, l.id) ? '✓' : i + 1}</span><span><b>${esc(l.title)}</b><br><span class="muted" style="font-size:14px">${(l.vocab || []).length} терминов${l.testId ? ' · есть тест' : ''}</span></span><span aria-hidden="true">→</span></a></li>`).join('')}</ul>
    ${tests.length ? `<h2 style="font-size:24px;margin:40px 0 16px">Тесты курса</h2><div class="grid">${tests.map(testCard).join('')}</div>` : ''}
  </div></div>`;
}
function viewLesson(cid, lid) {
  const c = S.course(cid), u = S.me();
  const idx = c?.lessons.findIndex(l => l.id === lid);
  if (!c || idx < 0) return notFound();
  const l = c.lessons[idx], next = c.lessons[idx + 1], prev = c.lessons[idx - 1];
  const t = l.testId ? S.test(l.testId) : null;
  const done = u && S.isDone(u.id, l.id);
  app().innerHTML = `<div class="page"><div class="wrap">
    <div class="crumbs"><a href="#/courses">Курсы</a>/<a href="#/course/${c.id}">${esc(c.title)}</a>/<span>Урок ${idx + 1}</span></div>
    <div class="page-head"><h1>${esc(l.title)}</h1></div>
    <div class="lesson-layout">
      <article class="prose">${md(l.body)}
        <div class="q-nav" style="margin-top:36px;border-top:1px solid var(--line);padding-top:24px">
          ${prev ? `<a class="btn btn-ghost" href="#/lesson/${c.id}/${prev.id}">← ${esc(prev.title)}</a>` : '<span></span>'}
          ${next ? `<a class="btn btn-dark" href="#/lesson/${c.id}/${next.id}">${esc(next.title)} <span class="arr">→</span></a>` : `<a class="btn btn-dark" href="#/course/${c.id}">К курсу</a>`}
        </div>
      </article>
      <aside class="side">
        ${(l.vocab || []).length ? `<div class="panel" style="margin:0"><h2 style="font-size:18px">Словарь урока</h2>
          <button class="flip" id="flip" aria-pressed="false" aria-label="Карточка: нажмите, чтобы перевернуть"><div class="flip-in"><div class="flip-face" id="ff"></div><div class="flip-face back" id="fb"></div></div></button>
          <div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 16px"><button class="icon-btn" id="fprev" aria-label="Предыдущая карточка">←</button><span class="muted" id="fn" style="font-size:14px"></span><button class="icon-btn" id="fnext" aria-label="Следующая карточка">→</button></div>
          <ul class="vocab">${l.vocab.map(([en, ru]) => `<li><b>${esc(en)}</b><span class="muted">${esc(ru)}</span></li>`).join('')}</ul></div>` : ''}
        <div class="panel" style="margin:0">
          ${u ? `<button class="btn ${done ? 'btn-ghost' : 'btn-primary'}" id="done" style="width:100%">${done ? '✓ Урок пройден' : 'Отметить урок пройденным'}</button>`
              : `<p class="muted" style="font-size:15px;margin-bottom:14px">Войдите, чтобы сохранять прогресс.</p><a class="btn btn-dark" style="width:100%" href="#/login">Войти</a>`}
          ${t && t.published ? `<a class="btn btn-ghost" style="width:100%;margin-top:10px" href="#/test/${t.id}">Тест по уроку →</a>` : ''}
        </div>
      </aside>
    </div></div></div>`;
  if ((l.vocab || []).length) {
    let k = 0; const f = $('#flip');
    const draw = () => { $('#ff').textContent = l.vocab[k][0]; $('#fb').textContent = l.vocab[k][1]; $('#fn').textContent = `${k + 1} / ${l.vocab.length}`; f.setAttribute('aria-pressed', 'false'); };
    f.onclick = () => f.setAttribute('aria-pressed', f.getAttribute('aria-pressed') !== 'true');
    $('#fprev').onclick = () => { k = (k - 1 + l.vocab.length) % l.vocab.length; draw(); };
    $('#fnext').onclick = () => { k = (k + 1) % l.vocab.length; draw(); };
    draw();
  }
  if (u) $('#done').onclick = () => { S.markDone(u.id, l.id, !done); if (!done) toast('Урок отмечен пройденным'); viewLesson(cid, lid); };
}

/* ---------- Тесты ---------- */
function testCard(t) {
  const author = S.user(t.teacherId), u = S.me();
  const best = u ? Math.max(-1, ...S.resultsOf(u.id).filter(r => r.testId === t.id).map(r => pct(r.score, r.total))) : -1;
  return `<a class="card" href="#/test/${t.id}" style="--c:${trackColor(t.track)}">
    <div class="meta"><span class="pill c">${esc(SUBJECT_NAME[t.subject] || t.subject)}</span><span>${t.questions.length} вопр. · ${t.timeLimit ? t.timeLimit + ' мин' : 'без таймера'}</span></div>
    <h3>${esc(t.title)}</h3>
    <div class="foot"><span class="muted">${author ? esc(author.name) : ''}</span>${best >= 0 ? `<span class="pill" style="background:color-mix(in srgb,var(--green) 12%,transparent);color:var(--green)">лучший ${best}%</span>` : '<span class="link">Начать →</span>'}</div>
  </a>`;
}
function viewTests(filter) {
  const db = S.db();
  const list = db.tests.filter(t => t.published && (!filter || t.track === filter));
  app().innerHTML = `<div class="page"><div class="wrap">
    <div class="page-head"><div><div class="crumbs"><a href="#/">Главная</a>/<span>Тесты</span></div><h1>Тесты</h1></div><p class="muted" style="max-width:420px">После сдачи — результат и разбор каждого вопроса. История попыток сохраняется в кабинете.</p></div>
    <div class="filters" role="group" aria-label="Направление">
      <button class="chip" data-t="" aria-pressed="${!filter}">Все</button>
      ${db.tracks.map(t => `<button class="chip" data-t="${t.id}" aria-pressed="${filter === t.id}">${esc(t.title)}</button>`).join('')}
    </div>
    <div class="grid">${list.map(testCard).join('') || '<div class="empty">Тестов пока нет.</div>'}</div>
  </div></div>`;
  $$('.chip').forEach(b => b.onclick = () => viewTests(b.dataset.t));
}

let runTimer = null;
function viewTest(id) {
  const t = S.test(id), u = S.me();
  if (!t || (!t.published && !(u && (u.role !== 'student')))) return notFound();
  const tries = u ? S.resultsOf(u.id).filter(r => r.testId === t.id) : [];
  app().innerHTML = `<div class="page"><div class="wrap test-shell">
    <div class="crumbs"><a href="#/tests">Тесты</a>/<span>${esc(t.title)}</span></div>
    <div class="q-card" style="text-align:center;padding:clamp(32px,6vw,64px)">
      <div style="width:84px;height:84px;margin:0 auto 24px;border-radius:24px;display:grid;place-items:center;background:color-mix(in srgb,${trackColor(t.track)} 12%,transparent)"><span style="width:48px;display:block">${icon(t.subject)}</span></div>
      <h1 style="font-size:clamp(26px,3.6vw,40px);margin-bottom:14px">${esc(t.title)}</h1>
      <p class="muted">${t.questions.length} вопросов · ${t.timeLimit ? 'время: ' + t.timeLimit + ' мин' : 'без ограничения времени'}${!t.published ? ' · <b style="color:var(--orange)">черновик</b>' : ''}</p>
      ${!u ? `<p class="muted" style="margin-top:10px;font-size:15px">Можно пройти без входа, но результат не сохранится. <a class="link" href="#/login">Войти</a></p>` : ''}
      ${tries.length ? `<p style="margin-top:10px;font-size:15px">Попыток: ${tries.length} · лучший результат ${Math.max(...tries.map(r => pct(r.score, r.total)))}%</p>` : ''}
      <button class="btn btn-primary" id="start" style="margin-top:28px">Начать тест <span class="arr">→</span></button>
    </div></div></div>`;
  $('#start').onclick = () => runTest(t);
}
function runTest(t) {
  const u = S.me(), answers = {}, started = Date.now();
  let i = 0, left = t.timeLimit ? t.timeLimit * 60 : 0;
  clearInterval(runTimer);
  const finish = () => {
    clearInterval(runTimer);
    const g = S.grade(t, answers);
    const r = { testId: t.id, userId: u?.id || null, score: g.score, total: g.total, answers, detail: g.detail, duration: Math.round((Date.now() - started) / 1000) };
    const saved = u ? S.saveResult(r) : { ...r, id: 'guest', at: Date.now() };
    sessionStorage.setItem('r3:last', JSON.stringify(saved));
    location.hash = '#/result/' + saved.id;
  };
  const draw = () => {
    const q = t.questions[i], a = answers[q.id];
    app().innerHTML = `<div class="page"><div class="wrap test-shell">
      <div class="test-top"><span>${esc(t.title)}</span>${t.timeLimit ? `<span class="timer" id="timer" role="timer" aria-label="Осталось времени"></span>` : ''}</div>
      <div class="progress"><i style="width:${pct(Object.keys(answers).length, t.questions.length)}%"></i></div>
      <div class="q-card" key="${i}">
        <p class="muted" style="margin-bottom:10px;font-size:14px">Вопрос ${i + 1} из ${t.questions.length}${q.type === 'multi' ? ' · несколько ответов' : ''}</p>
        <h2>${esc(q.text)}</h2>
        ${q.type === 'text'
          ? `<div class="field"><label class="sr" for="ans">Ваш ответ</label><input id="ans" autocomplete="off" placeholder="Введите ответ" value="${esc(a || '')}"></div>`
          : `<div class="opts">${q.options.map((o, k) => `<button class="opt" data-k="${k}" aria-pressed="${(a || []).includes(k)}"><span class="k">${'ABCDEFGH'[k]}</span>${esc(o)}</button>`).join('')}</div>`}
        <div class="q-nav">
          <button class="btn btn-ghost" id="prev" ${i === 0 ? 'disabled style="visibility:hidden"' : ''}>← Назад</button>
          ${i < t.questions.length - 1 ? `<button class="btn btn-dark" id="next">Дальше <span class="arr">→</span></button>` : `<button class="btn btn-primary" id="fin">Завершить тест</button>`}
        </div>
      </div>
      <div class="q-dots" role="group" aria-label="Переход к вопросу">${t.questions.map((x, k) => `<button class="${answers[x.id] !== undefined && String(answers[x.id]).length ? 'ans' : ''} ${k === i ? 'cur' : ''}" data-k="${k}" aria-label="Вопрос ${k + 1}">${k + 1}</button>`).join('')}</div>
    </div></div>`;
    tick();
    if (q.type === 'text') {
      const inp = $('#ans'); inp.focus();
      inp.oninput = () => { answers[q.id] = inp.value; if (!inp.value.trim()) delete answers[q.id]; $('.progress i').style.width = pct(Object.keys(answers).length, t.questions.length) + '%'; };
      inp.onkeydown = e => { if (e.key === 'Enter') ($('#next') || $('#fin')).click(); };
    } else $$('.opt').forEach(b => b.onclick = () => {
      const k = +b.dataset.k;
      if (q.type === 'multi') { const s = new Set(answers[q.id] || []); s.has(k) ? s.delete(k) : s.add(k); answers[q.id] = [...s]; if (!s.size) delete answers[q.id]; }
      else answers[q.id] = [k];
      $$('.opt').forEach(x => x.setAttribute('aria-pressed', (answers[q.id] || []).includes(+x.dataset.k)));
      $('.progress i').style.width = pct(Object.keys(answers).length, t.questions.length) + '%';
      $$('.q-dots button')[i].classList.toggle('ans', !!answers[q.id]);
    });
    $('#prev').onclick = () => { i--; draw(); };
    if ($('#next')) $('#next').onclick = () => { i++; draw(); };
    if ($('#fin')) $('#fin').onclick = () => {
      const miss = t.questions.length - Object.keys(answers).length;
      if (miss && !confirm(`Без ответа осталось вопросов: ${miss}. Завершить тест?`)) return;
      finish();
    };
    $$('.q-dots button').forEach(b => b.onclick = () => { i = +b.dataset.k; draw(); });
  };
  const tick = () => {
    const el = $('#timer'); if (!el) return;
    const m = Math.floor(left / 60), s = left % 60;
    el.textContent = `${m}:${String(s).padStart(2, '0')}`;
    el.classList.toggle('warn', left <= 60);
  };
  if (t.timeLimit) runTimer = setInterval(() => {
    left--; tick();
    if (left <= 0) { toast('Время вышло — тест завершён'); finish(); }
    if (!location.hash.startsWith('#/test/')) clearInterval(runTimer);
  }, 1000);
  draw();
}
function viewResult(id) {
  let r = S.db().results.find(x => x.id === id);
  if (!r) { try { const l = JSON.parse(sessionStorage.getItem('r3:last')); if (l?.id === id) r = l; } catch { } }
  if (!r) return notFound();
  const t = S.test(r.testId); if (!t) return notFound();
  const p = pct(r.score, r.total), C = 2 * Math.PI * 80;
  const verdict = p >= 85 ? 'Отличный результат!' : p >= 60 ? 'Хороший результат' : p >= 40 ? 'Есть над чем поработать' : 'Повторите урок и попробуйте снова';
  const okMap = Object.fromEntries((r.detail || []).map(d => [d.id, d.ok]));
  const showAns = q => {
    const a = r.answers[q.id];
    if (q.type === 'text') return esc(a || '—');
    return (a || []).map(k => esc(q.options[k])).join(', ') || '—';
  };
  const right = q => q.type === 'text' ? esc(String(q.answer).split('|')[0]) : q.correct.map(k => esc(q.options[k])).join(', ');
  app().innerHTML = `<div class="page"><div class="wrap test-shell">
    <div class="q-card" style="text-align:center">
      <div class="result-ring"><svg viewBox="0 0 180 180"><circle class="track-c" cx="90" cy="90" r="80"/><circle class="val" cx="90" cy="90" r="80" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg><b>${p}%</b></div>
      <h1 style="font-size:clamp(24px,3vw,34px)">${verdict}</h1>
      <p class="muted" style="margin-top:10px">${esc(t.title)} · ${r.score} из ${r.total} · ${Math.floor(r.duration / 60)} мин ${r.duration % 60} с</p>
      <div class="hero-actions" style="justify-content:center;margin-top:24px"><a class="btn btn-primary" href="#/test/${t.id}">Пройти ещё раз</a><a class="btn btn-ghost" href="${S.me() ? '#/me' : '#/tests'}">${S.me() ? 'В кабинет' : 'Все тесты'}</a></div>
    </div>
    <h2 style="font-size:24px;margin-top:40px">Разбор ответов</h2>
    <div class="review">${t.questions.map((q, k) => `<div class="item ${okMap[q.id] ? '' : 'wrong'}"><b>${k + 1}. ${esc(q.text)}</b>
      <p>Ваш ответ: ${showAns(q)} ${okMap[q.id] ? '✓' : `· Правильно: <b style="color:var(--green)">${right(q)}</b>`}</p>${q.explain ? `<p>${esc(q.explain)}</p>` : ''}</div>`).join('')}</div>
  </div></div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => { $('.result-ring .val').style.strokeDashoffset = C * (1 - p / 100); }));
  if (p >= 85) confetti();
}

/* ---------- Вход и регистрация ---------- */
function viewLogin(mode = 'login') {
  if (S.me()) { location.hash = '#/me'; return; }
  app().innerHTML = `<div class="auth"><div class="wrap" style="display:grid;place-items:center"><div class="auth-card">
    <h1>${mode === 'login' ? 'Вход' : 'Регистрация'}</h1>
    <p class="muted">${mode === 'login' ? 'Кабинет ученика, учителя или разработчика.' : 'Создайте аккаунт ученика или учителя.'}</p>
    <div class="seg" role="group" aria-label="Режим"><button data-m="login" aria-pressed="${mode === 'login'}">Вход</button><button data-m="register" aria-pressed="${mode === 'register'}">Регистрация</button></div>
    <form class="form" id="auth" novalidate>
      ${mode === 'register' ? `
        <div class="seg" role="group" aria-label="Роль" style="margin:0"><button type="button" data-r="student" aria-pressed="true">Я ученик</button><button type="button" data-r="teacher" aria-pressed="false">Я учитель</button></div>
        <div class="field"><label for="f-name">Имя и фамилия</label><input id="f-name" name="name" autocomplete="name" required></div>
        <div class="field" id="grade-f"><label for="f-grade">Класс</label><select id="f-grade" name="grade">${Array.from({ length: 8 }, (_, i) => `<option>${i + 4}</option>`).join('')}<option>Выпускник</option></select></div>
        <div class="field" id="subj-f" hidden><label for="f-subj">Предмет</label><input id="f-subj" name="subject" placeholder="Например: химия на английском"></div>
        <div class="field" id="code-f" hidden><label for="f-code">Код учителя</label><input id="f-code" name="code" autocomplete="off"><div class="err" data-for="code"></div></div>` : ''}
      <div class="field"><label for="f-login">Логин</label><input id="f-login" name="login" autocomplete="username" autocapitalize="off" required><div class="err" data-for="login"></div></div>
      <div class="field"><label for="f-pass">Пароль</label><input id="f-pass" name="pass" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" required><div class="err" data-for="pass"></div></div>
      <button class="btn btn-primary" type="submit">${mode === 'login' ? 'Войти' : 'Создать аккаунт'}</button>
      <div id="auth-msg" aria-live="polite"></div>
    </form>
    ${mode === 'login' ? `<div class="demo-logins"><p class="muted" style="font-size:14px">Быстрый вход для проверки:</p>
      <button class="btn btn-ghost btn-sm" data-demo="student">Ученик <span class="muted">student</span></button>
      <button class="btn btn-ghost btn-sm" data-demo="teacher">Учитель <span class="muted">teacher</span></button></div>` : ''}
  </div></div></div>`;
  $$('[data-m]').forEach(b => b.onclick = () => location.hash = b.dataset.m === 'login' ? '#/login' : '#/register');
  let role = 'student';
  $$('[data-r]').forEach(b => b.onclick = () => {
    role = b.dataset.r; $$('[data-r]').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('#grade-f').hidden = role !== 'student'; $('#subj-f').hidden = role !== 'teacher'; $('#code-f').hidden = role !== 'teacher';
  });
  const DEMO = { student: 'student123', teacher: 'teacher123' };
  $$('[data-demo]').forEach(b => b.onclick = async () => { const r = await S.login(b.dataset.demo, DEMO[b.dataset.demo]); if (r.user) { toast('Вы вошли как ' + r.user.name); go(r.user); } else toast(r.error); });
  $('#auth').onsubmit = async e => {
    e.preventDefault();
    const f = e.target; $$('.err', f).forEach(x => x.textContent = '');
    const r = mode === 'login'
      ? await S.login(f.login.value, f.pass.value)
      : await S.register({ name: f.name.value || f.login.value, login: f.login.value, pass: f.pass.value, role, code: f.code?.value.trim(), grade: f.grade?.value, subject: f.subject?.value });
    if (r.error) {
      const slot = r.field && $(`.err[data-for="${r.field}"]`, f);
      if (slot) slot.textContent = r.error; else $('#auth-msg').innerHTML = `<div class="notice err">${esc(r.error)}</div>`;
      return;
    }
    toast((mode === 'login' ? 'С возвращением, ' : 'Добро пожаловать, ') + r.user.name);
    go(r.user);
  };
  const go = u => location.hash = u.role === 'dev' ? '#/dev' : u.role === 'teacher' ? '#/teach' : '#/me';
}

/* ---------- Кабинеты ---------- */
function dashShell(active, items, body) {
  const u = S.me();
  return `<div class="page"><div class="wrap dash">
    <nav class="dash-nav" aria-label="Кабинет">
      <div class="who">${avatar(u)}<div><b>${esc(u.name)}</b><span class="role-badge rb-${u.role}">${ROLE[u.role]}</span></div></div>
      ${items.map(([h, t]) => `<a href="${h}" class="${h === active ? 'on' : ''}">${t}</a>`).join('')}
      <button id="logout">Выйти</button>
    </nav>
    <div>${body}</div></div></div>`;
}
const bindLogout = () => { const b = $('#logout'); if (b) b.onclick = () => { S.logout(); toast('Вы вышли'); location.hash = '#/'; }; };
const STUDENT_NAV = [['#/me', 'Обзор'], ['#/me/results', 'Мои результаты'], ['#/me/profile', 'Профиль']];
const TEACH_NAV = [['#/teach', 'Обзор'], ['#/teach/tests', 'Мои тесты'], ['#/teach/courses', 'Мои курсы'], ['#/teach/students', 'Результаты учеников'], ['#/teach/profile', 'Профиль']];
const DEV_NAV = [['#/dev', 'Обзор'], ['#/dev/users', 'Пользователи'], ['#/dev/banners', 'Баннеры'], ['#/dev/apps', 'Заявки'], ['#/teach/tests', 'Все тесты'], ['#/teach/courses', 'Все курсы'], ['#/dev/data', 'Данные и публикация'], ['#/me/profile', 'Профиль']];
const navFor = u => u.role === 'dev' ? DEV_NAV : u.role === 'teacher' ? TEACH_NAV : STUDENT_NAV;

function guard(roles) {
  const u = S.me();
  if (!u) { location.hash = '#/login'; return null; }
  if (roles && !roles.includes(u.role)) { app().innerHTML = `<div class="page"><div class="wrap"><div class="empty"><h2>Нет доступа</h2><p style="margin-top:10px">Этот раздел для: ${roles.map(r => ROLE[r]).join(', ')}.</p></div></div></div>`; return null; }
  return u;
}

function viewMe(tab) {
  const u = guard(); if (!u) return;
  const db = S.db(), res = S.resultsOf(u.id);
  const avg = res.length ? Math.round(res.reduce((a, r) => a + pct(r.score, r.total), 0) / res.length) : 0;
  const lessonsDone = Object.keys(db.progress[u.id] || {}).length;
  let body = '';
  if (tab === 'results') {
    body = `<div class="panel"><h2>Мои результаты</h2>${res.length ? `<div class="table-wrap"><table><thead><tr><th>Тест</th><th>Результат</th><th>Время</th><th>Дата</th><th></th></tr></thead><tbody>
      ${res.map(r => { const t = S.test(r.testId); return `<tr><td>${esc(t?.title || 'удалён')}</td><td><b>${pct(r.score, r.total)}%</b> <span class="muted">${r.score}/${r.total}</span></td><td>${Math.ceil(r.duration / 60)} мин</td><td>${fmtTime(r.at)}</td><td><a class="link" href="#/result/${r.id}">Разбор</a></td></tr>`; }).join('')}
      </tbody></table></div>` : `<div class="empty">${icon('empty')}<p>Вы ещё не проходили тесты.</p><a class="btn btn-primary" style="margin-top:16px" href="#/tests">Выбрать тест</a></div>`}</div>`;
  } else if (tab === 'profile') {
    body = profilePanel(u);
  } else {
    const bySubj = {};
    res.forEach(r => { const t = S.test(r.testId); if (!t) return; (bySubj[t.subject] ||= []).push(pct(r.score, r.total)); });
    const next = db.courses.map(c => ({ c, l: c.lessons.find(l => !S.isDone(u.id, l.id)) })).filter(x => x.l).slice(0, 3);
    body = `<h1 style="font-size:clamp(28px,4vw,40px);margin-bottom:24px">Привет, ${esc(u.name.split(' ')[0])}!</h1>
      <div class="stats"><div class="stat"><span>Уроков пройдено</span><b>${lessonsDone}</b></div><div class="stat"><span>Тестов сдано</span><b>${res.length}</b></div><div class="stat"><span>Средний балл</span><b>${avg}%</b></div></div>
      <div class="panel"><h2>Продолжить учёбу</h2><ul class="lesson-list">${next.map(({ c, l }) => `<li><a class="lesson-item" href="#/lesson/${c.id}/${l.id}"><span class="n" style="background:color-mix(in srgb,${trackColor(c.track)} 14%,transparent)"><span style="width:24px;display:block">${icon(c.subject)}</span></span><span><b>${esc(l.title)}</b><br><span class="muted" style="font-size:14px">${esc(c.title)}</span></span><span aria-hidden="true">→</span></a></li>`).join('') || '<p class="muted">Все уроки пройдены — отличная работа!</p>'}</ul></div>
      <div class="panel"><h2>Успехи по предметам</h2>${Object.keys(bySubj).length ? `<div class="bars">${Object.entries(bySubj).map(([s, a]) => { const v = Math.round(a.reduce((x, y) => x + y, 0) / a.length); return `<div class="b" style="--c:${COLORS[s] || 'var(--accent)'}"><span>${esc(SUBJECT_NAME[s] || s)}</span><div><i data-w="${v}"></i></div><b>${v}%</b></div>`; }).join('')}</div>` : '<p class="muted">Пройдите первый тест — здесь появится график.</p>'}</div>
      <div class="panel"><div class="panel-head"><h2>Доступные тесты</h2><a class="link" href="#/tests">Все тесты →</a></div><div class="grid">${db.tests.filter(t => t.published).slice(0, 3).map(testCard).join('')}</div></div>`;
  }
  app().innerHTML = dashShell('#/me' + (tab ? '/' + tab : ''), navFor(u), body);
  bindLogout(); bindProfile(u); animateBars();
}
const animateBars = () => requestAnimationFrame(() => requestAnimationFrame(() => $$('.bars i').forEach(i => i.style.width = i.dataset.w + '%')));

function profilePanel(u) {
  return `<div class="panel"><h2>Профиль</h2><form class="form" id="prof" novalidate style="max-width:560px">
    <div class="field"><label for="p-name">Имя и фамилия</label><input id="p-name" name="name" value="${esc(u.name)}" required></div>
    ${u.role === 'student' ? `<div class="field"><label for="p-grade">Класс</label><input id="p-grade" name="grade" value="${esc(u.grade)}"></div>` : `
    <div class="field"><label for="p-subj">Предмет</label><input id="p-subj" name="subject" value="${esc(u.subject)}"></div>
    <div class="field"><label for="p-bio">О себе (видно на главной)</label><textarea id="p-bio" name="bio">${esc(u.bio)}</textarea></div>`}
    <div class="field"><label for="p-pass">Новый пароль (необязательно)</label><input id="p-pass" name="pass" type="password" autocomplete="new-password"><div class="err" id="p-pass-err"></div></div>
    <button class="btn btn-primary" type="submit">Сохранить</button><div id="prof-ok" aria-live="polite"></div></form>
    <p class="muted" style="margin-top:20px;font-size:14px">Логин: <b>${esc(u.login)}</b> · с нами с ${fmtDate(u.createdAt)}</p></div>`;
}
function bindProfile(u) {
  const f = $('#prof'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault();
    if (f.pass.value && f.pass.value.length < 6) { $('#p-pass-err').textContent = 'Минимум 6 символов'; return; }
    u.name = f.name.value.trim() || u.name;
    if (f.grade) u.grade = f.grade.value.trim();
    if (f.subject) u.subject = f.subject.value.trim();
    if (f.bio) u.bio = f.bio.value.trim();
    if (f.pass.value) u.pass = await S.hash(f.pass.value);
    S.commit(); renderChrome();
    $('#prof-ok').innerHTML = '<div class="notice">Сохранено</div>';
  };
}

/* Учитель */
function viewTeach(tab, arg) {
  const u = guard(['teacher', 'dev']); if (!u) return;
  const db = S.db(), isDev = u.role === 'dev';
  const myTests = db.tests.filter(t => isDev || t.teacherId === u.id);
  const myCourses = db.courses.filter(c => isDev || c.teacherId === u.id);
  const myRes = db.results.filter(r => myTests.some(t => t.id === r.testId)).sort((a, b) => b.at - a.at);
  let body = '';
  if (tab === 'tests') {
    body = `<div class="panel"><div class="panel-head"><h2>${isDev ? 'Все тесты' : 'Мои тесты'}</h2><a class="btn btn-primary btn-sm" href="#/teach/test/new">+ Новый тест</a></div>
      ${myTests.length ? `<div class="table-wrap"><table><thead><tr><th>Тест</th><th>Вопросов</th><th>Статус</th><th>Попыток</th><th>Средний</th><th></th></tr></thead><tbody>
      ${myTests.map(t => { const rs = S.resultsFor(t.id); const av = rs.length ? Math.round(rs.reduce((a, r) => a + pct(r.score, r.total), 0) / rs.length) : '—'; return `<tr><td><b>${esc(t.title)}</b><br><span class="muted" style="font-size:13px">${esc(SUBJECT_NAME[t.subject] || t.subject)}${isDev ? ' · ' + esc(S.user(t.teacherId)?.name || '') : ''}</span></td><td>${t.questions.length}</td><td>${t.published ? '<span class="pill" style="color:var(--green)">опубликован</span>' : '<span class="pill">черновик</span>'}</td><td>${rs.length}</td><td>${av}${rs.length ? '%' : ''}</td><td style="white-space:nowrap"><a class="btn btn-ghost btn-sm" href="#/teach/test/${t.id}">Изменить</a> <a class="btn btn-ghost btn-sm" href="#/test/${t.id}">Открыть</a></td></tr>`; }).join('')}
      </tbody></table></div>` : `<div class="empty">${icon('empty')}<p>Тестов пока нет — создайте первый.</p></div>`}</div>`;
  } else if (tab === 'courses') {
    body = `<div class="panel"><div class="panel-head"><h2>${isDev ? 'Все курсы' : 'Мои курсы'}</h2><a class="btn btn-primary btn-sm" href="#/teach/course/new">+ Новый курс</a></div>
      <div class="grid">${myCourses.map(c => `<a class="card" href="#/teach/course/${c.id}" style="--c:${trackColor(c.track)}"><div class="meta"><span class="pill c">${esc(S.track(c.track)?.title)}</span><span>${c.lessons.length} уроков</span></div><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p><div class="foot"><span class="link">Редактировать →</span></div></a>`).join('') || '<div class="empty">Курсов пока нет.</div>'}</div></div>`;
  } else if (tab === 'students') {
    body = `<div class="panel"><h2>Результаты учеников</h2>${myRes.length ? `<div class="table-wrap"><table><thead><tr><th>Ученик</th><th>Тест</th><th>Результат</th><th>Дата</th><th></th></tr></thead><tbody>
      ${myRes.map(r => { const s = S.user(r.userId), t = S.test(r.testId); const p = pct(r.score, r.total); return `<tr><td>${s ? avatar(s).replace('class="avatar ', 'style="display:inline-grid;vertical-align:middle;margin-right:8px;width:28px;height:28px;font-size:11px;background:' + avColor(s.id) + '" class="avatar ') + esc(s.name) : 'Гость'}</td><td>${esc(t?.title)}</td><td><b style="color:${p >= 60 ? 'var(--green)' : 'var(--red)'}">${p}%</b> <span class="muted">${r.score}/${r.total}</span></td><td>${fmtTime(r.at)}</td><td><a class="link" href="#/result/${r.id}">Разбор</a></td></tr>`; }).join('')}
      </tbody></table></div>` : '<div class="empty"><p>Ученики ещё не проходили ваши тесты.</p></div>'}</div>`;
  } else if (tab === 'profile') {
    body = profilePanel(u);
  } else if (tab === 'test') {
    return testEditor(u, arg);
  } else if (tab === 'course') {
    return courseEditor(u, arg);
  } else {
    const students = new Set(myRes.map(r => r.userId)).size;
    body = `<h1 style="font-size:clamp(28px,4vw,40px);margin-bottom:24px">Кабинет учителя</h1>
      <div class="stats"><div class="stat"><span>Курсов</span><b>${myCourses.length}</b></div><div class="stat"><span>Тестов</span><b>${myTests.length}</b></div><div class="stat"><span>Попыток учеников</span><b>${myRes.length}</b></div><div class="stat"><span>Учеников</span><b>${students}</b></div></div>
      <div class="panel"><div class="panel-head"><h2>Быстрые действия</h2></div><div class="hero-actions"><a class="btn btn-primary" href="#/teach/test/new">+ Создать тест</a><a class="btn btn-ghost" href="#/teach/course/new">+ Создать курс</a><a class="btn btn-ghost" href="#/teach/students">Результаты учеников</a></div></div>
      <div class="panel"><h2>Последние попытки</h2>${myRes.slice(0, 6).map(r => `<div style="display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--line)"><span>${esc(S.user(r.userId)?.name || 'Гость')} · ${esc(S.test(r.testId)?.title)}</span><b>${pct(r.score, r.total)}%</b></div>`).join('') || '<p class="muted">Пока пусто.</p>'}</div>`;
  }
  app().innerHTML = dashShell(tab ? '#/teach/' + tab : '#/teach', navFor(u), body);
  bindLogout(); bindProfile(u);
}

function testEditor(u, id) {
  const db = S.db(), isNew = id === 'new';
  const orig = isNew ? null : S.test(id);
  if (!isNew && !orig) return notFound();
  if (orig && u.role !== 'dev' && orig.teacherId !== u.id) { app().innerHTML = '<div class="page"><div class="wrap"><div class="empty"><h2>Это тест другого учителя</h2></div></div></div>'; return; }
  const t = orig ? structuredClone(orig) : { id: S.uid('t'), title: '', track: 'science', subject: 'biology', teacherId: u.id, timeLimit: 10, published: false, questions: [] };
  if (!t.questions.length) t.questions.push({ id: S.uid('q'), type: 'single', text: '', options: ['', ''], correct: [0], explain: '' });

  const draw = () => {
    const body = `<div class="crumbs"><a href="#/teach/tests">Тесты</a>/<span>${isNew ? 'Новый тест' : 'Редактирование'}</span></div>
    <div class="panel"><h2>${isNew ? 'Новый тест' : 'Редактирование теста'}</h2>
      <div class="form">
        <div class="field"><label for="t-title">Название теста</label><input id="t-title" value="${esc(t.title)}" placeholder="Например: Photosynthesis — quiz"><div class="err" id="t-title-err"></div></div>
        <div class="row2">
          <div class="field"><label for="t-track">Направление</label><select id="t-track">${db.tracks.map(x => `<option value="${x.id}" ${x.id === t.track ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></div>
          <div class="field"><label for="t-subj">Предмет</label><select id="t-subj">${Object.entries(SUBJECT_NAME).map(([k, v]) => `<option value="${k}" ${k === t.subject ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        </div>
        <div class="row2">
          <div class="field"><label for="t-time">Время, минут (0 — без таймера)</label><input id="t-time" type="number" min="0" max="180" value="${t.timeLimit}"></div>
          <div class="field" style="align-content:end"><label class="switch"><input type="checkbox" id="t-pub" ${t.published ? 'checked' : ''}> Опубликован — ученики видят тест</label></div>
        </div>
      </div></div>
    <div id="qs">${t.questions.map((q, i) => qEditor(q, i)).join('')}</div>
    <div class="hero-actions" style="margin-bottom:20px"><button class="btn btn-ghost" id="add-q">+ Добавить вопрос</button></div>
    <div class="panel" style="position:sticky;bottom:12px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center;box-shadow:var(--shadow-h)">
      <div class="hero-actions"><button class="btn btn-primary" id="save">Сохранить тест</button>${!isNew ? '<a class="btn btn-ghost" href="#/test/' + t.id + '">Пройти как ученик</a>' : ''}</div>
      ${!isNew ? '<button class="btn btn-danger" id="del">Удалить тест</button>' : ''}
      <div id="save-msg" aria-live="polite" style="width:100%"></div>
    </div>`;
    app().innerHTML = dashShell('#/teach/tests', navFor(u), body);
    bindLogout();
    bind();
  };
  const qEditor = (q, i) => `<div class="q-edit" data-i="${i}">
    <div class="q-edit-head"><b>Вопрос ${i + 1}</b>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <label class="sr" for="qt-${i}">Тип вопроса</label>
        <select id="qt-${i}" class="q-type" style="min-height:44px;border-radius:12px;border:1px solid var(--line);background:var(--card);padding:0 10px">
          <option value="single" ${q.type === 'single' ? 'selected' : ''}>Один ответ</option><option value="multi" ${q.type === 'multi' ? 'selected' : ''}>Несколько ответов</option><option value="text" ${q.type === 'text' ? 'selected' : ''}>Ввод ответа</option></select>
        <button class="icon-btn q-up" aria-label="Выше" ${i === 0 ? 'disabled' : ''}>↑</button><button class="icon-btn q-down" aria-label="Ниже" ${i === t.questions.length - 1 ? 'disabled' : ''}>↓</button><button class="icon-btn q-del" aria-label="Удалить вопрос">🗑</button>
      </div></div>
    <div class="field"><label for="qx-${i}">Текст вопроса</label><textarea id="qx-${i}" class="q-text" style="min-height:70px">${esc(q.text)}</textarea></div>
    ${q.type === 'text'
      ? `<div class="field" style="margin-top:12px"><label for="qa-${i}">Правильный ответ (варианты через |)</label><input id="qa-${i}" class="q-ans" value="${esc(q.answer || '')}" placeholder="cell|a cell"></div>`
      : `<p class="muted" style="font-size:14px;margin:14px 0 8px">Варианты — отметьте ${q.type === 'multi' ? 'все правильные' : 'правильный'}:</p>
        ${q.options.map((o, k) => `<div class="opt-edit"><input type="${q.type === 'multi' ? 'checkbox' : 'radio'}" name="c-${i}" class="o-ok" data-k="${k}" ${q.correct.includes(k) ? 'checked' : ''} aria-label="Правильный вариант ${k + 1}"><input type="text" class="o-text" data-k="${k}" value="${esc(o)}" aria-label="Вариант ${k + 1}"><button class="icon-btn o-del" data-k="${k}" aria-label="Удалить вариант" ${q.options.length <= 2 ? 'disabled' : ''}>×</button></div>`).join('')}
        ${q.options.length < 6 ? `<button class="btn btn-ghost btn-sm o-add">+ Вариант</button>` : ''}`}
    <div class="field" style="margin-top:12px"><label for="qe-${i}">Объяснение (показывается в разборе)</label><input id="qe-${i}" class="q-exp" value="${esc(q.explain || '')}"></div>
    <div class="err q-err"></div>
  </div>`;
  const sync = () => {
    t.title = $('#t-title').value; t.track = $('#t-track').value; t.subject = $('#t-subj').value;
    t.timeLimit = Math.max(0, +$('#t-time').value || 0); t.published = $('#t-pub').checked;
    $$('.q-edit').forEach(el => {
      const q = t.questions[+el.dataset.i];
      q.text = $('.q-text', el).value; q.explain = $('.q-exp', el).value;
      if (q.type === 'text') q.answer = $('.q-ans', el).value;
      else { q.options = $$('.o-text', el).map(x => x.value); q.correct = $$('.o-ok', el).filter(x => x.checked).map(x => +x.dataset.k); }
    });
  };
  const bind = () => {
    $$('.q-edit').forEach(el => {
      const i = +el.dataset.i, q = t.questions[i];
      $('.q-type', el).onchange = e => { sync(); q.type = e.target.value; if (q.type !== 'text' && (!q.options || q.options.length < 2)) { q.options = ['', '']; q.correct = [0]; } if (q.type === 'single') q.correct = q.correct.slice(0, 1); draw(); };
      $('.q-del', el).onclick = () => { sync(); if (t.questions.length === 1) return toast('В тесте нужен хотя бы один вопрос'); t.questions.splice(i, 1); draw(); };
      $('.q-up', el).onclick = () => { sync(); [t.questions[i - 1], t.questions[i]] = [t.questions[i], t.questions[i - 1]]; draw(); };
      $('.q-down', el).onclick = () => { sync(); [t.questions[i + 1], t.questions[i]] = [t.questions[i], t.questions[i + 1]]; draw(); };
      const add = $('.o-add', el); if (add) add.onclick = () => { sync(); q.options.push(''); draw(); };
      $$('.o-del', el).forEach(b => b.onclick = () => { sync(); const k = +b.dataset.k; q.options.splice(k, 1); q.correct = q.correct.filter(c => c !== k).map(c => c > k ? c - 1 : c); if (!q.correct.length && q.type === 'single') q.correct = [0]; draw(); });
    });
    $('#add-q').onclick = () => { sync(); t.questions.push({ id: S.uid('q'), type: 'single', text: '', options: ['', '', '', ''], correct: [0], explain: '' }); draw(); requestAnimationFrame(() => $$('.q-edit').at(-1).scrollIntoView({ behavior: 'smooth', block: 'center' })); };
    $('#save').onclick = () => {
      sync();
      let bad = false;
      $('#t-title-err').textContent = t.title.trim() ? '' : 'Введите название';
      if (!t.title.trim()) bad = true;
      $$('.q-edit').forEach(el => {
        const q = t.questions[+el.dataset.i]; let msg = '';
        if (!q.text.trim()) msg = 'Введите текст вопроса';
        else if (q.type === 'text' && !String(q.answer || '').trim()) msg = 'Укажите правильный ответ';
        else if (q.type !== 'text' && q.options.some(o => !o.trim())) msg = 'Заполните все варианты';
        else if (q.type !== 'text' && !q.correct.length) msg = 'Отметьте правильный вариант';
        $('.q-err', el).textContent = msg; if (msg) bad = true;
      });
      if (bad) { $('#save-msg').innerHTML = '<div class="notice err">Исправьте отмеченные поля</div>'; return; }
      t.title = t.title.trim();
      const k = db.tests.findIndex(x => x.id === t.id);
      if (k >= 0) db.tests[k] = t; else db.tests.push(t);
      S.commit(); toast('Тест сохранён');
      location.hash = '#/teach/tests';
    };
    const del = $('#del'); if (del) del.onclick = () => {
      if (!confirm('Удалить тест «' + t.title + '»? Результаты учеников по нему останутся в истории без названия.')) return;
      db.tests = db.tests.filter(x => x.id !== t.id);
      db.courses.forEach(c => c.lessons.forEach(l => { if (l.testId === t.id) delete l.testId; }));
      S.commit(); toast('Тест удалён'); location.hash = '#/teach/tests';
    };
  };
  draw();
}

function courseEditor(u, id) {
  const db = S.db(), isNew = id === 'new';
  const orig = isNew ? null : S.course(id);
  if (!isNew && !orig) return notFound();
  if (orig && u.role !== 'dev' && orig.teacherId !== u.id) { app().innerHTML = '<div class="page"><div class="wrap"><div class="empty"><h2>Это курс другого учителя</h2></div></div></div>'; return; }
  const c = orig ? structuredClone(orig) : { id: S.uid('c'), track: 'science', subject: 'biology', title: '', desc: '', level: '', teacherId: u.id, lessons: [] };
  const myTests = db.tests.filter(t => u.role === 'dev' || t.teacherId === u.id);
  let open = c.lessons.length ? 0 : -1;
  const draw = () => {
    const body = `<div class="crumbs"><a href="#/teach/courses">Курсы</a>/<span>${isNew ? 'Новый курс' : 'Редактирование'}</span></div>
    <div class="panel"><h2>${isNew ? 'Новый курс' : 'Курс'}</h2><div class="form">
      <div class="field"><label for="c-title">Название</label><input id="c-title" value="${esc(c.title)}"><div class="err" id="c-title-err"></div></div>
      <div class="field"><label for="c-desc">Короткое описание</label><input id="c-desc" value="${esc(c.desc)}"></div>
      <div class="row2">
        <div class="field"><label for="c-track">Направление</label><select id="c-track">${db.tracks.map(x => `<option value="${x.id}" ${x.id === c.track ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></div>
        <div class="field"><label for="c-subj">Предмет</label><select id="c-subj">${Object.entries(SUBJECT_NAME).map(([k, v]) => `<option value="${k}" ${k === c.subject ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label for="c-level">Уровень</label><input id="c-level" value="${esc(c.level)}" placeholder="Например: 7–9 класс"></div>
    </div></div>
    <div class="panel"><div class="panel-head"><h2>Уроки</h2><button class="btn btn-ghost btn-sm" id="add-l">+ Урок</button></div>
      ${c.lessons.map((l, i) => `<div class="q-edit" data-i="${i}">
        <div class="q-edit-head"><button class="btn btn-ghost btn-sm l-open" aria-expanded="${open === i}">${i + 1}. ${esc(l.title || 'Без названия')}</button>
          <div style="display:flex;gap:6px"><button class="icon-btn l-up" aria-label="Выше" ${i === 0 ? 'disabled' : ''}>↑</button><button class="icon-btn l-down" aria-label="Ниже" ${i === c.lessons.length - 1 ? 'disabled' : ''}>↓</button><button class="icon-btn l-del" aria-label="Удалить урок">🗑</button></div></div>
        ${open === i ? `<div class="form">
          <div class="field"><label for="l-t-${i}">Название урока</label><input id="l-t-${i}" class="l-title" value="${esc(l.title)}"></div>
          <div class="field"><label for="l-b-${i}">Текст урока</label><textarea id="l-b-${i}" class="l-body" style="min-height:260px;font-family:ui-monospace,Consolas,monospace;font-size:14px">${esc(l.body)}</textarea>
            <span class="muted" style="font-size:13px">## заголовок · **жирный** · \`формула\` · - список · > вывод</span></div>
          <div class="field"><label for="l-v-${i}">Словарь: по строке «english — русский»</label><textarea id="l-v-${i}" class="l-vocab">${esc((l.vocab || []).map(v => v.join(' — ')).join('\n'))}</textarea></div>
          <div class="field"><label for="l-x-${i}">Тест к уроку</label><select id="l-x-${i}" class="l-test"><option value="">— без теста —</option>${myTests.map(t => `<option value="${t.id}" ${t.id === l.testId ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select></div>
        </div>` : ''}
      </div>`).join('') || '<p class="muted">Уроков нет — добавьте первый.</p>'}
    </div>
    <div class="panel" style="position:sticky;bottom:12px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;box-shadow:var(--shadow-h)">
      <div class="hero-actions"><button class="btn btn-primary" id="save">Сохранить курс</button>${!isNew ? `<a class="btn btn-ghost" href="#/course/${c.id}">Открыть курс</a>` : ''}</div>
      ${!isNew ? '<button class="btn btn-danger" id="del">Удалить курс</button>' : ''}</div>`;
    app().innerHTML = dashShell('#/teach/courses', navFor(u), body);
    bindLogout(); bind();
  };
  const sync = () => {
    c.title = $('#c-title').value; c.desc = $('#c-desc').value; c.track = $('#c-track').value; c.subject = $('#c-subj').value; c.level = $('#c-level').value;
    const el = $(`.q-edit[data-i="${open}"]`);
    if (el && $('.l-title', el)) {
      const l = c.lessons[open];
      l.title = $('.l-title', el).value; l.body = $('.l-body', el).value;
      l.vocab = $('.l-vocab', el).value.split('\n').map(s => s.split(/\s+[—–-]\s+/)).filter(p => p.length >= 2 && p[0].trim()).map(([a, ...b]) => [a.trim(), b.join(' - ').trim()]);
      const tv = $('.l-test', el).value; if (tv) l.testId = tv; else delete l.testId;
    }
  };
  const bind = () => {
    $('#add-l').onclick = () => { sync(); c.lessons.push({ id: S.uid('l'), title: 'Новый урок', body: '## Тема\nТекст урока.', vocab: [] }); open = c.lessons.length - 1; draw(); };
    $$('.q-edit').forEach(el => {
      const i = +el.dataset.i;
      $('.l-open', el).onclick = () => { sync(); open = open === i ? -1 : i; draw(); };
      $('.l-up', el).onclick = () => { sync(); [c.lessons[i - 1], c.lessons[i]] = [c.lessons[i], c.lessons[i - 1]]; open = -1; draw(); };
      $('.l-down', el).onclick = () => { sync(); [c.lessons[i + 1], c.lessons[i]] = [c.lessons[i], c.lessons[i + 1]]; open = -1; draw(); };
      $('.l-del', el).onclick = () => { sync(); if (!confirm('Удалить урок?')) return; c.lessons.splice(i, 1); open = -1; draw(); };
    });
    $('#save').onclick = () => {
      sync();
      if (!c.title.trim()) { $('#c-title-err').textContent = 'Введите название'; return; }
      const k = db.courses.findIndex(x => x.id === c.id);
      if (k >= 0) db.courses[k] = c; else db.courses.push(c);
      S.commit(); toast('Курс сохранён'); location.hash = '#/teach/courses';
    };
    const del = $('#del'); if (del) del.onclick = () => { if (!confirm('Удалить курс «' + c.title + '»?')) return; db.courses = db.courses.filter(x => x.id !== c.id); S.commit(); toast('Курс удалён'); location.hash = '#/teach/courses'; };
  };
  draw();
}

/* Разработчик */
function viewDev(tab) {
  const u = guard(['dev']); if (!u) return;
  const db = S.db();
  let body = '';
  if (tab === 'users') {
    body = `<div class="panel"><div class="panel-head"><h2>Пользователи (${db.users.length})</h2></div><div class="table-wrap"><table><thead><tr><th>Имя</th><th>Логин</th><th>Роль</th><th>Результатов</th><th></th></tr></thead><tbody>
      ${db.users.map(x => `<tr data-id="${x.id}"><td>${esc(x.name)}${x.blocked ? ' <span class="pill" style="color:var(--red)">заблокирован</span>' : ''}</td><td>${esc(x.login)}</td>
        <td><label class="sr" for="role-${x.id}">Роль</label><select id="role-${x.id}" class="u-role" ${x.id === u.id ? 'disabled' : ''} style="min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--card);padding:0 8px">${Object.entries(ROLE).map(([k, v]) => `<option value="${k}" ${k === x.role ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
        <td>${S.resultsOf(x.id).length}</td>
        <td style="white-space:nowrap">${x.id !== u.id ? `<button class="btn btn-ghost btn-sm u-as">Войти как</button> <button class="btn btn-ghost btn-sm u-pass">Сбросить пароль</button> <button class="btn btn-danger btn-sm u-block">${x.blocked ? 'Разблокировать' : 'Заблокировать'}</button>` : '<span class="muted">это вы</span>'}</td></tr>`).join('')}
      </tbody></table></div></div>
      <div class="panel"><h2>Код для регистрации учителей</h2><form class="form" id="code-form" style="max-width:420px"><div class="field"><label for="tcode">Учитель вводит этот код при регистрации</label><input id="tcode" value="${esc(db.settings.teacherCode)}"></div><button class="btn btn-primary">Сохранить код</button></form></div>`;
  } else if (tab === 'banners') {
    body = `<div class="panel"><div class="panel-head"><h2>Рекламные баннеры</h2><button class="btn btn-primary btn-sm" id="b-add">+ Баннер</button></div>
      <label class="switch" style="margin-bottom:16px"><input type="checkbox" id="strip-on" ${db.settings.strip ? 'checked' : ''}> Бегущая строка с объявлениями над шапкой</label>
      ${db.banners.map((b, i) => `<div class="q-edit" data-i="${i}">
        <div class="q-edit-head"><label class="switch"><input type="checkbox" class="b-on" ${b.active ? 'checked' : ''}> Показывать на главной</label><button class="icon-btn b-del" aria-label="Удалить баннер">🗑</button></div>
        <div class="form">
          <div class="row2"><div class="field"><label for="bt-${i}">Метка</label><input id="bt-${i}" class="b-tag" value="${esc(b.tag)}"></div>
          <div class="field"><label for="bc-${i}">Цвет</label><select id="bc-${i}" class="b-tone">${[['green', 'Зелёный'], ['orange', 'Оранжевый'], ['blue', 'Синий'], ['dark', 'Тёмный']].map(([k, v]) => `<option value="${k}" ${b.tone === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
          <div class="field"><label for="bh-${i}">Заголовок</label><input id="bh-${i}" class="b-title" value="${esc(b.title)}"></div>
          <div class="field"><label for="bx-${i}">Текст</label><textarea id="bx-${i}" class="b-text" style="min-height:70px">${esc(b.text)}</textarea></div>
          <div class="row2"><div class="field"><label for="bb-${i}">Текст кнопки</label><input id="bb-${i}" class="b-cta" value="${esc(b.cta)}"></div>
          <div class="field"><label for="bl-${i}">Ссылка кнопки</label><input id="bl-${i}" class="b-link" value="${esc(b.link)}" placeholder="#apply или #/course/c-bio"></div></div>
        </div></div>`).join('')}
      <button class="btn btn-primary" id="b-save">Сохранить баннеры</button> <a class="btn btn-ghost" href="#/s/promo">Посмотреть на главной</a></div>`;
  } else if (tab === 'apps') {
    const apps = [...db.applications].sort((a, b) => b.at - a.at);
    body = `<div class="panel"><h2>Заявки на пробный урок (${apps.length})</h2>${apps.length ? `<div class="table-wrap"><table><thead><tr><th>Имя</th><th>Контакт</th><th>Класс</th><th>Направление</th><th>Комментарий</th><th>Дата</th><th>Статус</th></tr></thead><tbody>
      ${apps.map(a => `<tr data-id="${a.id}"><td>${esc(a.name)}</td><td>${esc(a.contact)}</td><td>${esc(a.grade)}</td><td>${esc(S.track(a.track)?.title || a.track)}</td><td>${esc(a.msg)}</td><td>${fmtTime(a.at)}</td><td><label class="sr" for="st-${a.id}">Статус</label><select id="st-${a.id}" class="a-st" style="min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--card)">${[['new', 'Новая'], ['called', 'Связались'], ['done', 'Записан']].map(([k, v]) => `<option value="${k}" ${a.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty"><p>Заявок пока нет. Форма — внизу главной страницы.</p></div>'}</div>`;
  } else if (tab === 'data') {
    body = `<div class="panel"><h2>Опубликовать контент для всех</h2>
      <p class="muted" style="margin-bottom:18px">Сайт работает на GitHub Pages без сервера: правки учителей сохраняются в этом браузере. Чтобы их увидели все ученики, скачайте <b>content.json</b> и замените им файл <code>data/content.json</code> в репозитории. У посетителей контент обновится сам (аккаунты и результаты не стираются).</p>
      <button class="btn btn-primary" id="d-content">Скачать content.json</button></div>
      <div class="panel"><h2>Резервная копия</h2><p class="muted" style="margin-bottom:18px">Всё: пользователи, результаты, заявки, курсы и тесты.</p>
      <div class="hero-actions"><button class="btn btn-ghost" id="d-backup">Скачать копию</button><label class="btn btn-ghost" for="d-import">Загрузить копию</label><input type="file" id="d-import" accept="application/json" hidden></div></div>
      <div class="panel"><h2>Тестирование</h2><p class="muted" style="margin-bottom:18px">Создать пробные результаты от тестового ученика или сбросить сайт к исходному состоянию.</p>
      <div class="hero-actions"><button class="btn btn-ghost" id="d-fake">Сгенерировать 10 результатов</button><button class="btn btn-danger" id="d-reset">Сбросить все данные</button></div></div>`;
  } else if (tab === 'profile') {
    body = profilePanel(u);
  } else {
    const newApps = db.applications.filter(a => a.status === 'new').length;
    body = `<h1 style="font-size:clamp(28px,4vw,40px);margin-bottom:8px">Панель разработчика</h1>
      <p class="muted" style="margin-bottom:24px">Полный доступ: любой кабинет, все тесты и курсы, баннеры, пользователи и данные. Внизу справа — переключатель «смотреть как».</p>
      <div class="stats">
        <div class="stat"><span>Пользователей</span><b>${db.users.length}</b></div><div class="stat"><span>Учеников</span><b>${db.users.filter(x => x.role === 'student').length}</b></div>
        <div class="stat"><span>Учителей</span><b>${db.users.filter(x => x.role === 'teacher').length}</b></div><div class="stat"><span>Попыток тестов</span><b>${db.results.length}</b></div>
        <div class="stat"><span>Новых заявок</span><b>${newApps}</b></div><div class="stat"><span>Версия контента</span><b>${db.contentVersion}</b></div>
      </div>
      <div class="panel"><h2>Проверить роли</h2><div class="hero-actions">${db.users.filter(x => x.id !== u.id).slice(0, 4).map(x => `<button class="btn btn-ghost btn-sm" data-as="${x.id}">Как ${esc(x.name.split(' ')[0])} · ${ROLE[x.role]}</button>`).join('')}</div></div>
      <div class="panel"><h2>Разделы</h2><div class="grid">
        ${[['#/dev/users', 'Пользователи', 'Роли, блокировка, пароли, код учителя'], ['#/dev/banners', 'Баннеры', 'Реклама на главной и бегущая строка'], ['#/dev/apps', 'Заявки', 'Записи на пробный урок'], ['#/dev/data', 'Данные', 'Публикация content.json, копии, сброс']].map(([h, t, d]) => `<a class="card" href="${h}"><h3>${t}</h3><p>${d}</p><div class="foot"><span class="link">Открыть →</span></div></a>`).join('')}
      </div></div>`;
  }
  app().innerHTML = dashShell(tab ? '#/dev/' + tab : '#/dev', navFor(u), body);
  bindLogout(); bindProfile(u);

  $$('[data-as]').forEach(b => b.onclick = () => { S.impersonate(b.dataset.as); const x = S.me(); toast('Вы смотрите как: ' + x.name); location.hash = x.role === 'teacher' ? '#/teach' : '#/me'; });
  $$('.u-role').forEach(s => s.onchange = () => { S.user(s.closest('tr').dataset.id).role = s.value; S.commit(); toast('Роль изменена'); });
  $$('.u-as').forEach(b => b.onclick = () => { S.impersonate(b.closest('tr').dataset.id); const x = S.me(); toast('Вы смотрите как: ' + x.name); location.hash = x.role === 'teacher' ? '#/teach' : x.role === 'dev' ? '#/dev' : '#/me'; });
  $$('.u-block').forEach(b => b.onclick = () => { const x = S.user(b.closest('tr').dataset.id); x.blocked = !x.blocked; S.commit(); viewDev('users'); });
  $$('.u-pass').forEach(b => b.onclick = async () => { const x = S.user(b.closest('tr').dataset.id); const p = prompt('Новый пароль для ' + x.login + ' (минимум 6 символов):'); if (!p) return; if (p.length < 6) return toast('Слишком короткий пароль'); x.pass = await S.hash(p); S.commit(); toast('Пароль изменён'); });
  const cf = $('#code-form'); if (cf) cf.onsubmit = e => { e.preventDefault(); const v = $('#tcode').value.trim(); if (v.length < 4) return toast('Код — минимум 4 символа'); db.settings.teacherCode = v; S.commit(); toast('Код сохранён'); };
  $$('.a-st').forEach(s => s.onchange = () => { db.applications.find(a => a.id === s.closest('tr').dataset.id).status = s.value; S.commit(); toast('Статус обновлён'); });
  if (tab === 'banners') {
    const syncB = () => { db.settings.strip = $('#strip-on').checked; $$('.q-edit').forEach(el => { const b = db.banners[+el.dataset.i]; b.active = $('.b-on', el).checked; b.tag = $('.b-tag', el).value; b.tone = $('.b-tone', el).value; b.title = $('.b-title', el).value; b.text = $('.b-text', el).value; b.cta = $('.b-cta', el).value; b.link = $('.b-link', el).value; }); };
    $('#b-add').onclick = () => { syncB(); db.banners.push({ id: S.uid('b'), active: false, tag: 'Новость', title: 'Новый баннер', text: '', cta: 'Подробнее', link: '#apply', tone: 'dark' }); viewDev('banners'); };
    $$('.b-del').forEach(b => b.onclick = () => { syncB(); db.banners.splice(+b.closest('.q-edit').dataset.i, 1); S.commit(); viewDev('banners'); });
    $('#b-save').onclick = () => { syncB(); S.commit(); renderChrome(); toast('Баннеры сохранены'); };
  }
  if (tab === 'data') {
    $('#d-content').onclick = () => { download('content.json', S.exportContent()); toast('content.json скачан — замените им data/content.json в репозитории'); };
    $('#d-backup').onclick = () => download('renessans3-backup-' + new Date().toISOString().slice(0, 10) + '.json', S.exportAll());
    $('#d-import').onchange = async e => { try { S.importAll(JSON.parse(await e.target.files[0].text())); toast('Копия загружена'); route(); } catch (err) { toast(err.message); } };
    $('#d-fake').onclick = () => {
      const st = db.users.find(x => x.role === 'student'); const ts = db.tests.filter(t => t.published);
      if (!st || !ts.length) return toast('Нет ученика или тестов');
      for (let k = 0; k < 10; k++) { const t = ts[k % ts.length]; const answers = {}; t.questions.forEach(q => { if (Math.random() < .7) answers[q.id] = q.type === 'text' ? String(q.answer).split('|')[0] : q.correct; else answers[q.id] = q.type === 'text' ? '?' : [((q.correct[0] || 0) + 1) % q.options.length]; }); const g = S.grade(t, answers); db.results.push({ id: S.uid('r'), testId: t.id, userId: st.id, score: g.score, total: g.total, answers, detail: g.detail, duration: 60 + Math.round(Math.random() * 500), at: Date.now() - k * 36e5 * 7 }); }
      S.commit(); toast('Добавлено 10 результатов ученику ' + st.name);
    };
    $('#d-reset').onclick = () => { if (!confirm('Удалить все аккаунты, результаты, заявки и правки и вернуть исходный контент?')) return; S.resetAll(); location.hash = '#/'; location.reload(); };
  }
}

function notFound() {
  app().innerHTML = `<div class="page"><div class="wrap"><div class="empty" style="padding:80px 0">${icon('empty')}<h1 style="font-size:40px;margin-bottom:12px">Страница не найдена</h1><p>Возможно, курс или тест удалили.</p><a class="btn btn-primary" style="margin-top:24px" href="#/">На главную</a></div></div></div>`;
}

/* ---------- Роутер ---------- */
function route() {
  clearInterval(runTimer);
  const parts = (location.hash.replace(/^#\/?/, '') || '').split('?')[0].split('/').filter(Boolean);
  const [p, a, b] = parts;
  renderChrome();
  const prevScroll = window.scrollY;
  switch (p) {
    case undefined: viewHome(); break;
    case 's': viewHome(a); break;
    case 'courses': viewCourses(a); break;
    case 'course': viewCourse(a); break;
    case 'lesson': viewLesson(a, b); break;
    case 'tests': viewTests(); break;
    case 'test': viewTest(a); break;
    case 'result': viewResult(a); break;
    case 'login': viewLogin('login'); break;
    case 'register': viewLogin('register'); break;
    case 'me': viewMe(a); break;
    case 'teach': viewTeach(a, b); break;
    case 'dev': viewDev(a); break;
    default: notFound();
  }
  if (p !== 's' && prevScroll) window.scrollTo(0, 0);
  document.title = ({ courses: 'Курсы', course: 'Курс', lesson: 'Урок', tests: 'Тесты', test: 'Тест', result: 'Результат', login: 'Вход', register: 'Регистрация', me: 'Кабинет ученика', teach: 'Кабинет учителя', dev: 'Панель разработчика' }[p] ? ({ courses: 'Курсы', course: 'Курс', lesson: 'Урок', tests: 'Тесты', test: 'Тест', result: 'Результат', login: 'Вход', register: 'Регистрация', me: 'Кабинет ученика', teach: 'Кабинет учителя', dev: 'Панель разработчика' }[p] + ' — ') : '') + 'Renessans 3 — Science на английском, математика, подготовка в Президентскую школу';
  $('#app').focus({ preventScroll: true });
}

window.addEventListener('scroll', () => $('#nav')?.classList.toggle('scrolled', scrollY > 8), { passive: true });
window.addEventListener('hashchange', route);
document.querySelector('.skip')?.addEventListener('click', e => { e.preventDefault(); $('#app').focus(); });

(async () => {
  try {
    const { updated } = await S.init();
    route();
    if (updated) toast('Контент сайта обновлён');
  } catch (e) {
    app().innerHTML = `<div class="page"><div class="wrap"><div class="empty"><h1 style="font-size:32px">Не удалось загрузить сайт</h1><p style="margin-top:12px">${esc(e.message)}</p></div></div></div>`;
  }
})();
