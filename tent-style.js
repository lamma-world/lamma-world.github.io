/* ================= تخصيص الخيمة =================
   الأقمشة والإضافات اللي بتنفتح من كنوز الزينة (treasures.js). بتبيّن عند صاحب الموبايل بس، ومعها صورة للستوري. */
(window.JAZIRA_FEATURES = window.JAZIRA_FEATURES || []).push(function tentStyle(A){
const {THREE, scene, camera, H, rod, mergeGeo, el, E, loot} = A, V3 = THREE.Vector3; if (!loot) return;
const {box, save, btn, head, NAMES} = loot, {CLOTHS, ADDS, DRAW} = A;
box.wear = {cloth:box.wear.cloth || null, add:Array.isArray(box.wear.add) ? box.wear.add : []};

/* ---------- المجسّم ---------- */
// القماش والإضافات نفسها بالريل والموقع (makeLook بـ index.html). تصميم المسافر الرسمي (look) بيبيّن للكل، وتجربتك إنت بتبيّن بدله عندك بس
let now = null; const official = it => (A.T().looks || []).filter(q => q.it === it);
function strip(){ if (!now) return; for (const q of official(now.it)) q.g.visible = true; now.free(); now = null; }
const tentOf = n => n && A.T().items.find(it => A.uniq(it.t.name) === n);
let guest = null;      // صورة جاية من رابط (?pic=) انفتح بمتصفح تاني: بتنعرض وبس، وما بتنحفظ بكنوز الزائر
function dress(){
  const src = guest || box, has = k => !!guest || loot.has(k);
  strip(); const it = tentOf(src.me), w = src.wear, on = k => w.add.includes(k) && has(k), cloth = w.cloth && has(w.cloth) ? w.cloth : null; if (!it || !cloth && !ADDS.some(on)) return;
  now = A.makeLook(it, cloth, ADDS.filter(on)); for (const q of official(it)) q.g.visible = false; const g = now.g;
  scene.add(g); A.renderer.shadowMap.needsUpdate = true;
}
// أحسن زاوية للخيمة: ما في نخلة ولا خيمة قدامها
function angle(it, r, up){
  const a = new V3(), b = new V3(); let best = .42, bs = 9;
  for (const f of [.42, -.42, .62, -.62, .2, -.2, .85, -.85, 1.1, -1.1]){ a.set(it.p.x + Math.sin(it.rot + f)*r, 0, it.p.z + Math.cos(it.rot + f)*r); a.y = Math.max(it.p.y + up, H(a.x, a.z) + .9); let n = Math.abs(f)*.4; for (const [x, y] of [[0, .95], [-.4, .55], [.4, .55], [0, .4], [-.55, .25], [.55, .25]]){ b.set(it.p.x + Math.cos(it.rot)*x, it.p.y + y, it.p.z - Math.sin(it.rot)*x); if (loot.blocked(a, b, .95)) n++; } if (n < bs - .01){ bs = n; best = f; } }
  return best;
}
// النخل والرايات الطويلة اللي حوالين الخيمة بتختفي شوي وقت التخصيص والصورة
const tall = g => new THREE.Box3().setFromObject(g).getSize(new V3()).y > 2.8;
let cut = [];
function palmsOff(p){ for (const g of cut) g.visible = true; const T = A.T().group, near = (g, d) => g.visible && Math.hypot(g.position.x - p.x, g.position.z - p.z) < d; cut = p ? [...A.palms.map(q => q.g).filter(g => near(g, 4.5)), ...[...scene.children, ...T.children].filter(g => g.isGroup && g !== T && g !== A.halo && !(now && g === now.g) && near(g, 3.5) && tall(g))] : []; cut = [...new Set(cut)]; for (const g of cut) g.visible = false; }
let busy = false;      // التخصيص مفتوح: الهالة بتخفّ عشان تبيّن الألوان
A.hook('tick', (dt, wall) => {
  A.focus = busy; if (busy) A.halo.visible = false; if (!now) return; now.g.visible = camera.position.distanceTo(now.pos) < 90;
  now.tick(wall);
});
A.hook('close', () => { busy = false; palmsOff(); if (guest){ guest = null; dress(); } });

/* ---------- الواجهة ---------- */
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.500v11h-13V10zm2.500 0h5V7a2.500 2.500 0 0 0-5 0z" fill="currentColor"/></svg>', HUNT = 'ابحث بالجزيرة لتفتحه!';
const GLYPH = {add_flag:'<path d="M6 3v18M7 4h11l-3 4 3 4H7" />', add_lights:'<path d="M2 6c5 7 15 7 20 0"/><circle cx="7" cy="13" r="2"/><circle cx="12" cy="15" r="2"/><circle cx="17" cy="13" r="2"/>', add_lantern:'<path d="M12 2v3M8 8l4-3 4 3zM8 8h8v9H8zM7 20h10"/>', add_rug:'<rect x="6" y="3" width="12" height="18"/><path d="m12 8 3 4-3 4-3-4z"/>', add_royal:'<path d="m3 18 1-11 5 5 3-8 3 8 5-5 1 11z"/>'};
const swatch = id => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.scale(.5, .5); DRAW[id](x, 256, 256); return c.toDataURL('image/jpeg', .8); };
function tiles(L, pickOne){
  const r = el('div', 'tiles');
  for (const id of L.filter(loot.has)){
    const on = pickOne ? box.wear.cloth === id : box.wear.add.includes(id), b = btn('tile', '', () => { if (pickOne) box.wear.cloth = on ? null : id; else box.wear.add = on ? box.wear.add.filter(q => q !== id) : [...box.wear.add, id]; save(); dress(); studio(1); });
    const i = el('i'); if (pickOne) i.style.backgroundImage = `url(${swatch(id)})`; else i.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${GLYPH[id]}</svg>`; b.append(i, el('span', '', NAMES[id].replace(/^(قماش|صبغة) /, '').replace(/ (فوق|قدام) الخيمة$/, ''))); b.setAttribute('aria-pressed', on); r.append(b);
  }
  const n = L.filter(id => !loot.has(id)).length; if (n){ const b = btn('tile lock', '', () => A.say(HUNT, 3)), i = el('i'); i.innerHTML = LOCK + `<b>${n}</b>`; b.append(i, el('span', '', HUNT)); r.append(b); } return r;
}
function studio(keep){
  const it = tentOf(box.me); if (!it) return; const top = E('sheet').scrollTop; if (!keep){ A.select(it); const v = A.nearTent(it); palmsOff(it.p); v.r *= .82; v.pol = .92; v.az = it.rot + angle(it, v.r*.8, v.r*.6); A.go(v); }
  const h = head('تخصيص خيمتي'), any = loot.decor().some(d => loot.has(d.id));
  A.sheet(h, el('h3', '', 'القماش'), tiles(CLOTHS, true), el('h3', '', 'الإضافات'), tiles(ADDS), btn('cta', 'صورة لخيمتي عالستوري', story), el('p', 'sm', any ? 'التخصيص بيبيّن على موبايلك إنت. ورجي الناس بالستوري!' : 'لسا ما لقيت ولا كنز. لفّ الجزيرة ودوّر!'), btn('link', `مش خيمتك؟ غيّر ${it.t.name}`, () => { box.me = null; save(); dress(); A.closeSheet(); A.say('ابحث عن يوزرك واضغط «تخصيص خيمتي»', 5); }));
  busy = true; if (keep) E('sheet').scrollTop = top;
}
const own = it => { box.me = A.uniq(it.t.name); save(); dress(); studio(); };
A.hook('card', it => { const me = A.uniq(it.t.name) === box.me; return !box.me || me ? btn('ghost', 'تخصيص خيمتي', () => own(it)) : btn('link', 'هاي خيمتي أنا', () => own(it)); });
loot.style = {offer:id => {
  if (tentOf(box.me)) return [btn('cta', id ? 'جرّبه على خيمتي' : 'تخصيص خيمتي', () => { if (id){ if (CLOTHS.includes(id)) box.wear.cloth = id; else if (!box.wear.add.includes(id)) box.wear.add = [...box.wear.add, id]; save(); dress(); } studio(); })];
  return id || box.decor.length ? [el('p', 'sm', 'ابحث عن يوزرك فوق، وبعدين اضغط «تخصيص خيمتي».'), btn('cta', 'ابحث عن خيمتي', () => { A.closeSheet(); E('q').focus(); })] : [];
}};

/* ---------- صورة الستوري (1080×1920) ---------- */
function shot(it){
  palmsOff(it.p);
  const cam = new THREE.PerspectiveCamera(43, 1080/1920, .1, 4000), f = angle(it, 5, 4), d = new V3(Math.sin(it.rot + f), 0, Math.cos(it.rot + f)), p = it.p.clone(), R = A.renderer, hide = [...A.T().labels, ...A.badged.map(i => i.badge.s), A.goldSign, A.halo].map(o => [o, o.visible]);
  cam.position.copy(p).addScaledVector(d, 5); cam.position.y = Math.max(p.y + 4, H(cam.position.x, cam.position.z) + .9); cam.lookAt(p.x, p.y + .5, p.z); cam.updateMatrixWorld();
  for (const [o] of hide) o.visible = false; if (now) now.g.visible = true; const sk = A.sky.position.clone(); A.sky.position.copy(cam.position);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d');
  try { R.setPixelRatio(1); R.setSize(1080, 1920, false); R.render(scene, cam); x.drawImage(R.domElement, 0, 0, 1080, 1920); } finally { for (const [o, v] of hide) o.visible = v; A.sky.position.copy(sk); A.resize(); }
  return [c, x];
}
function card(it){
  const [c, x] = shot(it), F = (w, s) => `${w} ${s}px "Readex Pro", "Segoe UI", sans-serif`; let g = x.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, 'rgba(8,13,38,.88)'); g.addColorStop(1, 'rgba(8,13,38,0)'); x.fillStyle = g; x.fillRect(0, 0, 1080, 620); g = x.createLinearGradient(0, 1300, 0, 1920); g.addColorStop(0, 'rgba(8,13,38,0)'); g.addColorStop(1, 'rgba(8,13,38,.92)'); x.fillStyle = g; x.fillRect(0, 1300, 1080, 620);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillStyle = '#ffc95e'; x.font = '700 84px "El Messiri", serif'; x.fillText('جزيرة الـ 1000 مسافر', 540, 270); x.fillStyle = '#f4f1ea'; x.font = F(600, 46); x.fillText(it.beach ? 'هاي خيمتي عالشط' : 'هاي خيمتي فوق الجبل', 540, 372);
  x.direction = 'ltr'; x.font = F(700, 62); const n = '\u2066' + it.t.name + '\u2069', k = Math.min(1, 820/x.measureText(n).width), w = x.measureText(n).width*k + 76; A.rr(x, 540 - w/2, 440, w, 112, 20); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#111'; x.stroke(); x.save(); x.translate(540, 499); x.scale(k, 1); x.fillStyle = '#111'; x.fillText(n, 0, 0); x.restore();
  x.direction = 'rtl'; x.fillStyle = '#f4f1ea'; x.font = F(600, 46); const s = loot.sealOf(it); x.fillText(s ? 'محصّن بختم صمود!' : `كنوز الزينة: ${found()} من ${loot.decor().length}`, 540, 1590); x.fillStyle = '#ffc95e'; x.font = F(700, 50); x.fillText('ودوّر على خيمتك: الرابط بالبايو', 540, 1670); x.direction = 'ltr'; x.fillStyle = '#b9c0d6'; x.font = F(400, 40); x.fillText('@lamma.world', 540, 1742); return c;
}
const found = () => guest ? guest.n : loot.decor().filter(d => loot.has(d.id)).length;
// متصفح إنستغرام وفيسبوك وتيك توك ما بينزّل ملفات: زر الحفظ هناك ما بيعمل إشي، فمنفتح نفس الصورة بمتصفح الموبايل
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA), INAPP = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|Bytedance|Snapchat|; wv\)/i.test(UA);
const picLink = () => { const w = box.wear, q = new URLSearchParams({pic:box.me, wear:[w.cloth, ...w.add].filter(k => k && loot.has(k)).join('.'), n:found()}); return `${location.host}${location.pathname}?${q}`; };
const outside = () => IOS ? `x-safari-${location.protocol}//${picLink()}` : `intent://${picLink()}#Intent;scheme=${location.protocol.slice(0, -1)};end`;
function full(url){
  const b = btn('full', '', () => b.remove()), i = el('img'), s = el('span', '', 'خذ سكرين هلأ. اضغط لترجع'); i.src = url; i.alt = 'صورة خيمتك'; b.append(i, s); b.setAttribute('aria-label', 'اضغط لترجع'); document.body.append(b); b.focus({preventScroll:true}); setTimeout(() => s.remove(), 1800);
}
let blobUrl = null;
function story(){
  const it = tentOf((guest || box).me); let c; try { c = card(it); } catch(e){ console.error(e); return A.say('ما زبطت الصورة، جرّب كمان مرة'); }
  const url = c.toDataURL('image/jpeg', .9), bin = atob(url.split(',')[1]), u8 = Uint8Array.from(bin, q => q.charCodeAt(0)), file = new File([u8], 'lamma-tent.jpg', {type:'image/jpeg'}), img = el('img', 'shot'); img.src = url; img.alt = 'صورة خيمتك للستوري';
  if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = URL.createObjectURL(file);
  const kids = [head('صورتك جاهزة'), img], can = navigator.canShare && navigator.canShare({files:[file]}), share = () => btn(INAPP || IOS ? 'cta' : 'ghost', IOS ? 'احفظ الصورة أو شاركها' : 'شارك الصورة', () => navigator.share({files:[file]}).catch(e => { if (e.name !== 'AbortError') full(url); }));
  if (can && (INAPP || IOS)) kids.push(share());
  if (INAPP){ const a = el('a', can ? 'ghost' : 'cta', 'افتحها بالمتصفح واحفظها'); a.href = outside(); kids.push(a); }
  else { const a = el('a', can && IOS ? 'ghost' : 'cta', 'احفظ الصورة'); a.href = blobUrl; a.download = 'lamma-tent.jpg'; kids.push(a); if (can && !IOS) kids.push(share()); }
  kids.push(btn('ghost', 'كبّر الصورة وخذ سكرين', () => full(url)));
  if (!INAPP && navigator.clipboard && window.ClipboardItem) kids.push(btn('ghost', 'انسخ الصورة', async e => { const b = e.currentTarget; try { await navigator.clipboard.write([new ClipboardItem({'image/png':new Promise(r => c.toBlob(r, 'image/png'))})]); b.textContent = 'انتسخت الصورة'; } catch(_){ b.textContent = 'اضغط مطوّل عالصورة لتنسخها'; } }));
  if (INAPP) kids.push(el('p', 'sm', 'متصفح التطبيق ما بيحفظ صور. إذا ما فتح معك المتصفح، كبّر الصورة وخذ سكرين.'));
  if (!guest) kids.push(btn('link', 'رجوع للتخصيص', () => studio(1))); A.sheet(...kids); busy = true;
}
function fromLink(){
  const q = new URLSearchParams(location.search), me = q.get('pic') && A.uniq(q.get('pic')); if (!me || !tentOf(me)) return;
  const k = (q.get('wear') || '').split('.');
  const open = () => { if (!A.E('loading').classList.contains('off')) return setTimeout(open, 200); setTimeout(() => { guest = {me, wear:{cloth:k.find(x => CLOTHS.includes(x)) || null, add:ADDS.filter(x => k.includes(x))}, n:Math.max(0, Math.min(loot.decor().length, parseInt(q.get('n'), 10) || 0))}; dress(); story(); }, 700); }; open();
}
dress(); fromLink(); Object.assign(loot, {studio, own, dress, card, story});
});
