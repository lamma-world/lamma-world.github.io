/* ================= الكنوز المخفية =================
   1) أختام الصمود: 3 قطع بكل الجزيرة، كل وحدة إلها كود بينبعت عالخاص. اللي بينحجز (claimedBy) بيختفي وبيطلع درع على خيمة صاحبه.
   2) كنوز الزينة: 10، وكل كنز بيفتح شكل جديد للخيمة (tent-style.js).
   الأماكن والأكواد بـ data/treasures.json، ونسخة الموقع منها مخلوطة (tools/build_site.py). */
(window.JAZIRA_FEATURES = window.JAZIRA_FEATURES || []).push(function treasures(A){
const {THREE, scene, camera, H, clamp, sm, mergeGeo, rod, rng, el, E} = A, V3 = THREE.Vector3;

/* ---------- الحفظ عالموبايل ---------- */
const KEY = 'jazira.loot.v1'; let box = {};
try { box = JSON.parse(localStorage.getItem(KEY)) || {}; } catch(_){}
box = {me:box.me || null, seals:box.seals || {}, decor:Array.isArray(box.decor) ? box.decor : [], wear:box.wear || {}};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(box)); } catch(_){} };

/* ---------- الأشكال ---------- */
const ball = (r, x, y, z, d = 0) => new THREE.IcosahedronGeometry(r, d).translate(x, y, z), tor = (R, r, a, x, y, z, rz = 0) => new THREE.TorusGeometry(R, r, 5, 14, a).rotateZ(rz).translate(x, y, z);
const cone = (r, h, x, y, z, n = 6) => new THREE.ConeGeometry(r, h, n).translate(x, y, z);
const SHAPE = {
  anchor:[[rod([0, .06, 0], [0, .46, 0], .028), '#a9bccb'], [tor(.055, .016, Math.PI*2, 0, .52, 0), '#d3dee6'], [rod([-.13, .41, 0], [.13, .41, 0], .02), '#7a4a2c'], [tor(.18, .027, Math.PI, 0, .23, 0, Math.PI), '#a9bccb'], [cone(.05, .11, -.19, .27, 0, 4), '#b5633a'], [cone(.05, .11, .19, .27, 0, 4), '#d3dee6']],
  lightning_stake:[[rod([0, -.12, 0], [0, .3, 0], .012, .03), '#c9962e'], [rod([-.05, .3, 0], [.04, .38, 0], .017), '#ffd45e'], [rod([.04, .38, 0], [-.04, .41, 0], .017), '#ffd45e'], [rod([-.04, .41, 0], [.05, .52, 0], .015, .004), '#ffe79a'], [tor(.045, .012, Math.PI*2, 0, .27, 0), '#ffd45e']],
  eternal_flame:[[new THREE.CylinderGeometry(.12, .07, .08, 7).translate(0, .04, 0), '#3b342e'], [cone(.085, .24, 0, .19, 0, 6), '#ff6a1c'], [cone(.05, .16, .035, .15, .035, 5), '#ffb02e'], [ball(.07, 0, .1, 0), '#ff8a24']],
  ...A.LOOT      // كنوز الزينة العشرة مشتركة مع الريل (index.html)
};
const NAMES = {cloth_sunset:'قماش الغروب', cloth_night:'قماش الليل والنجوم', cloth_sea:'صبغة البحر الفيروزي', cloth_desert:'قماش الصحراء الذهبي', cloth_emerald:'قماش الزمرد', add_flag:'علم فوق الخيمة', add_lights:'أضواء زينة معلّقة', add_lantern:'فانوس أزرق', add_rug:'سجادة قدام الخيمة', add_royal:'نقشة ملكية'};
const GLOW = {anchor:0xa8d8ff, lightning_stake:0xffdf7a, eternal_flame:0xff8a3a};
const mat = new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true, roughness:.75, metalness:.05, emissive:0x403020, emissiveIntensity:.35});

/* ---------- صخور وشجيرات وخشب بحر: بيخبّوا الكنوز، ومعظمهم ما وراهم إشي ---------- */
function cover(list){
  const R = rng(77), L = [], rk = ['#6f6459', '#82766a', '#5d544b'], gr = ['#3d6e2e', '#2f5a2a', '#557f34'], wd = ['#8b7355', '#75603f'];
  const rock = (X, Y, Z, r, i) => L.push([new THREE.DodecahedronGeometry(r, 0).scale(1.15, .95, 1).rotateY(R()*6).translate(X, Y, Z), rk[i%3]]), bush = (X, Y, Z, r, i) => L.push([new THREE.IcosahedronGeometry(r, 0).scale(1.1, .95, 1.1).rotateY(R()*6).translate(X, Y, Z), gr[i%3]]);
  for (const [kind, x, z, way = 0] of list){      // way = زاوية الفتحة
    const rocky = kind === 'rock' || kind === 'nook', one = rocky ? rock : bush, low = (X, Z) => rocky ? Math.max(H(X, Z), -.28) : H(X, Z);
    if (kind === 'log'){ const b = way || R()*3.1, c = Math.cos(b)*.8, s = Math.sin(b)*.8; L.push([rod([x - c, H(x - c, z - s) + .12, z - s], [x + c, H(x + c, z + s) + .12, z + s], .14, .1), wd[0]], [rod([x, H(x, z) + .14, z], [x + s*.4, H(x, z) + .55, z - c*.4], .05, .025), wd[1]]); continue; }
    if (kind === 'rock' || kind === 'bush'){ const n = 4 + Math.floor(R()*2); for (let i = 0; i < n; i++){ const a = i/n*Math.PI*2 + R()*.8, d = .5 + R()*.3, r = .26 + R()*.2, X = x + Math.cos(a)*d, Z = z + Math.sin(a)*d; one(X, low(X, Z) + r*.4, Z, r, i); } continue; }
    // عش مسكّر من كل الجهات إلا فتحة وحدة (nook صخر، thicket شجيرات)، وhalf مسكّر من نص الجهات
    const half = kind === 'half', n = half ? 4 : 7, span = half ? 2.5 : 4.5;
    for (let i = 0; i < n; i++){ const a = way + Math.PI + (i/(n - 1) - .5)*span, d = half ? .6 : .56 + R()*.06, r = (half ? .34 : .36) + R()*.1, X = x + Math.cos(a)*d, Z = z + Math.sin(a)*d; one(X, low(X, Z) + r*.75, Z, r, i); }
    if (!half) for (const k of [-.75, 0, .75]) one(x - Math.cos(way)*.2 + Math.cos(way + 1.57)*k*.45, low(x, z) + .78 + R()*.05, z - Math.sin(way)*.2 + Math.sin(way + 1.57)*k*.45, .34, k > 0 ? 1 : 2);
  }
  const m = new THREE.Mesh(mergeGeo(L), new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true, roughness:1})); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
}

/* ---------- القطع بالمشهد ---------- */
const all = []; let solid = [], seals = [], decor = [], ready = false;
const open = (x, key) => { const b = atob(x); let h = 7, o = ''; for (const c of key) h = (h*31 + c.charCodeAt(0)) >>> 0; for (let i = 0; i < b.length; i++){ h = (Math.imul(h, 1664525) + 1013904223) >>> 0; o += String.fromCharCode(b.charCodeAt(i) ^ (h >>> 24)); } return JSON.parse(o); };
function put(q, seal){
  const d = open(q.x, q.id), g = new THREE.Group(), m = new THREE.Mesh(mergeGeo(SHAPE[q.id]), mat), k = d.size || 1; g.position.set(d.position.x, d.position.y, d.position.z); m.rotation.set(d.tilt || 0, d.turn || 0, 0); m.scale.setScalar(k); g.add(m);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:A.GLOWW, color:GLOW[q.id] || 0xffe6a0, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); s.position.y = .24*k; g.add(s);
  scene.add(g); all.push({id:q.id, seal, name:q.name || NAMES[q.id], code:d.code, g, m, s, c:new V3(d.position.x, d.position.y + .24*k, d.position.z), r:.26*k, ph:all.length*2.1, up:0, gone:false});
}

/* ---------- اللمس: شعاع دقيق من الإصبع، ولازم تكون القطعة مبيّنة وقريبة ---------- */
const rc = new THREE.Raycaster(), v = new V3(), n2 = new THREE.Vector2(), FAR = {true:9, false:15};
const ground = (a, b) => { const L = a.distanceTo(b), n = Math.ceil(L/.12); for (let i = 1; i < n; i++){ v.lerpVectors(a, b, i/n); if (Math.max(H(v.x, v.z), -.12) > v.y + .02) return true; } return false; };
function hidden(q, from, pt){      // في إشي بين العين والقطعة؟
  const to = pt || q.c, d = from.distanceTo(to); if (ground(from, to)) return true;
  rc.ray.origin.copy(from); rc.ray.direction.copy(to).sub(from).normalize(); rc.near = .05; rc.far = d - q.r*.9; if (rc.far <= .05) return false;
  return rc.intersectObjects(solid, true).some(h => h.object.visible);
}
function pick(x, y){
  const b = A.canvas.getBoundingClientRect(), px = b.height/(2*Math.tan(camera.fov*Math.PI/360)); let best = null, bd = 1e9;
  for (const q of all){
    if (q.gone || q.up) continue; const d = camera.position.distanceTo(q.c); if (d > FAR[q.seal]) continue;
    v.copy(q.c).project(camera); if (v.z > 1) continue; const e = Math.hypot((v.x + 1)/2*b.width + b.left - x, (1 - v.y)/2*b.height + b.top - y), rad = Math.max(22, q.r*px/d*1.15);
    if (e < rad && e < bd && [q.c, v.clone().set(q.c.x, q.c.y + q.r*.7, q.c.z)].some(p => !hidden(q, camera.position, p))){ best = q; bd = e; }
  }
  if (!best) return false; found(best); return true;
}

/* ---------- لقيت كنز! ---------- */
const spark = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(60*3), 3)), new THREE.PointsMaterial({map:A.GLOWW, color:0xffdf8a, size:.22, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
spark.visible = false; spark.frustumCulled = false; scene.add(spark); let burst = null;
const dirs = Array.from({length:60}, (_, i) => { const a = i*2.4, y = .3 + (i%7)/7; return new V3(Math.cos(a), y*1.4, Math.sin(a)).multiplyScalar(.6 + (i%5)*.16); });
function found(q){
  burst = {p:q.c.clone(), t:0}; spark.visible = true; if (navigator.vibrate) try { navigator.vibrate(q.seal ? [40, 60, 90] : 35); } catch(_){}
  if (q.seal){ box.seals[q.id] = q.code; save(); paint(); setTimeout(() => sealDialog(q), 650); return; }
  q.up = 1e-3; if (!box.decor.includes(q.id)) box.decor.push(q.id); save(); paint(); A.closeSheet();
  setTimeout(() => A.sheet(...decorSheet(q)), 700);
}
const btn = (cls, txt, f) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = f; return b; };
const head = t => { const h = el('header'); h.append(el('h2', '', t), A.closeBtn()); return h; };
function decorSheet(q){
  const left = decor.length - box.decor.length, k = [head('لقيت ' + q.name + '!'), el('p', '', left ? `انفتح إلك شكل جديد لخيمتك. ضايل ${left === 1 ? 'كنز زينة واحد' : left === 2 ? 'كنزين زينة' : left + ' كنوز زينة'}.` : 'كمّلت كنوز الزينة كلها!')];
  if (A.loot.style) k.push(...A.loot.style.offer(q.id)); return k;
}

/* ---------- نافذة الختم ---------- */
const DM = 'https://ig.me/m/lamma.world', dlg = el('dialog', 'seal'); document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
const ART = '<svg viewBox="0 0 64 72" aria-hidden="true"><path d="M32 3 59 12v22c0 17-11 28-27 35C16 62 5 51 5 34V12z" fill="#ffc95e" stroke="#fff3cf" stroke-width="3"/><path d="m21 36 8 9 15-19" fill="none" stroke="#2a1700" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function sealDialog(q){
  const art = el('div', 'art'), code = el('output', 'code', q.code), h = el('h2', '', q.name), x = btn('x', '×', () => dlg.close()); art.innerHTML = ART; x.setAttribute('aria-label', 'إغلاق'); code.dir = 'ltr';
  const c = btn('cta', 'انسخ الكود', async () => { const ok = await A.copy(q.code); c.textContent = ok ? 'انتسخ الكود' : 'اضغط مطوّل عالكود وانسخه'; setTimeout(() => { c.textContent = 'انسخ الكود'; }, 2400); }), a = el('a', 'ghost', 'افتح خاص الصفحة'); a.href = DM; a.target = '_blank'; a.rel = 'noopener';
  dlg.replaceChildren(x, art, h, el('p', '', 'مبروك! لقيت ختم صمود نادر! ابعت هذا الكود + يوزرك على خاص الصفحة (DM) أول واحد… لتنضاف الحماية لخيمتك وتقترب من جائزة الناجين!'), code, c, a, el('p', 'sm', '(مسموح ختم واحد فقط لكل مسافر.)'));
  dlg.showModal ? dlg.open || dlg.showModal() : dlg.setAttribute('open', ''); c.focus();
}

/* ---------- العدّاد ---------- */
const IC = {seal:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 20.500 5v7c0 5-3.500 8-8.500 10-5-2-8.500-5-8.500-10V5z" fill="currentColor"/></svg>', gem:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12l4 6-10 11L2 10z" fill="currentColor"/></svg>'};
const pill = btn('loot', '', () => { const s = E('sheet'); s.dataset.k === 'loot' && !s.hidden ? A.closeSheet() : lootSheet(); }); pill.hidden = true; document.querySelector('.top').append(pill); A.keep.push(pill);
const avail = () => seals.filter(s => !s.claimedBy).length, got = () => box.decor.filter(i => decor.some(d => d.id === i)).length;
function paint(){ pill.innerHTML = `<span>${IC.seal}<b>${avail()}/${seals.length}</b></span><span>${IC.gem}<b>${got()}/${decor.length}</b></span>`; pill.setAttribute('aria-label', `أختام الصمود: ${avail()}/${seals.length}، كنوز الزينة: ${got()}/${decor.length}`); pill.hidden = !ready; }
function lootSheet(){
  const line = (ic, k, n, t) => { const d = el('div', 'row'), i = el('i'); i.innerHTML = ic; d.append(i, el('b', '', `${k}: `), el('b', 'num', `${n}/${t}`)); return d; };
  const kids = [head('كنوز الجزيرة'), line(IC.seal, 'أختام الصمود', avail(), seals.length)];
  const mine = seals.filter(s => box.seals[s.id]), won = seals.filter(s => s.claimedBy);
  for (const s of won){ const p = el('p', 'sm', `${s.name} صار مع `); p.append(el('bdi', '', s.claimedBy)); kids.push(p); }
  for (const s of mine) if (!s.claimedBy) kids.push(btn('ghost', `كود ${s.name}`, () => sealDialog({name:s.name, code:box.seals[s.id]})));
  kids.push(line(IC.gem, 'كنوز الزينة', got(), decor.length), el('p', 'sm', got() < decor.length ? 'لفّ الجزيرة، قرّب، واضغط عأي إشي غريب بتشوفه. ما في خريطة!' : 'كمّلت كنوز الزينة كلها!'));
  if (A.loot.style) kids.push(...A.loot.style.offer()); A.sheet(...kids); E('sheet').dataset.k = 'loot';
}
A.hook('close', () => { delete E('sheet').dataset.k; });

/* ---------- درع الفائز ---------- */
const shields = [];
const badgeTex = A.canTex(560, 100, (x, w, h) => {
  A.rr(x, 4, 4, w - 8, h - 8, 46); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5a3600'); g.addColorStop(1, '#2a1700'); x.fillStyle = g; x.fill(); x.lineWidth = 6; x.strokeStyle = '#ffc95e'; x.stroke();
  x.save(); x.translate(w - 86, 13); x.scale(1.04, 1.04); x.fillStyle = '#ffc95e'; x.fill(new Path2D('M32 3 59 12v22c0 17-11 28-27 35C16 62 5 51 5 34V12z')); x.strokeStyle = '#2a1700'; x.lineWidth = 8; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D('m21 36 8 9 15-19')); x.restore();
  x.fillStyle = '#ffe2a4'; x.font = '700 50px "Readex Pro", "Segoe UI", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText('محصّن بختم صمود', (w - 70)/2, h/2 + 3); });
const sealOf = it => seals.find(s => s.claimedBy && A.uniq(s.claimedBy) === A.uniq(it.t.name));
function buildShields(){
  for (const it of A.T().items){ if (!sealOf(it)) continue; const g = new THREE.Group(); g.position.copy(it.p); g.rotation.y = it.rot;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.02, 24, 10, 0, Math.PI*2, 0, Math.PI/2), new THREE.MeshBasicMaterial({color:0xffc24a, transparent:true, opacity:.12, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide, fog:false}));
    g.add(dome); const gl = new THREE.Sprite(new THREE.SpriteMaterial({map:A.GLOWW, color:0xffb52e, transparent:true, opacity:.6, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); gl.scale.setScalar(2.4); gl.position.y = .5; g.add(gl); scene.add(g); shields.push({g, dome, gl});
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map:badgeTex, transparent:true, depthWrite:false, depthTest:false, fog:false})); s.renderOrder = 31; s.visible = false; scene.add(s); it.badge = {s, asp:5.6}; A.badged.push(it); }
}
A.hook('card', it => { const s = sealOf(it); if (!s) return null; const d = el('div', 'sealed'), i = el('i'); i.innerHTML = ART; const t = el('div'); t.append(el('b', '', 'محصّن بختم صمود!'), el('span', '', s.name)); d.append(i, t); return d; });

/* ---------- الحركة ---------- */
A.hook('pick', pick);
A.hook('tick', (dt, wall) => {
  for (const q of all){
    if (q.gone) continue; const d = camera.position.distanceTo(q.c); q.g.visible = d < 60; if (!q.g.visible) continue;
    if (q.up){ q.up += dt; const u = clamp(q.up/.9); q.m.position.y = u*.7; q.m.rotation.y += dt*9; q.m.scale.setScalar(Math.max(1e-3, 1 - sm(.6, 1, u))); q.s.position.y = .24 + u*.7; q.s.material.opacity = .9*(1 - u); q.s.scale.setScalar(1.6); if (u >= 1){ q.gone = true; q.g.visible = false; } continue; }
    const near = 1 - sm(q.seal ? 3 : 4, q.seal ? 7 : 13, d), p = .5 + .5*Math.sin(wall*(q.seal ? 1.3 : 2.4) + q.ph); q.s.visible = near > .01; q.s.material.opacity = near*(q.seal ? .1 + .1*p : .22 + .3*p*p); q.s.scale.setScalar(q.r*(q.seal ? 2.6 : 3.2));
  }
  if (burst){ burst.t += dt; const P = spark.geometry.attributes.position, t = burst.t; dirs.forEach((u, i) => P.setXYZ(i, burst.p.x + u.x*t*1.3, burst.p.y + u.y*t*1.5 - 1.5*t*t, burst.p.z + u.z*t*1.3)); P.needsUpdate = true; spark.material.opacity = clamp(1.3 - t); if (t > 1.3){ burst = null; spark.visible = false; } }
  for (const s of shields){ const p = .5 + .5*Math.sin(wall*2); s.gl.material.opacity = .4 + .25*p; s.dome.material.opacity = .08 + .06*p; }
});

const blocked = (from, to, skip) => { const d = from.distanceTo(to); rc.ray.origin.copy(from); rc.ray.direction.copy(to).sub(from).normalize(); rc.near = .05; rc.far = d - skip; return ground(from, to) || rc.intersectObjects(solid, true).some(h => h.object.visible); };
A.loot = {box, blocked, save, NAMES, has:id => box.decor.includes(id), sealOf, btn, head, paint, style:null, decor:() => decor, dev:() => ({all, hidden, pick, solid, found, sealDialog, lootSheet})};
if (location.hostname === 'localhost') window.LOOT = Object.assign(A.loot, {A});      // للفحص عنا بس
fetch(window.LOOT_URL).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(D => {
  seals = D.seals; decor = D.decor; const c = cover(D.cover);
  for (const s of seals) if (!s.claimedBy) put(s, true); for (const q of decor) if (!A.loot.has(q.id)) put(q, false);
  const T = A.T(); solid = [c, ...A.palms.map(p => p.g), ...T.group.children.filter(o => o.isMesh && !o.material.transparent), scene.userData.bush].filter(Boolean);
  buildShields(); ready = true; paint(); A.renderer.shadowMap.needsUpdate = true;
}).catch(e => console.error('الكنوز', e));
});
