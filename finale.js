/* ================= صفحة النهاية: الناجي الوحيد =================
   بتشتغل بس إذا ببيانات الجزيرة في finale: {"survivor": "@يوزر"}. */
(window.JAZIRA_FEATURES = window.JAZIRA_FEATURES || []).push(function finale(A){
const {THREE, scene, el, E, uniq} = A, F = window.jazira.data().finale; if (!F) return;
const items = () => A.T().items, win = items().find(it => uniq(it.t.name) === uniq(F.survivor || '')), n = items().length, b = items().filter(it => it.beach).length;
/* عمود ضو ذهبي فوق خيمة الناجي */
if (win){
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,200,90,0)'); g.addColorStop(.5, 'rgba(255,226,150,1)'); g.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256); x.globalCompositeOperation = 'destination-in'; const v = x.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); x.fillStyle = v; x.fillRect(0, 0, 64, 256);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c), transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false, opacity:.38})); s.center.set(.5, 0); s.position.copy(win.p); s.scale.set(1.5, 16, 1); scene.add(s); let q = 0; A.hook('tick', dt => { q += dt; s.material.opacity = .5 + .16*Math.sin(q*2); });
}
A.hook('card', it => { const me = it === win, d = el('div', 'fin' + (me ? ' won' : '')); d.append(el('b', '', me ? 'الناجي الوحيد!' : 'الخيمة تدمّرت بالعاصفة'), el('span', '', me ? `1 من أصل ${n} مسافر` : 'بس الاسم محفوظ هون عالجزيرة')); return d; });
function show(){
  const h = el('header'), big = el('p', 'one'), go = el('button', 'cta', 'روح لخيمة الناجي'); h.append(el('h2', '', 'النهاية: الناجي الوحيد'), A.closeBtn()); big.dir = 'ltr'; big.append(el('b', '', '1'), ` / ${n}`); go.type = 'button'; go.onclick = () => A.openTent(win, true);
  const k = [h, big]; if (win) k.push(el('bdi', 'plate big', win.t.name)); k.push(el('p', 'sm', `الشط: ${b}  |  الجبل: ${n - b}`), el('p', '', 'العاصفة دمّرت الجزيرة، وخيمة وحدة بس ضلت واقفة. دوّر على اسمك فوق.')); if (win) k.push(go); A.sheet(...k); if (win) A.go(A.mk(win.p.clone().setY(win.p.y + .7), 13, Math.atan2(A.caveD.x, A.caveD.z) + .3, 1.3), 3.2);
}
if (!new URLSearchParams(location.search).get('user') && !new URLSearchParams(location.search).get('pic')) setTimeout(show, 2600);
const st = E('stat'); st.style.cursor = 'pointer'; st.style.pointerEvents = 'auto'; st.onclick = show;
});
