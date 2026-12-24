/* McRae Taipei v3. Plain JS, no build step. Data: data/places.json, data/events.json, data/events_en.json.
   Shared state lives in Supabase through sync.js (window.claude.use('db')). Everything also works offline from localStorage. */
(async function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const okUrl = u => /^https:\/\//.test(u || '');

/* ---------- constants ---------- */
const PEOPLE = [
 { id: 'mum', name: 'Mum', code: 'R', c: '#e3002c', line: 'Red line' },
 { id: 'dad', name: 'Dad', code: 'BL', c: '#0070bd', line: 'Blue line' },
 { id: 'ailish', name: 'Ailish', code: 'O', c: '#f8b61c', line: 'Orange line' },
 { id: 'callum', name: 'Callum', code: 'G', c: '#008659', line: 'Green line' }];
const P = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
const DAYS = [{ d: '24', wd: 'Thursday', sh: 'Thu', tag: 'Arrive' }, { d: '25', wd: 'Friday', sh: 'Fri', tag: 'Christmas Day' },
 { d: '26', wd: 'Saturday', sh: 'Sat', tag: 'Fight night' }, { d: '27', wd: 'Sunday', sh: 'Sun', tag: 'Last full day' }, { d: '28', wd: 'Monday', sh: 'Mon', tag: 'Fly home' }];
const DAYIDS = DAYS.map(x => x.d), dayOf = d => DAYS.find(x => x.d === d);
const SLOTS = [['am', 'Morning', '9:30am'], ['pm', 'Afternoon', '1:30pm'], ['eve', 'Evening', '6:30pm']], SLOTNAME = Object.fromEntries(SLOTS);
const SK = { morning: 'am', afternoon: 'pm', evening: 'eve' };
const INTERESTS = [['culture', 'Culture', 'longshan'], ['food', 'Food', 'raohe'], ['pamper', 'Pampering', 'taiwanese-shampoo'], ['outdoors', 'Outdoors', 'yangmingshan'],
 ['night', 'Nights out', 'xinyi-xmas'], ['sport', 'Sport', 'ctbc-dea'], ['shop', 'Shopping', 'dihua']];
const GROUPS = [['Christmas', 'christmas'], ['Day trip', 'daytrip']];
const INK = { Culture: '#c8231b', Christmas: '#c8231b', Food: '#4c3a9e', Pamper: '#11795a', 'Day trip': '#1f5fa8', 'Night out': '#4c3a9e', Sport: '#1f5fa8', Practical: '#4b5563' };
const PIN = { Culture: '#c8231b', Christmas: '#e3002c', Food: '#4c3a9e', Pamper: '#11795a', 'Day trip': '#1f5fa8', 'Night out': '#18202c', Sport: '#f8b61c', Practical: '#7b8491' };
const EFFORT = ['', 'Easy walking', 'Some stairs', 'Steep or long'];
const FIELDS = ['arrFlight', 'arrTime', 'depFlight', 'depTime', 'fightTime', 'fightVenue', 'hotel', 'phone'];
const LS = 'mcrae-taipei-v3';
const ICON = {
 heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8.1 3.6 4.5 7.2 4.5c2 0 3.4 1.1 4.8 2.8 1.4-1.7 2.8-2.8 4.8-2.8 3.6 0 5.7 3.6 4.5 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
 play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
 x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
 up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
 down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
 lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
 pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-7.1 7-12.5A7 7 0 005 9.5C5 14.9 12 22 12 22z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="9.5" r="2.5" fill="currentColor"/></svg>',
 taxi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11l1.5-4.5A2 2 0 018.4 5h7.2a2 2 0 011.9 1.5L19 11M4 11h16v6H4zM6 17v2M18 17v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="14" r="1.2" fill="currentColor"/><circle cx="16" cy="14" r="1.2" fill="currentColor"/></svg>',
 speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 stamp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v5l3 3H6l3-3zM5 14h14v3H5zM4 20h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
};

/* ---------- data ---------- */
const get = u => fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw r.status; return r.json(); });
const [PD, EV, EVEN] = await Promise.all([get('data/places.json'), get('data/events.json').catch(() => ({ events: [] })), get('data/events_en.json').catch(() => ({ titles: {}, venues: {} }))]);
const ALL = PD.places, byId = Object.fromEntries(ALL.map(i => [i.id, i]));
const items = ALL.filter(i => i.cat !== 'practical');
const thumb = i => i.photos[0] ? i.photos[0].src : i.video ? `https://i.ytimg.com/vi/${i.video.v}/hqdefault.jpg` : '';
const big = i => i.photos[0] ? i.photos[0].src : i.video ? `https://i.ytimg.com/vi/${i.video.v}/maxresdefault.jpg` : '';

/* ---------- state ---------- */
const blankPlan = () => Object.fromEntries(DAYIDS.map(d => [d, { am: [], pm: [], eve: [] }]));
function cleanDay(s) { const o = { am: [], pm: [], eve: [] }; if (!s || typeof s !== 'object') return o; for (const [k] of SLOTS) { const a = Array.isArray(s[k]) ? s[k] : []; o[k] = [...new Set(a.filter(id => typeof id === 'string' && byId[id]))].slice(0, 8); } return o; }
const cleanPlan = p => { const o = blankPlan(); for (const d of DAYIDS) o[d] = cleanDay(p && p[d]); return o; };
function cleanSettings(s) { const o = Object.fromEntries(FIELDS.map(f => [f, ''])); if (s && typeof s === 'object') for (const f of FIELDS) if (typeof s[f] === 'string') o[f] = s[f].slice(0, 120); for (const f of ['arrTime', 'depTime', 'fightTime']) if (!/^\d\d:\d\d$/.test(o[f])) o[f] = ''; return o; }
function cleanProfile(p) {
 p = p && typeof p === 'object' ? p : {};
 const stamps = {}; if (p.stamps && typeof p.stamps === 'object') for (const [k, v] of Object.entries(p.stamps)) if (byId[k] && /^\d{4}-\d\d-\d\d$/.test(v)) stamps[k] = v;
 return { likes: [...new Set((Array.isArray(p.likes) ? p.likes : []).filter(id => byId[id]))].slice(0, 80), plan: cleanPlan(p.plan),
  tags: (Array.isArray(p.tags) ? p.tags : []).filter(t => INTERESTS.some(x => x[0] === t)), quiz: !!p.quiz, stamps, updated: Number(p.updated) || 0 };
}
let store = {}; try { store = JSON.parse(localStorage.getItem(LS) || 'null') || JSON.parse(localStorage.getItem('mcrae-taipei-v2') || '{}') || {}; } catch (e) { }
let who = P[store.who] ? store.who : null;
let family = cleanPlan(store.family || {});
let settings = cleanSettings(store.settings);
const profiles = {}; for (const p of PEOPLE) profiles[p.id] = cleanProfile((store.profiles || {})[p.id]);
let big_ = !!store.big, mode = 'local', db = null, planView = 'mine', exMode = 'list', exTags = new Set(), exVibe = 'all', q = '', ppWho = null, evDay = 'all', undo = null;
const me = () => profiles[who || 'callum'];
const plan = () => planView === 'family' ? family : me().plan;
function saveLocal() { try { localStorage.setItem(LS, JSON.stringify({ who, family, settings, profiles, big: big_ })); } catch (e) { } }
function tpeDate() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
const TODAY = tpeDate(), ONTRIP = TODAY >= '2026-12-24' && TODAY <= '2026-12-28';
let day = ONTRIP ? TODAY.slice(8) : '24';

/* ---------- time + fixed blocks ---------- */
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const hhmm = n => { n = Math.max(0, n); return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
function fmt(t) { if (!t) return ''; let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + (m ? ':' + String(m).padStart(2, '0') : '') + ap; }
const slotOf = t => { const n = mins(t); return n < 720 ? 'am' : n < 1020 ? 'pm' : 'eve'; };
function fixed(d) {
 const f = { am: [], pm: [], eve: [] }, blk = {};
 if (d === '24') { const t = settings.arrTime || '15:00', s = slotOf(t); f[s].push({ t: 'Land in Taipei', s: settings.arrTime ? [settings.arrFlight, 'lands ' + fmt(t)].filter(Boolean).join(', ') + '. About 90 min to the hotel.' : 'From Da Nang. Landing time to come.' }); for (const [k] of SLOTS) { if (k === s) break; blk[k] = 'Still travelling'; } }
 if (d === '25') f.eve.push({ t: 'Christmas dinner', s: 'Book a table. Look under Food.' });
 if (d === '26') { const s = settings.fightTime ? slotOf(settings.fightTime) : 'eve'; f[s].push({ t: "Callum's fight", s: [settings.fightVenue, settings.fightTime && 'starts ' + fmt(settings.fightTime)].filter(Boolean).join(', ') || 'Time and place to come.' }); }
 if (d === '28') { const t = settings.depTime || '13:00', lv = hhmm(mins(t) - 180), s = slotOf(lv); f[s].push({ t: 'Leave for the airport', s: (settings.depFlight ? settings.depFlight + ' ' : 'Flight ') + 'takes off ' + fmt(t) + '. Leave by ' + fmt(lv) + '.' + (settings.depTime ? '' : ' Time to come.') }); let after = false; for (const [k] of SLOTS) { if (after) blk[k] = 'Flying home'; if (k === s) after = true; } }
 return { f, blk };
}
const where = (pl, id) => { const o = []; for (const d of DAYIDS) for (const [k] of SLOTS) if (pl[d][k].includes(id)) o.push([d, k]); return o; };
const fans = id => PEOPLE.filter(p => profiles[p.id].likes.includes(id));
const stampers = id => PEOPLE.filter(p => profiles[p.id].stamps[id]);
const closedOn = (i, d) => (i.closed || []).includes(d);

/* ---------- stamps (the passport layer) ---------- */
let sid = 0;
function stampName(i) { const z = (i.zh || '').split(/\s+/)[0]; return z.length > 6 ? z.slice(0, 6) : z || i.title.slice(0, 8); }
function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
function stampSVG(i, date, cls) {
 const n = ++sid, ink = INK[i.group] || '#c8231b', rot = (hash(i.id) % 17) - 8, zh = stampName(i), fz = zh.length <= 3 ? 26 : zh.length === 4 ? 21 : zh.length === 5 ? 17 : 14.5;
 const fit = (t, n) => { const w = t.split(' '); let o = ''; for (const x of w) { if ((o + ' ' + x).trim().length > n) break; o = (o + ' ' + x).trim(); } return o || t.slice(0, n); };
 const en = i.title.split(/[,(]/)[0].toUpperCase(), dt = (date || '2026-12-25').replace(/-/g, '.');
 const shape = hash(i.id) % 3;
 const frame = shape === 0
  ? `<circle cx="60" cy="60" r="52" fill="none" stroke="${ink}" stroke-width="4"/><circle cx="60" cy="60" r="45" fill="none" stroke="${ink}" stroke-width="1.5"/><path id="sp${n}" d="M20 60a40 40 0 0180 0" fill="none"/><text font-family="Archivo,sans-serif" font-weight="800" font-size="9.5" letter-spacing="1" fill="${ink}"><textPath href="#sp${n}" startOffset="50%" text-anchor="middle">${esc(fit(en, 24))}</textPath></text>`
  : shape === 1
   ? `<rect x="10" y="16" width="100" height="88" rx="14" fill="none" stroke="${ink}" stroke-width="4"/><rect x="17" y="23" width="86" height="74" rx="9" fill="none" stroke="${ink}" stroke-width="1.5"/><text x="60" y="38" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="8.5" letter-spacing=".8" fill="${ink}">${esc(fit(en, 16))}</text>`
   : `<path d="M60 6l47 27v54l-47 27-47-27V33z" fill="none" stroke="${ink}" stroke-width="4"/><path d="M60 14l40 23v46l-40 23-40-23V37z" fill="none" stroke="${ink}" stroke-width="1.5"/><text x="60" y="38" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="8.5" letter-spacing=".8" fill="${ink}">${esc(fit(en, 11))}</text>`;
 return `<svg class="${cls || 'st'}" viewBox="0 0 120 120" role="img" aria-label="Stamp: ${esc(i.title)}, ${esc(dt)}"><g transform="rotate(${rot} 60 60)"${cls && cls.includes('onphoto') ? '' : ' filter="url(#ink)"'}>${frame}<text x="60" y="${shape === 0 ? 70 : 72}" text-anchor="middle" font-family="'Noto Serif TC',serif" font-weight="900" font-size="${fz}" fill="${ink}">${esc(zh)}</text><text x="60" y="${shape === 0 ? 88 : 90}" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="700" font-size="9" fill="${ink}">${esc(dt)}</text></g></svg>`;
}
function stampLayer(id) { const s = stampers(id); return s.length ? `<div class="stamps">${s.slice(0, 3).map(p => stampSVG(byId[id], profiles[p.id].stamps[id], 'st onphoto')).join('')}</div>` : ''; }

/* ---------- small renderers ---------- */
const badge = (p, cls) => `<span class="badge ${cls || ''}" style="--c:${p.c}" title="${esc(p.name)}">${p.code}</span>`;
function fanLine(id) { const f = fans(id); return f.length ? `<div class="fans">${f.map(p => badge(p, 'sm')).join('')}<span>${f.map(p => p.name).join(', ')} ${f.length === 1 ? 'wants' : 'want'} this</span></div>` : ''; }
function card(i, reason) {
 const liked = me().likes.includes(i.id), img = thumb(i);
 return `<article class="pc" data-id="${esc(i.id)}"><button class="media" type="button" data-open="${esc(i.id)}" aria-label="Open ${esc(i.title)}">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ''}${i.video ? `<span class="play">${ICON.play}Video</span>` : ''}${reason ? `<span class="vibe">${esc(reason)}</span>` : ''}${stampLayer(i.id)}</button>
 <div class="body"><h3>${esc(i.title)}</h3>${i.zh ? `<div class="zh" lang="zh-Hant">${esc(i.zh.split(/\s+/)[0])}</div>` : ''}<p>${esc(i.why)}</p><div class="meta"><span>${esc(i.area)}</span><span>${esc(i.time)}</span><span>${i.vibe === 'local' ? 'Local favourite' : 'Classic sight'}</span>${i.book ? '<span class="bookchip">Book ahead</span>' : ''}</div>${fanLine(i.id)}
 <div class="acts"><button class="btn want" type="button" data-like="${esc(i.id)}" aria-pressed="${liked}" aria-label="${liked ? 'Remove from my wants' : 'I want to do this'}">${ICON.heart}${liked ? 'Want' : 'Want'}</button><button class="btn pri" type="button" data-pick="${esc(i.id)}">Add to a day</button></div></div></article>`;
}
let tt = 0;
function toast(msg, prev) { const t = $('#toast'); t.querySelector('span').textContent = msg; undo = prev || null; t.querySelector('button').style.display = prev ? '' : 'none'; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 5000); }

/* ---------- for you ---------- */
function scoreFor(pid, i) {
 const pr = profiles[pid]; let s = 0;
 if (i.for.includes(pid)) s += 6;
 s += 2.5 * i.tags.filter(t => pr.tags.includes(t)).length;
 s += 1.2 * fans(i.id).filter(p => p.id !== pid).length;
 if (i.vibe === 'local') s += .3;
 if (DAYIDS.every(d => closedOn(i, d))) s -= 10;
 return s;
}
function reasonFor(pid, i) {
 const pr = profiles[pid];
 if (i.for.includes(pid) && pid !== 'callum') return "Callum's pick for you";
 const t = i.tags.find(x => pr.tags.includes(x)); if (t) return INTERESTS.find(x => x[0] === t)[1];
 const f = fans(i.id).filter(p => p.id !== pid); if (f.length) return f.map(p => p.name).join(' and ') + ' want' + (f.length === 1 ? 's' : '') + ' it';
 return '';
}
function renderHome() {
 const p = P[who || 'callum'], pr = me();
 const d0 = new Date('2026-12-24T15:00:00+08:00'), left = Math.ceil((d0 - Date.now()) / 864e5);
 $('#heroKicker').textContent = ONTRIP ? `Day ${DAYIDS.indexOf(TODAY.slice(8)) + 1} of 5` : 'Taipei, December 24 to 28';
 $('#heroTitle').textContent = ONTRIP && TODAY.endsWith('25') ? 'Merry Christmas from Taipei' : who ? `${p.name}'s Taipei` : 'Christmas in Taipei';
 $('#heroSub').textContent = ONTRIP ? 'Your plan for today is below. Tap a place for the taxi card and directions.'
  : left > 1 ? `${left} days to go. Tap the heart on what you want to do. It all lands in one family plan that Callum can see.`
   : TODAY > '2026-12-28' ? 'Thanks for coming. Your passports are full of stamps.' : 'Almost time. Pack something warm and a rain jacket.';
 if (who && who !== 'callum' && !ONTRIP) { const picks = ((PD.forder || {})[who] || []).filter(id => byId[id]).slice(0, 3).map(id => byId[id].title.split(/[,(]/)[0].trim()); if (picks.length) $('#heroSub').textContent = `Callum's lined up ${picks.slice(0, -1).join(', ')} and ${picks[picks.length - 1]} for you. ${left > 1 ? left + ' days to go.' : ''}`.trim(); }
 // today panel
 let html = '';
 if (ONTRIP) {
  const d = TODAY.slice(8), now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Taipei' })), slot = now.getHours() < 12 ? 'am' : now.getHours() < 17 ? 'pm' : 'eve';
  const order = SLOTS.map(x => x[0]); const ahead = order.slice(order.indexOf(slot)).flatMap(k => pr.plan[d][k].length ? pr.plan[d][k] : family[d][k]);
  const nx = ahead.map(id => byId[id]).find(Boolean);
  html = `<div class="today"><h2>Today, ${dayOf(d).wd} ${d}</h2><span id="todayWx"></span>${nx ? `<div class="next">${thumb(nx) ? `<img src="${esc(thumb(nx))}" alt="">` : '<span></span>'}<div><small>Next up</small><h3>${esc(nx.title)}</h3><small>${esc(nx.getting || '')}</small></div></div><div class="sacts"><button class="btn" type="button" data-taxi="${esc(nx.id)}">${ICON.taxi}Taxi card</button><a class="btn" href="${esc(nx.maps)}" target="_blank" rel="noopener">${ICON.pin}Directions</a><button class="btn" type="button" data-open="${esc(nx.id)}">Details</button></div>` : '<p>Nothing planned for the rest of today. Have a look at Explore.</p>'}</div>`;
 } else if (!pr.likes.length) {
  html = `<div class="today"><h2>Start here</h2><p style="margin:0">1. Tap <b>Want</b> on anything that looks good.<br>2. Put your favourites into a day.<br>3. Callum sees everyone's picks and builds the family plan.</p></div>`;
 }
 $('#today').innerHTML = html;
 const ranked = items.slice().sort((a, b) => scoreFor(who || 'callum', b) - scoreFor(who || 'callum', a)).slice(0, 12);
 $('#forTitle').textContent = who ? `Picked for ${p.name}` : 'Picked for you';
 $('#forWhy').textContent = pr.tags.length ? `Because you're into ${pr.tags.map(t => INTERESTS.find(x => x[0] === t)[1].toLowerCase()).join(', ')}.` : 'Tell us what you like and this gets better.';
 $('#forYou').innerHTML = ranked.map(i => card(i, reasonFor(who || 'callum', i))).join('') + (pr.tags.length ? '' : `<button class="pc" type="button" data-quiz style="justify-content:center;align-items:center;padding:20px;border:0;font:800 24px/1.1 var(--disp)">What are you into?</button>`);
 const cnt = items.map(i => [i, fans(i.id)]).filter(([, f]) => f.length).sort((a, b) => b[1].length - a[1].length).slice(0, 6);
 $('#wanted').innerHTML = cnt.length ? cnt.map(([i, f]) => `<button class="wrow" type="button" data-open="${esc(i.id)}">${thumb(i) ? `<img src="${esc(thumb(i))}" alt="">` : '<span></span>'}<div><b>${esc(i.title)}</b><div class="fans">${f.map(p => badge(p, 'sm')).join('')}<span>${f.map(p => p.name).join(', ')}</span></div></div><span class="count">${f.length}/4</span></button>`).join('')
  : '<p class="lede">Nothing yet. Every heart from the family shows up here.</p>';
 $('#stagePicks').innerHTML = stagePicks().map(e => `<button class="stage" type="button" data-go="whatson"><time>${esc(e.when)}</time><h3>${esc(e.en)}</h3><p>${esc(e.note || e.venue)}</p></button>`).join('');
 $('#dayStrip').innerHTML = DAYS.map(x => { const n = SLOTS.reduce((a, [k]) => a + pr.plan[x.d][k].length, 0); const first = SLOTS.flatMap(([k]) => pr.plan[x.d][k]).slice(0, 2).map(id => byId[id].title);
  return `<button class="dcard" type="button" data-gotoday="${x.d}"><b>${x.d}</b><span class="tag">${x.tag}</span><small>${first.length ? esc(first.join(', ')) + (n > 2 ? ` and ${n - 2} more` : '') : 'Nothing yet'}</small></button>`; }).join('');
}
function heroMedia() {
 const h = PD.hero, xf = (byId['xinyi-xmas'].photos || []).find(p => p.kind === 'frame'), poster = xf ? xf.src : big(byId['xinyi-xmas']) || '';
 const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
 $('#heroMedia').innerHTML = (poster ? `<img src="${esc(poster)}" alt="">` : '') + (h && !reduce ? `<iframe title="Xinyi at Christmas" allow="autoplay; encrypted-media" src="https://www.youtube-nocookie.com/embed/${esc(h.v)}?autoplay=1&mute=1&controls=0&loop=1&playlist=${esc(h.v)}&start=${h.s || 0}&playsinline=1&modestbranding=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}"></iframe>` : '');
 if (h) $('#hero').insertAdjacentHTML('beforeend', `<a class="hero-credit" href="https://www.youtube.com/watch?v=${esc(h.v)}&t=${h.s}" target="_blank" rel="noopener">Video: ${esc(h.c)}</a>`);
 const f = $('#heroMedia iframe'); if (!f) return;
 // only fade the video in once YouTube says it's actually playing; otherwise the photo stays
 f.addEventListener('load', () => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'hero' }), '*'); } catch (e) { } });
 window.addEventListener('message', e => { if (!/youtube/.test(e.origin)) return; try { const d = JSON.parse(e.data); const st = d.info && d.info.playerState; if (st === 1) f.classList.add('on'); } catch (x) { } });
}

/* ---------- explore ---------- */
function visible() {
 const qq = q.trim().toLowerCase();
 return items.filter(i => {
  if (exTags.size && !([...exTags].some(t => i.tags.includes(t) || (t === 'christmas' && i.cat === 'christmas') || (t === 'daytrip' && i.cat === 'daytrip')))) return false;
  if (exVibe === 'local' && i.vibe !== 'local') return false; if (exVibe === 'classic' && i.vibe !== 'classic') return false;
  if (exVibe === 'rain' && !i.rain) return false; if (exVibe === 'mine' && !me().likes.includes(i.id)) return false;
  if (qq && !(i.title + ' ' + i.why + ' ' + i.area + ' ' + (i.zh || '')).toLowerCase().includes(qq)) return false; return true;
 });
}
function renderExplore() {
 const tiles = [...INTERESTS, ['christmas', 'Christmas', 'christmasland'], ['daytrip', 'Day trips', 'jiufen']];
 $('#interestChips').innerHTML = tiles.map(([k, n, img]) => `<button class="chip" type="button" data-tag="${k}" aria-pressed="${exTags.has(k)}">${byId[img] && thumb(byId[img]) ? `<img src="${esc(thumb(byId[img]))}" alt="">` : ''}${n}</button>`).join('');
 $('#vibeChips').innerHTML = [['all', 'Everything'], ['local', 'Local favourites'], ['classic', 'Classic sights'], ['rain', 'Good if it rains'], ['mine', 'My wants']].map(([k, n]) => `<button class="chip" type="button" data-vibe="${k}" aria-pressed="${exVibe === k}">${n}</button>`).join('');
 const v = visible();
 $('#exList').innerHTML = v.length ? v.map(i => card(i)).join('') : `<p class="empty">${exVibe === 'mine' ? 'Nothing yet. Tap Want on anything that looks good.' : 'Nothing matches. Clear a filter or try another word.'}</p>`;
 if (exMode === 'map') drawExMap();
}

/* ---------- maps (MapLibre + OpenFreeMap) ---------- */
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
let exMap = null, exMarkers = [], dMap = null, dMarkers = [];
function mkMap(el, center, zoom) {
 if (!window.maplibregl) { el.innerHTML = '<p class="lede" style="padding:16px">The map could not load. Everything else still works.</p>'; return null; }
 const m = new maplibregl.Map({ container: el, style: STYLE, center, zoom, attributionControl: { compact: true }, cooperativeGestures: false });
 m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
 return m;
}
function drawExMap() {
 if (!exMap) { exMap = mkMap($('#map'), [121.54, 25.06], 10.6); if (!exMap) return; }
 exMarkers.forEach(m => m.remove()); exMarkers = [];
 for (const i of visible()) {
  if (!i.ll) continue; const el = document.createElement('button'); el.type = 'button'; el.className = 'pin'; el.style.background = PIN[i.group] || '#18202c'; el.setAttribute('aria-label', i.title);
  if (me().likes.includes(i.id)) el.style.boxShadow = `0 0 0 4px ${P[who || 'callum'].c}, 0 2px 6px #0005`;
  el.addEventListener('click', e => { e.stopPropagation(); $('#mapCard').hidden = false; $('#mapCard').innerHTML = card(i); });
  exMarkers.push(new maplibregl.Marker({ element: el }).setLngLat([i.ll[1], i.ll[0]]).addTo(exMap));
 }
 setTimeout(() => exMap.resize(), 50);
}
function drawDayMap() {
 const el = $('#dayMap'); if (!el.offsetParent) return;
 if (!dMap) { dMap = mkMap(el, [121.54, 25.05], 11); if (!dMap) return; }
 const go = () => {
  dMarkers.forEach(m => m.remove()); dMarkers = []; const c = planView === 'family' ? '#18202c' : P[who || 'callum'].c; const pts = []; let n = 0;
  for (const [k] of SLOTS) for (const id of plan()[day][k]) { const i = byId[id]; if (!i.ll) continue; n++; pts.push([i.ll[1], i.ll[0]]);
   const e = document.createElement('button'); e.type = 'button'; e.className = 'pin n'; e.style.background = c; e.textContent = n; e.setAttribute('aria-label', i.title); e.addEventListener('click', () => detail(id));
   dMarkers.push(new maplibregl.Marker({ element: e }).setLngLat(pts[pts.length - 1]).addTo(dMap)); }
  const data = { type: 'Feature', geometry: { type: 'LineString', coordinates: pts.length > 1 ? pts : [] } };
  if (dMap.getSource('r')) dMap.getSource('r').setData(data); else { dMap.addSource('r', { type: 'geojson', data }); dMap.addLayer({ id: 'r', type: 'line', source: 'r', paint: { 'line-color': c, 'line-width': 4, 'line-dasharray': [1, 2] } }); }
  dMap.setPaintProperty('r', 'line-color', c);
  if (pts.length) { const b = pts.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0])); dMap.fitBounds(b, { padding: 60, maxZoom: 14, duration: 500 }); }
  dMap.resize();
 };
 dMap.loaded() ? go() : dMap.once('load', go);
}

/* ---------- day checks (plain-language warnings) ---------- */
function hrs(i) { const t = (i.time || '').toLowerCase(); if (/full day/.test(t)) return 8; if (/half day/.test(t)) return 4; const n = (t.match(/[\d.]+/g) || []).map(Number); if (!n.length) return 1.5; const v = n.length > 1 ? (n[0] + n[1]) / 2 : n[0]; return /min/.test(t) && !/hr/.test(t) ? v / 60 : v; }
const CAP = { am: 3.5, pm: 4, eve: 3.5 };
function checks(d, pl) {
 const out = [], { f } = fixed(d), day_ = pl[d], all = SLOTS.flatMap(([k]) => day_[k].map(id => [k, byId[id]]));
 for (const [k, nm] of SLOTS) {
  const its = day_[k].map(id => byId[id]); if (!its.length) continue; let tot = its.reduce((a, i) => a + hrs(i), 0) + (f[k].length ? 1.5 : 0);
  if (d === '24' && f[k].some(e => e.t === 'Land in Taipei')) { const big = its.filter(i => hrs(i) >= 2); if (big.length) out.push(`You land in the ${nm.toLowerCase()} and it's about 90 minutes to the hotel. ${big.map(i => i.title).join(', ')} won't fit after that. Try another day.`); continue; }
  if (tot > CAP[k] + .5) out.push(`The ${nm.toLowerCase()} has about ${Math.round(tot)} hours of things in it${f[k].length ? ' on top of ' + f[k][0].t.toLowerCase() : ''}. Move one to another time.`);
  for (let a = 0; a < its.length - 1; a++) { const x = its[a], y = its[a + 1]; if (x.ll && y.ll && km(x.ll, y.ll) > 12) out.push(`${x.title} and ${y.title} are about ${Math.round(km(x.ll, y.ll))} km apart. That's a lot for one ${nm.toLowerCase()}.`); }
 }
 if (d === '24' && settings.arrTime === '' && all.some(([k]) => k !== 'eve')) out.push('Landing time is still unknown, so anything before the evening might not happen.');
 if (d === '26') { if (all.length > 3 || all.some(([, i]) => i.cat === 'daytrip')) out.push("Fight day. Keep it to a couple of easy things near the hotel so nobody's worn out for the fight."); }
 if (d === '25' && day_.eve.length && f.eve.length) out.push('Christmas dinner is in the evening too. Leave room for it.');
 if ((d === '24' || d === '25') && day_.eve.includes('xinyi-xmas')) out.push('Xinyi on Christmas Eve and Christmas night is packed. Go before 6pm or after 9pm.');
 const bk = all.filter(([, i]) => i.book).map(([, i]) => i.title); if (bk.length) out.push('Needs booking: ' + bk.join(', ') + '. See Help, Book now.');
 return out;
}
function wantedNotPlanned() {
 const inFam = new Set(DAYIDS.flatMap(d => SLOTS.flatMap(([k]) => family[d][k])));
 return items.map(i => [i, fans(i.id)]).filter(([i, f]) => f.length >= 2 && !inFam.has(i.id)).sort((a, b) => b[1].length - a[1].length).slice(0, 4);
}

/* ---------- days ---------- */
function row(id, d, k, n, editable, blocked) {
 const i = byId[id], warn = blocked ? 'No time for this now. Move it.' : closedOn(i, d) ? 'Closed this day' : '';
 return `<div class="row" data-id="${esc(id)}" data-d="${d}" data-k="${k}" ${editable ? 'draggable="true"' : ''}><button class="ph-b" type="button" data-open="${esc(id)}" style="border:0;padding:0;background:none" aria-label="Open ${esc(i.title)}">${thumb(i) ? `<img src="${esc(thumb(i))}" alt="" loading="lazy">` : '<span class="ph"></span>'}</button><div><b>${n}. ${esc(i.title)}</b><small>${esc(i.area)}, ${esc(i.time)}</small>${warn ? `<span class="warn">${warn}</span>` : ''}</div>${editable ? `<div class="ctrl"><button type="button" data-mv="${esc(id)}|${d}|${k}|-1" aria-label="Move earlier">${ICON.up}</button><button type="button" data-mv="${esc(id)}|${d}|${k}|1" aria-label="Move later">${ICON.down}</button><button type="button" data-rm="${esc(id)}|${d}|${k}" aria-label="Take off">${ICON.x}</button></div>` : '<span></span>'}</div>`;
}
function renderDays() {
 const p = P[who || 'callum'], pl = plan(), editable = true;
 $('#daysTitle').textContent = planView === 'family' ? 'Family plan' : `${p.name}'s days`;
 $$('[data-plan]').forEach(b => b.setAttribute('aria-pressed', b.dataset.plan === planView));
 $('#dayTabs').innerHTML = DAYS.map(x => `<button type="button" data-day="${x.d}" aria-pressed="${x.d === day}"><b>${x.d}</b><small>${x.sh}</small></button>`).join('');
 const x = dayOf(day), { f, blk } = fixed(day); let n = 0;
 $('#dayWeather').innerHTML = wxLine(day);
 $('#dayBody').innerHTML = `<div class="dhead"><h2>${x.wd} ${day}</h2><span class="tag">${x.tag}</span></div>` + (planView === 'family' ? `<p class="lede">Everyone can change this one. It's what the four of you are actually doing.</p>` : '') +
  (() => { const c = checks(day, pl); const w = planView === 'family' ? wantedNotPlanned() : []; return (c.length ? `<div class="dchecks"><b>Worth a look</b><ul>${c.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '') + (w.length ? `<div class="dchecks nudge"><b>Wanted, but not in the plan yet</b><ul>${w.map(([i, f]) => `<li><button class="link" type="button" data-pick="${esc(i.id)}">${esc(i.title)}</button>, wanted by ${f.map(p => p.name).join(', ')}</li>`).join('')}</ul></div>` : ''); })() +
  SLOTS.map(([k, nm, tm]) => `<div class="slot" data-drop="${day}|${k}"><h4>${nm}<small>from ${tm}</small></h4>` + f[k].map(e => `<div class="fx">${ICON.lock}<div><b>${esc(e.t)}</b><small>${esc(e.s)}</small></div></div>`).join('') +
   (blk[k] ? `<p class="blk">${blk[k]}</p>` : '') + pl[day][k].map(id => row(id, day, k, ++n, editable, !!blk[k])).join('') +
   (!blk[k] ? `<button class="add" type="button" data-addto="${day}:${k}">+ Add to ${nm.toLowerCase()}</button>` : '') + `</div>`).join('');
 drawDayMap();
}

/* ---------- weather (Open-Meteo, free, no key) ---------- */
let WX = null;
const WXC = { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Cloudy', 45: 'Fog', 48: 'Fog', 51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 95: 'Thunderstorms' };
async function loadWx() {
 try { const c = JSON.parse(localStorage.getItem('mcrae-wx') || 'null'); if (c && Date.now() - c.t < 3 * 36e5) { WX = c.d; return; } } catch (e) { }
 try {
  const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=25.04&longitude=121.54&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTaipei&start_date=2026-12-24&end_date=2026-12-28');
  if (!r.ok) return; const j = await r.json(); if (!j.daily) return;
  WX = {}; j.daily.time.forEach((t, k) => { WX[t.slice(8)] = { c: j.daily.weather_code[k], hi: Math.round(j.daily.temperature_2m_max[k]), lo: Math.round(j.daily.temperature_2m_min[k]), p: j.daily.precipitation_probability_max[k] }; });
  localStorage.setItem('mcrae-wx', JSON.stringify({ t: Date.now(), d: WX }));
 } catch (e) { }
}
let WXF = null; get('data/weather.json').then(j => { WXF = j; renderDays(); const tw = $('#todayWx'); if (tw && ONTRIP) tw.innerHTML = wxLine(TODAY.slice(8)); }).catch(() => { });
function wxLine(d) {
 const w = WX && WX[d];
 if (!w && WXF && WXF.days && WXF.days[d]) { const f = WXF.days[d]; return `<span>${esc(f.t)}, ${f.lo} to ${f.hi}°C, up to ${f.p}% chance of rain</span>${f.p > 50 ? '<span>Bring umbrellas. Filter Explore by "Good if it rains".</span>' : ''}`; }
 return w ? `<span>${esc(WXC[w.c] || 'Mixed')}, ${w.lo} to ${w.hi}°C${w.p != null ? `, ${w.p}% chance of rain` : ''}</span>${w.p > 50 ? '<span>Bring umbrellas. Filter Explore by "Good if it rains".</span>' : ''}`
  : TODAY >= '2026-12-10' ? '<span>Forecast not loading right now. Usually 12 to 19°C and damp in late December.</span>' : '<span>Usually 14 to 19°C and damp in late December. The real forecast shows here from about Dec 10.</span>';
}

/* ---------- passport ---------- */
function renderPassport() {
 ppWho = ppWho || who || 'callum'; const p = P[ppWho], pr = profiles[ppWho];
 $('#ppTabs').innerHTML = PEOPLE.map(x => `<button type="button" data-pp="${x.id}" aria-pressed="${x.id === ppWho}">${badge(x, 'sm')}${x.name}</button>`).join('');
 const got = Object.entries(pr.stamps).sort((a, b) => a[1] < b[1] ? -1 : 1), planned = [...new Set(DAYIDS.flatMap(d => SLOTS.flatMap(([k]) => pr.plan[d][k])))].filter(id => !pr.stamps[id]);
 $('#passport').innerHTML = `<div class="book" style="--c:${p.c}"><div class="cover">${badge(p, 'lg')}<div><h2>${p.name}</h2><small>${p.line} passport, Taipei 2026</small><small>${got.length} stamp${got.length === 1 ? '' : 's'} so far</small></div></div>
  <div class="pages">${got.map(([id, dt]) => `<button type="button" class="slotst" data-open="${esc(id)}" style="border:0;background:none;padding:0" aria-label="${esc(byId[id].title)}">${stampSVG(byId[id], dt)}</button>`).join('')}${planned.slice(0, 16).map(id => `<button type="button" class="slotst" data-open="${esc(id)}" style="border:0;background:none;padding:0"><span class="ghost">${esc(byId[id].title)}</span></button>`).join('')}${!got.length && !planned.length ? `<p class="empty">No stamps yet. Open any place you've been and tap <b>Stamp it</b>.</p>` : ''}</div></div>
  <div class="pp-acts"><button class="btn pri" type="button" id="ppSave">Save as a picture</button>${ppWho === who ? '' : `<span class="lede" style="margin:0;align-self:center">Only ${p.name} can stamp this one, from their own phone.</span>`}</div>`;
}
async function passportImage() {
 const p = P[ppWho], pr = profiles[ppWho], got = Object.entries(pr.stamps).sort((a, b) => a[1] < b[1] ? -1 : 1);
 const W = 1080, cols = 3, cell = 320, rows = Math.max(1, Math.ceil(got.length / cols)), H = 300 + rows * cell + 80;
 const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
 g.fillStyle = '#fbfbf7'; g.fillRect(0, 0, W, H); g.fillStyle = p.c; g.fillRect(0, 0, W, 240);
 g.fillStyle = '#fff'; g.font = '900 92px Archivo, sans-serif'; g.fillText(p.name + "'s Taipei", 60, 140); g.font = '700 34px "Atkinson Hyperlegible", sans-serif'; g.fillText(`${got.length} stamps, December 2026`, 60, 196);
 for (let k = 0; k < got.length; k++) {
  const [id, dt] = got[k], svg = stampSVG(byId[id], dt, 'x').replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"').replace(/ filter="url\(#ink\)"/, '');
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode().catch(() => { });
  g.drawImage(img, 30 + (k % cols) * 340, 270 + Math.floor(k / cols) * cell, 300, 300);
 }
 g.fillStyle = '#7b8491'; g.font = '700 26px "Atkinson Hyperlegible", sans-serif'; g.fillText('McRae Taipei', 60, H - 36);
 cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${p.name}-taipei-passport.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
}

/* ---------- what's on ---------- */
const evEn = t => EVEN.titles[t] || null;
function evGroups() {
 const g = {};
 for (const e of EV.events || []) { const d = e.start.slice(8, 10); const key = d + '|' + e.title + '|' + e.venue; (g[key] = g[key] || { d, e, times: [] }).times.push(e.start.slice(11, 16)); }
 return Object.values(g).sort((a, b) => (a.d + a.times[0]).localeCompare(b.d + b.times[0]));
}
function stagePicks() {
 const seen = new Set(), out = [];
 for (const x of evGroups()) { const t = evEn(x.e.title); if (!t || !t[2] || seen.has(x.e.title)) continue; seen.add(x.e.title); out.push({ when: `${dayOf(x.d) ? dayOf(x.d).sh : ''} ${x.d}, ${x.times.length > 3 ? 'all day' : x.times.map(t => fmt(t)).join(' and ')}`, en: t[0], note: t[1], venue: EVEN.venues[x.e.venue] || x.e.venue }); }
 return out;
}
function renderEvents() {
 $('#evSource').innerHTML = `From Taiwan's Ministry of Culture listings, refreshed every morning${EV.fetched ? `. Last checked ${esc(new Date(EV.fetched).toLocaleString('en-CA', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Taipei' }))} Taipei time` : ''}. Picks are marked.`;
 $('#evDays').innerHTML = [['all', 'All days'], ...DAYS.map(x => [x.d, x.sh + ' ' + x.d])].map(([k, n]) => `<button class="chip" type="button" data-evday="${k}" aria-pressed="${evDay === k}">${n}</button>`).join('');
 const picks = $('#evPicks').checked; let last = '';
 const rows = evGroups().filter(x => (evDay === 'all' || x.d === evDay) && (!picks || (evEn(x.e.title) || [])[2]));
 $('#evList').innerHTML = rows.length ? rows.map(x => { const t = evEn(x.e.title), head = x.d !== last ? `<h2 class="evday">${dayOf(x.d).wd} ${x.d}</h2>` : ''; last = x.d;
  const times = x.times.length > 4 ? `${fmt(x.times[0])} to ${fmt(x.times[x.times.length - 1])}` : x.times.map(fmt).join(', ');
  return head + `<div class="ev"><time>${esc(times.split(',')[0])}<small>${esc(x.e.cat)}</small></time><div>${t && t[2] ? '<span class="pick">Worth it</span>' : ''}<h3>${esc(t ? t[0] : x.e.title)}</h3>${t ? `<div class="orig" lang="zh-Hant">${esc(x.e.title)}</div>` : ''}<p>${esc(EVEN.venues[x.e.venue] || x.e.venue)}${x.times.length > 1 ? `. Sessions: ${esc(times)}` : ''}${x.e.price ? `. ${esc(x.e.price)}` : ''}</p>${t && t[1] ? `<p>${esc(t[1])}</p>` : ''}${okUrl(x.e.url) ? `<p><a href="${esc(x.e.url)}" target="_blank" rel="noopener">Tickets and info</a></p>` : ''}</div></div>`; }).join('')
  : '<p class="lede">Nothing listed for that day yet.</p>';
}

/* ---------- help ---------- */
const PHRASES = [['Thank you', '謝謝', 'xiè xie'], ['Hello', '你好', 'nǐ hǎo'], ['How much?', '多少錢？', 'duō shǎo qián'], ['This one, please', '我要這個', 'wǒ yào zhè ge'],
 ['Not spicy, please', '不要辣', 'bú yào là'], ['Less sugar, less ice', '半糖少冰', 'bàn táng shǎo bīng'], ['Where is the toilet?', '廁所在哪裡？', 'cè suǒ zài nǎ lǐ'],
 ['The bill, please', '買單', 'mǎi dān'], ['Can I pay by card?', '可以刷卡嗎？', 'kě yǐ shuā kǎ ma'], ['Softer, please (massage)', '輕一點', 'qīng yì diǎn'],
 ["I don't speak Chinese", '我不會說中文', 'wǒ bú huì shuō zhōng wén'], ['Merry Christmas', '聖誕快樂', 'shèng dàn kuài lè'], ['Delicious!', '好吃！', 'hǎo chī'], ['Help!', '救命！', 'jiù mìng']];
function speak(t) { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-TW'; u.rate = .8; const v = speechSynthesis.getVoices().find(v => /zh[-_]TW/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^zh/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { toast("This phone can't speak it. Show the card instead."); } }
function renderBook() {
 const wanted = new Set([...DAYIDS.flatMap(d => SLOTS.flatMap(([k]) => family[d][k])), ...PEOPLE.flatMap(p => [...profiles[p.id].likes, ...DAYIDS.flatMap(d => SLOTS.flatMap(([k]) => profiles[p.id].plan[d][k]))])]);
 const list = items.filter(i => i.book).sort((a, b) => ((b.id === 'xmas-dinner-western') * 2 + wanted.has(b.id)) - ((a.id === 'xmas-dinner-western') * 2 + wanted.has(a.id)));
 $('#bookList').innerHTML = list.map(i => { const w = where(family, i.id)[0]; const f = fans(i.id); return `<button class="wrow" type="button" data-open="${esc(i.id)}">${thumb(i) ? `<img src="${esc(thumb(i))}" alt="" loading="lazy">` : '<span></span>'}<div><b>${esc(i.title)}</b><small>${w ? 'In the family plan, ' + dayOf(w[0]).sh + ' ' + w[0] + '. ' : f.length ? 'Wanted by ' + f.map(p => p.name).join(', ') + '. ' : ''}${esc(i.book)}</small></div><span></span></button>`; }).join('');
}
function renderHelp() { renderBook();
 $('#taxiPick').innerHTML = '<option value="">Choose a place</option>' + [...ALL].filter(i => i.zh).sort((a, b) => a.title.localeCompare(b.title)).map(i => `<option value="${esc(i.id)}">${esc(i.title)}</option>`).join('') + (settings.hotel ? '<option value="_hotel">Our hotel</option>' : '');
 $('#phrases').innerHTML = PHRASES.map(([en, zh, py], k) => `<div class="phr" data-phrase="${k}" role="button" tabindex="0"><b>${esc(en)}</b><span class="zh" lang="zh-Hant">${esc(zh)}</span><small>${esc(py)}</small><button class="say" type="button" data-say="${k}" aria-label="Say ${esc(en)} in Mandarin">${ICON.speak}</button></div>`).join('');
 for (const f of FIELDS) { const el = document.getElementById('f-' + f); if (el && document.activeElement !== el) el.value = settings[f]; }
 $('#sosCallum').innerHTML = settings.phone ? `<a href="tel:${esc(settings.phone.replace(/[^+\d]/g, ''))}">${esc(settings.phone)}</a> Callum` : '';
 $('#credits').innerHTML = ALL.map(i => [...i.photos.map(p => `<p>${esc(i.title)}: photo ${esc(p.credit)}. <a href="${esc(p.link)}" target="_blank" rel="noopener">Source</a></p>`), i.video ? `<p>${esc(i.title)}: video "${esc(i.video.t)}" by ${esc(i.video.c)}. <a href="https://www.youtube.com/watch?v=${esc(i.video.v)}" target="_blank" rel="noopener">YouTube</a></p>` : ''].join('')).join('') + '<p>Map: OpenFreeMap, OpenMapTiles, OpenStreetMap contributors. Events: Ministry of Culture open data. Weather: Open-Meteo.</p>';
}
let RATE = 0.0434;
async function loadRate() { try { const r = await fetch('https://open.er-api.com/v6/latest/TWD'); const j = await r.json(); if (j && j.rates && j.rates.CAD) RATE = j.rates.CAD; } catch (e) { } money(); }
function money() {
 const v = parseFloat(($('#twd').value || '0').replace(/,/g, '')) || 0; $('#cad').textContent = 'C$' + (v * RATE).toFixed(v * RATE < 10 ? 2 : 0);
 $('#moneyFacts').innerHTML = `<li>Roughly NT$${Math.round(1 / RATE)} to one Canadian dollar.</li><li>Night markets, temples and small shops are cash only. 7-Eleven and FamilyMart ATMs take Canadian cards.</li><li>Bubble tea NT$60 to 80. Night market snack NT$50 to 100. Beef noodles NT$200 to 300. Taxi across the city NT$200 to 350.</li>`;
}
function bigcard(html) { const b = $('#bigcard'); b.innerHTML = html + `<button class="btn pri" type="button" data-closebig>Done</button>`; b.hidden = false; }
function taxiCard(id) {
 if (id === '_hotel') return bigcard(`<p class="please" lang="zh-Hant">請載我到這裡，謝謝</p><div class="addr">${esc(settings.hotel)}</div><p class="en">Please take me here. Thank you.</p>`);
 const i = byId[id]; if (!i) return;
 bigcard(`<p class="please" lang="zh-Hant">請載我到這裡，謝謝</p><div class="zhbig" lang="zh-Hant">${esc((i.zh || '').split(/\s+/).join(' '))}</div>${i.zhAddr ? `<div class="addr" lang="zh-Hant">${esc(i.zhAddr)}</div>` : ''}<p class="en">${esc(i.title)}. Please take me here. Thank you.</p>`);
}

/* ---------- sheets ---------- */
function openSheet(html, id, lock) { const s = $('#sheet'); s.innerHTML = (lock ? '' : `<div class="sclose"><button type="button" data-close aria-label="Close">${ICON.x}</button></div>`) + html; s.dataset.id = id || ''; s.dataset.lock = lock ? '1' : ''; $('#scrim').classList.add('on'); s.scrollTop = 0; document.body.style.overflow = 'hidden'; (s.querySelector('[data-close]') || s.querySelector('button'))?.focus(); }
function closeSheet() { if ($('#sheet').dataset.lock) return; $('#scrim').classList.remove('on'); document.body.style.overflow = ''; $('#sheet').innerHTML = ''; }
function videoBlock(v, title) {
 return `<div class="vid"><button type="button" data-yt="${esc(v.v)}|${v.s || 0}" aria-label="Play video of ${esc(title)}"><img src="https://i.ytimg.com/vi/${esc(v.v)}/hqdefault.jpg" alt=""><span class="big-play">${ICON.play}</span></button></div><p class="vid-cap">${v.note ? esc(v.note) + '. ' : ''}Video: ${esc(v.c)} on YouTube</p>`;
}
function km(a, b) { const R = 6371, r = x => x * Math.PI / 180, dLat = r(b[0] - a[0]), dLng = r(b[1] - a[1]); return 2 * R * Math.asin(Math.sqrt(Math.sin(dLat / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLng / 2) ** 2)); }
function nearby(i) {
 if (!i.ll) return ''; const n = items.filter(x => x.id !== i.id && x.ll).map(x => [x, km(i.ll, x.ll)]).filter(([, d]) => d < 2.5).sort((a, b) => a[1] - b[1]).slice(0, 4);
 return n.length ? `<h3 style="margin:20px 0 8px">Close by, to pair with it</h3><div class="clist">${n.map(([x, d]) => `<button class="wrow" type="button" data-open="${esc(x.id)}">${thumb(x) ? `<img src="${esc(thumb(x))}" alt="" loading="lazy">` : '<span></span>'}<div><b>${esc(x.title)}</b><small>${d < 1 ? Math.round(d * 1000 / 50) * 50 + ' m' : d.toFixed(1) + ' km'} away, ${esc(x.time)}</small></div><span></span></button>`).join('')}</div>` : '';
}
function detail(id) {
 const i = byId[id]; if (!i) return; const liked = me().likes.includes(id), w = where(me().plan, id), stamped = me().stamps[id];
 const rows = [['Where', i.area], ['How long', i.time], ['Walking', EFFORT[i.effort]], ['If it rains', i.rain ? 'Still a good choice' : 'Better on a dry day'], ['Cost', i.cost], ['Getting there', i.getting], ['Hours', i.hours]].filter(r => r[1]);
 const photos = i.photos.map(p => `<figure><img src="${esc(p.src)}" alt="${esc(i.title)}" loading="lazy"><figcaption>${esc(p.credit)}</figcaption></figure>`).join('');
 const top = i.video ? videoBlock(i.video, i.title) : i.photos[0] ? '' : '';
 openSheet(`${top}${photos ? `<div class="strip">${photos}</div>` : ''}<div class="sbody">
  <h2>${esc(i.title)}</h2>${i.zh ? `<div class="zh" lang="zh-Hant">${esc(i.zh)}</div>` : ''}<p class="why">${esc(i.why)}</p>${fanLine(id)}
  ${stampers(id).length ? `<p>${stampers(id).map(p => badge(p, 'sm')).join(' ')} Stamped by ${stampers(id).map(p => p.name).join(', ')}</p>` : ''}
  ${i.closed && i.closed.length ? `<p class="note warn">Closed or not on: ${i.closed.map(d => dayOf(d).sh + ' ' + d).join(', ')}.</p>` : ''}${i.note ? `<p class="note">${esc(i.note)}</p>` : ''}${i.book ? `<p class="note book"><b>Book ahead.</b> ${esc(i.book)}</p>` : ''}
  <div class="sacts"><button class="btn want" type="button" data-like="${esc(id)}" aria-pressed="${liked}">${ICON.heart}${liked ? 'I want this' : 'Want'}</button><button class="btn pri" type="button" data-pick="${esc(id)}">${w.length ? 'Move to another day' : 'Add to a day'}</button>
  <button class="btn stampit" type="button" data-stamp="${esc(id)}" aria-pressed="${!!stamped}">${ICON.stamp}${stamped ? 'Stamped' : 'Stamp it'}</button></div>
  <dl class="facts2">${rows.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
  <div class="sacts">${i.zh ? `<button class="btn" type="button" data-taxi="${esc(id)}">${ICON.taxi}Taxi card</button>` : ''}<a class="btn" href="${esc(i.maps)}" target="_blank" rel="noopener">${ICON.pin}Google Maps</a>${okUrl(i.link) ? `<a class="btn" href="${esc(i.link)}" target="_blank" rel="noopener">Official page</a>` : ''}</div>
  ${nearby(i)}
  ${i.ll || i.mapq ? `<iframe class="gmap" loading="lazy" title="Map of ${esc(i.title)}" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(i.mapq || i.title)}${i.ll ? `&ll=${i.ll[0]},${i.ll[1]}` : ''}&z=15&output=embed"></iframe>` : ''}
 </div>`, id);
}
function picker(id) {
 const i = byId[id], pl = plan(), w = where(pl, id).map(([d, k]) => d + k);
 openSheet(`<div class="sbody" style="padding-top:20px"><h2>Add ${esc(i.title)}</h2><p class="lede">${planView === 'family' ? 'To the family plan. ' : 'To your days. '}${SK[i.slot] ? 'Best in the ' + i.slot + '. ' : ''}Takes ${esc(i.time)}.</p>` +
  DAYS.map(x => { const { blk } = fixed(x.d), cl = closedOn(i, x.d); return `<div class="pick"><div class="pd"><b>${x.d}</b>${x.sh}</div>` + SLOTS.map(([k, n]) => { const dis = blk[k] || cl, here = w.includes(x.d + k); return `<button type="button" data-put="${esc(id)}|${x.d}|${k}" ${dis ? 'disabled' : ''} class="${here ? 'here' : ''}">${n}${blk[k] ? `<small>${blk[k]}</small>` : cl ? '<small>Closed</small>' : here ? '<small>Here now</small>' : ''}</button>`; }).join('') + `</div>`; }).join('') + `</div>`, id);
}
function chooser(d, k) {
 const pl = plan();
 const v = items.filter(i => !closedOn(i, d) && !pl[d][k].includes(i.id)).sort((a, b) => (me().likes.includes(b.id) - me().likes.includes(a.id)) || ((SK[b.slot] === k) - (SK[a.slot] === k)) || (scoreFor(who || 'callum', b) - scoreFor(who || 'callum', a)));
 openSheet(`<div class="sbody" style="padding-top:20px"><h2>${dayOf(d).wd} ${d}, ${SLOTNAME[k].toLowerCase()}</h2><p class="lede">Your wants come first, then what suits this time of day.</p><div class="clist">` +
  v.map(i => `<div class="row"><button type="button" data-open="${esc(i.id)}" style="border:0;padding:0;background:none">${thumb(i) ? `<img src="${esc(thumb(i))}" alt="" loading="lazy">` : '<span class="ph"></span>'}</button><div><b>${esc(i.title)}</b><small>${esc(i.area)}, ${esc(i.time)}${me().likes.includes(i.id) ? '. You want this' : ''}</small></div><button class="btn pri" type="button" data-put="${esc(i.id)}|${d}|${k}">Add</button></div>`).join('') + `</div></div>`);
}
function whoSheet(first) {
 openSheet(`<div class="sbody" style="padding-top:24px"><h2>Who's this?</h2><p class="lede">Tap your name. Each of you gets your own wants, days and passport, in your own Taipei MRT line colour.</p><div class="whogrid">${PEOPLE.map(p => `<button type="button" data-who="${p.id}">${badge(p, 'lg')}${p.name}<small>${p.line}</small></button>`).join('')}</div></div>`, '', first);
}
function quizSheet() {
 const pr = me(), sel = new Set(pr.tags);
 openSheet(`<div class="sbody" style="padding-top:24px"><h2>What are you into?</h2><p class="lede">Pick as many as you like. Your "Picked for you" list sorts itself from this.</p><div class="quiz">${INTERESTS.map(([k, n, img]) => `<button type="button" data-qz="${k}" aria-pressed="${sel.has(k)}">${byId[img] && big(byId[img]) ? `<img src="${esc(thumb(byId[img]))}" alt="">` : ''}<span>${n}</span></button>`).join('')}</div><button class="btn pri" type="button" data-qzdone style="width:100%">Done</button></div>`);
}

/* ---------- changes ---------- */
const snap = () => JSON.parse(JSON.stringify(planView === 'family' ? family : me()));
let wt = 0, wf = {};
function changed(famDay) {
 if (famDay) { saveLocal(); renderAll(); clearTimeout(wf[famDay]); wf[famDay] = setTimeout(() => pushFamily(famDay), 600); return; }
 me().updated = Date.now(); saveLocal(); renderAll(); clearTimeout(wt); wt = setTimeout(() => pushProfile(), 700);
}
function restore(prev) { if (prev && prev.likes) { profiles[who] = cleanProfile(prev); changed(); } else if (prev) { family = cleanPlan(prev); for (const d of DAYIDS) pushFamily(d); saveLocal(); renderAll(); } }
function add(id, d, k) {
 const prev = snap(), pl = plan(); for (const [dd, kk] of where(pl, id)) pl[dd][kk] = pl[dd][kk].filter(x => x !== id); pl[d][k].push(id);
 if (planView === 'mine' && !me().likes.includes(id)) me().likes.push(id); day = d; changed(planView === 'family' ? d : null); toast(`${byId[id].title} added to ${dayOf(d).sh} ${SLOTNAME[k].toLowerCase()}`, prev);
}
function remove(id, d, k) { const prev = snap(); plan()[d][k] = plan()[d][k].filter(x => x !== id); changed(planView === 'family' ? d : null); toast(byId[id].title + ' taken off', prev); }
function move(id, d, k, dir) {
 const pl = plan()[d], order = SLOTS.map(s => s[0]); let a = pl[k], ix = a.indexOf(id), ni = ix + dir;
 if (ni >= 0 && ni < a.length) { a.splice(ix, 1); a.splice(ni, 0, id); }
 else { const sk = order[order.indexOf(k) + dir]; if (!sk) return; a.splice(ix, 1); dir < 0 ? pl[sk].push(id) : pl[sk].unshift(id); }
 changed(planView === 'family' ? d : null);
}
function like(id) { const l = me().likes, ix = l.indexOf(id); ix >= 0 ? l.splice(ix, 1) : l.push(id); changed(); if ($('#scrim').classList.contains('on') && $('#sheet').dataset.id === id) detail(id); }
function stamp(id) {
 if (!who) return whoSheet(true); const s = me().stamps;
 const pd = where(me().plan, id)[0];
 if (s[id]) delete s[id]; else s[id] = ONTRIP ? TODAY : pd ? '2026-12-' + pd[0] : TODAY;
 changed(); toast(s[id] ? `Stamped. It's in your passport.` : 'Stamp removed'); if ($('#sheet').dataset.id === id) detail(id);
}
function pickWho(id) { who = id; ppWho = id; saveLocal(); $('#sheet').dataset.lock = ''; closeSheet(); document.documentElement.style.setProperty('--me', P[id].c); renderAll(); if (!me().quiz) quizSheet(); }

/* ---------- calendar export ---------- */
function ics() {
 const pr = me(), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//McRae Taipei//EN', 'CALSCALE:GREGORIAN'], T = { am: ['0930', '1200'], pm: ['1330', '1700'], eve: ['1830', '2130'] };
 const utc = (d, hm) => { const h = +hm.slice(0, 2) - 8, dd = +d + (h < 0 ? -1 : 0); return `202612${String(dd).padStart(2, '0')}T${String((h + 24) % 24).padStart(2, '0')}${hm.slice(2)}00Z`; };
 const clean = s => String(s).replace(/[,;\\]/g, m => '\\' + m).replace(/\n/g, ' ');
 for (const d of DAYIDS) for (const [k] of SLOTS) { const ids = pr.plan[d][k]; ids.forEach((id, n) => { const i = byId[id]; L.push('BEGIN:VEVENT', `UID:${who}-${d}-${k}-${id}@mcrae-taipei`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART:${utc(d, T[k][0])}`, `DTEND:${utc(d, T[k][1])}`, `SUMMARY:${clean(i.title)}`, `LOCATION:${clean(i.zhAddr || i.area + ', Taipei')}`, `DESCRIPTION:${clean(i.why + ' ' + i.maps)}`, 'END:VEVENT'); }); }
 L.push('END:VCALENDAR');
 const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([L.join('\r\n')], { type: 'text/calendar' })); a.download = 'taipei-days.ics'; a.click();
 toast('Calendar file saved. Open it to add the days to your phone.');
}
function planText() {
 const pr = plan(), L = [planView === 'family' ? 'Family plan, Taipei' : `${P[who || 'callum'].name}'s Taipei days`, ''];
 for (const x of DAYS) { const { f } = fixed(x.d); const rows = []; for (const [k, n] of SLOTS) { const a = [...f[k].map(e => e.t), ...pr[x.d][k].map(id => byId[id].title)]; if (a.length) rows.push('  ' + n + ': ' + a.join(', ')); } if (rows.length) L.push(x.wd + ' ' + x.d, ...rows); }
 return L.join('\n');
}

/* ---------- sync ---------- */
function status() { const s = $('#sync'); s.className = 'sync' + (mode === 'shared' ? ' on' : ''); s.innerHTML = `<i></i><span>${mode === 'shared' ? 'Saved for everyone' : 'Saved on this phone'}</span>`; }
async function pushProfile(id) { id = id || who; if (!db || !id) return; try { await db.doc('profiles/' + id).set(profiles[id]); } catch (e) { } }
async function pushFamily(d) { if (!db) return; try { await db.doc('plan/' + d).set(family[d]); } catch (e) { } }
async function initSync() {
 try {
  if (!window.claude || !claude.use) return; db = await claude.use('db'); if (!db) return;
  db.collection('plan').onSnapshot(s => { for (const doc of s.docs) if (DAYIDS.includes(doc.id)) family[doc.id] = cleanDay(doc.data()); mode = 'shared'; status(); saveLocal(); renderAll(); }, () => { });
  db.doc('trip/settings').onSnapshot(s => { if (s.exists) { settings = cleanSettings(s.data()); saveLocal(); renderAll(); } }, () => { });
  db.collection('profiles').onSnapshot(s => { let ch = false; for (const doc of s.docs) { if (!P[doc.id]) continue; const r = cleanProfile(doc.data()); if (r.updated > profiles[doc.id].updated) { profiles[doc.id] = r; ch = true; } else if (doc.id === who && profiles[who].updated > r.updated) pushProfile(); } if (ch) { saveLocal(); renderAll(); } }, () => { });
 } catch (e) { }
}

/* ---------- routing ---------- */
const VIEWS = ['home', 'explore', 'days', 'passport', 'whatson', 'help'];
function route() {
 const h = location.hash.slice(1), v = VIEWS.includes(h) ? h : h.startsWith('help-') ? 'help' : 'home';
 $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
 $$('.tabs a').forEach(a => a.dataset.v === v || (v === 'whatson' && a.dataset.v === 'home') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
 if (VIEWS.includes(h)) window.scrollTo(0, 0); else if (h.startsWith('help-')) document.getElementById(h)?.scrollIntoView();
 if (v === 'days') setTimeout(drawDayMap, 30); if (v === 'explore' && exMode === 'map') setTimeout(drawExMap, 30);
}
function renderAll() {
 const p = P[who || 'callum']; document.documentElement.style.setProperty('--me', p.c);
 $('#meBtn').innerHTML = who ? `${badge(p)}<span class="sr">${p.name}, switch person</span>` : `<span class="btn" style="min-height:38px">Who's this?</span>`;
 renderHome(); renderExplore(); renderDays(); renderPassport(); renderEvents(); renderHelp();
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
 const t = e.target.closest('button,[data-open],[data-phrase],a'); if (!t) return; const ds = t.dataset;
 if (ds.close !== undefined) return closeSheet();
 if (ds.closebig !== undefined) { $('#bigcard').hidden = true; return; }
 if (ds.who) return pickWho(ds.who);
 if (ds.rm) { e.stopPropagation(); const [id, d, k] = ds.rm.split('|'); return remove(id, d, k); }
 if (ds.mv) { e.stopPropagation(); const [id, d, k, dir] = ds.mv.split('|'); return move(id, d, k, +dir); }
 if (ds.put) { const [id, d, k] = ds.put.split('|'); $('#sheet').dataset.lock = ''; closeSheet(); return add(id, d, k); }
 if (ds.pick) return picker(ds.pick);
 if (ds.like) return like(ds.like);
 if (ds.stamp) return stamp(ds.stamp);
 if (ds.taxi) return taxiCard(ds.taxi);
 if (ds.say) { e.stopPropagation(); return speak(PHRASES[+ds.say][1]); }
 if (ds.phrase) { const [en, zh, py] = PHRASES[+ds.phrase]; return bigcard(`<div class="zhbig" lang="zh-Hant">${esc(zh)}</div><p class="en">${esc(en)}<br>${esc(py)}</p>`); }
 if (ds.addto) { const [d, k] = ds.addto.split(':'); return chooser(d, k); }
 if (ds.day) { day = ds.day; return renderDays(); }
 if (ds.gotoday) { day = ds.gotoday; planView = 'mine'; location.hash = 'days'; return renderDays(); }
 if (ds.plan) { planView = ds.plan; return renderDays(); }
 if (ds.tag) { exTags.has(ds.tag) ? exTags.delete(ds.tag) : exTags.add(ds.tag); return renderExplore(); }
 if (ds.vibe) { exVibe = ds.vibe; return renderExplore(); }
 if (ds.exmode) { exMode = ds.exmode; $$('[data-exmode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.exmode === exMode)); $('#exList').hidden = exMode === 'map'; $('#exMap').hidden = exMode !== 'map'; if (exMode === 'map') drawExMap(); return; }
 if (ds.pp) { ppWho = ds.pp; return renderPassport(); }
 if (ds.evday) { evDay = ds.evday; return renderEvents(); }
 if (ds.go) { location.hash = ds.go; return; }
 if (ds.quiz !== undefined) return quizSheet();
 if (ds.qz) { t.setAttribute('aria-pressed', t.getAttribute('aria-pressed') !== 'true'); return; }
 if (ds.qzdone !== undefined) { me().tags = $$('[data-qz][aria-pressed=true]').map(b => b.dataset.qz); me().quiz = true; closeSheet(); changed(); return; }
 if (ds.yt) { const [v, s] = ds.yt.split('|'); t.outerHTML = `<iframe title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen src="https://www.youtube-nocookie.com/embed/${esc(v)}?autoplay=1&start=${+s || 0}&playsinline=1&rel=0&modestbranding=1"></iframe>`; return; }
 if (t.id === 'meBtn') return whoSheet(false);
 if (t.id === 'ppSave') return passportImage();
 if (ds.open) return detail(ds.open);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#bigcard').hidden) $('#bigcard').hidden = true; else closeSheet(); } if (e.key === 'Enter' && e.target.dataset && e.target.dataset.phrase) e.target.click(); });
$('#scrim').addEventListener('click', e => { if (e.target.id === 'scrim') closeSheet(); });
$('#toast button').addEventListener('click', () => { const p = undo; undo = null; $('#toast').classList.remove('on'); restore(p); });
$('#q').addEventListener('input', e => { q = e.target.value; renderExplore(); });
$('#evPicks').addEventListener('change', renderEvents);
$('#twd').addEventListener('input', money);
$('#taxiGo').addEventListener('click', () => { const v = $('#taxiPick').value; if (v) taxiCard(v); else toast('Choose a place first.'); });
$('#textsize').addEventListener('click', () => { big_ = !big_; document.documentElement.classList.toggle('big', big_); $('#textsize').setAttribute('aria-pressed', big_); saveLocal(); });
$('#icsBtn').addEventListener('click', ics);
$('#copyPlanBtn').addEventListener('click', async () => { const t = planText(); try { await navigator.clipboard.writeText(t); toast('Copied. Paste it into a message.'); } catch (e) { openSheet(`<div class="sbody" style="padding-top:20px"><h2>Your days as text</h2><textarea readonly style="width:100%;min-height:300px;font:inherit">${esc(t)}</textarea></div>`); } });
$('#sform').addEventListener('submit', async e => { e.preventDefault(); const n = {}; for (const f of FIELDS) n[f] = document.getElementById('f-' + f).value.trim(); settings = cleanSettings(n); saveLocal(); renderAll(); if (db) { try { await db.doc('trip/settings').set(settings); toast('Saved for everyone.'); } catch (err) { toast('Saved on this phone. Will share when back online.'); } } else toast('Saved on this phone.'); });
// drag and drop between slots (mouse and trackpad; phones use the arrows)
let drag = null;
document.addEventListener('dragstart', e => { const r = e.target.closest('.row[draggable]'); if (!r) return; drag = r.dataset; r.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag.id); });
document.addEventListener('dragend', e => { $$('.dragging,.over').forEach(x => x.classList.remove('dragging', 'over')); });
document.addEventListener('dragover', e => { const s = e.target.closest('[data-drop]'); if (!s || !drag) return; e.preventDefault(); $$('.over').forEach(x => x !== s && x.classList.remove('over')); s.classList.add('over'); });
document.addEventListener('drop', e => { const s = e.target.closest('[data-drop]'); if (!s || !drag) return; e.preventDefault(); const [d, k] = s.dataset.drop.split('|'); const id = drag.id; drag = null; const pl = plan(); for (const [dd, kk] of where(pl, id)) pl[dd][kk] = pl[dd][kk].filter(x => x !== id); const tgt = e.target.closest('.row'); const arr = pl[d][k]; const at = tgt ? arr.indexOf(tgt.dataset.id) : -1; at >= 0 ? arr.splice(at, 0, id) : arr.push(id); changed(planView === 'family' ? d : null); });
window.addEventListener('hashchange', route);

/* ---------- go ---------- */
document.documentElement.classList.toggle('big', big_); $('#textsize').setAttribute('aria-pressed', big_);
heroMedia(); renderAll(); status(); route(); money();
if (!who) whoSheet(true);
initSync(); loadRate();
loadWx().then(() => { renderDays(); const tw = $('#todayWx'); if (tw && ONTRIP) tw.innerHTML = wxLine(TODAY.slice(8)); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
})();
