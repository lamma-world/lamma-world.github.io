/* ملف مبني لحاله من مشهد الريل. التعديل بـ tools/web وبعدين py tools/build_site.py */
(function(){
const WEB = {dpr:Math.min(window.devicePixelRatio || 1, 1.75), data:null, still:false}, GHOST = {};
const $ = i => document.getElementById(i) || (GHOST[i] = GHOST[i] || document.createElement('div'));
const oops = m => { document.getElementById('loadMsg').textContent = m; };
if (!window.THREE) return oops('النت ضعيف، حدّث الصفحة وجرّب كمان مرة');
fetch(window.DATA_URL).then(r => { if (!r.ok) throw r.status; return r.json(); }).then(d => {
  WEB.data = d; const gl = document.createElement('canvas').getContext('webgl'); if (!gl) return oops('متصفحك ما بيدعم العرض ثلاثي الأبعاد، افتح الرابط من كروم أو سفاري');
  boot();
}).catch(e => { console.error(e); oops('صار خطأ بالتحميل، حدّث الصفحة'); });
function boot(){
const SND = new Proxy({}, {get:() => () => {}}), EXP = {}, zone = {}, capEl = $('cap'), hud = $('hud'); let capIdx = -2;

/* ================= أدوات ================= */
const V3 = THREE.Vector3, C = h => new THREE.Color(h);
const clamp = (x,a=0,b=1) => Math.min(b, Math.max(a, x));
const sm = (a,b,x) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t); };
const lerp = (a,b,t) => a + (b-a)*t;
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed>>>15, 1|seed); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14) >>> 0) / 4294967296; }; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ================= البيانات ================= */
const DEFAULT = WEB.data;
const LS = 'island1000.v1';
const clone = o => JSON.parse(JSON.stringify(o));
function normLoc(v){
  v = String(v || '').trim().toLowerCase();
  if (/^(beach|b|شط|الشط|شاطئ|الشاطئ|عالشط|على الشط)$/.test(v)) return 'beach';
  if (/^(mountain|m|جبل|الجبل|عالجبل|فوق الجبل)$/.test(v)) return 'mountain';
  return null;
}
// الاسم ممكن يكون يوزر إنستغرام: "ahmad_99" أو "@Ahmad_99" ← "@ahmad_99" (بدون تكرار)
function normName(v){
  let s = String(v || '').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
  if (/^@?[A-Za-z0-9._]{1,30}$/.test(s)) s = '@' + s.replace(/^@/, '').toLowerCase();
  return s.slice(0, 31);
}
// أماكن خاصة طلبها المسافرين بالتعليقات (spot): فوق الشجرة، بين نخلتين، جنب نخلة، الخضار، معزول، سفح الجبل. [زاوية عن نص الشط، البعد] لكل واحد
const SPOT_AT = {tree:[[-.38,.68],[.2,.6],[-.3,.62]], palms:[[.16,.7],[.44,.67],[.95,.76]], palm:[[.78,.74],[-.2,.75],[1.1,.75]], green:[[-.1,.7],[.3,.63],[.02,.6],[.7,.66]], alone:[[-.56,.8],[.92,.84],[1.25,.84]], slope:[[-4.5,9.3],[5,9.3],[-7.5,8]]};
function sanitize(d){
  const o = Object.assign(clone(DEFAULT), d || {});
  o.day = Math.max(1, parseInt(o.day) || 1);
  o.daysLeft = Math.max(0, parseInt(o.daysLeft) || 0);
  o.totalSeats = Math.max(1, parseInt(o.totalSeats) || 1000);
  o.duration = clamp(+o.duration || 17, 8, 60);
  o.maxLabels = Math.max(0, parseInt(o.maxLabels) || 80);
  o.stormMode = !!o.stormMode;
  const bt = (Array.isArray(o.beats) ? o.beats : []).map(Number);
  if (bt.length === baseT(o).length - 2 && bt.every((v, i) => v > (i ? bt[i-1] : 0) && v < o.duration)) o.beats = bt; else delete o.beats;
  o.featured = clamp(o.featured === undefined ? 8 : parseInt(o.featured) || 0, 0, 20);
  o.travelers = (Array.isArray(o.travelers) ? o.travelers : []).map(t => ({
    name: normName(t && t.name),
    platform: (t && (t.platform === 'instagram' || t.platform === 'youtube')) ? t.platform : undefined,
    location: normLoc(t && t.location) || 'beach',
    joinedDay: parseInt(t && t.joinedDay) || 0,
    spot: t && SPOT_AT[t.spot] ? t.spot : undefined, look: t && t.look && typeof t.look === 'object' ? {cloth:String(t.look.cloth || ''), add:Array.isArray(t.look.add) ? t.look.add.map(String) : []} : undefined, near: t && Array.isArray(t.near) ? t.near.map(n => String(n).toLowerCase()) : undefined
  })).filter((t, i, a) => t.name && a.findIndex(u => u.name.toLowerCase() === t.name.toLowerCase() && u.platform === t.platform) === i);
  for (const k of ['captions','captionsStorm'])
    o[k] = (Array.isArray(o[k]) ? o[k] : clone(DEFAULT[k])).map(c => Object.assign({from:+c.from||0, to:+c.to||0, text:String(c.text||'')}, c.say ? {say:String(c.say)} : {}, c.sfx ? {sfx:String(c.sfx)} : {}));
  for (const k of ['voice','voiceStorm'])
    o[k] = (Array.isArray(o[k]) ? o[k] : clone(DEFAULT[k] || [])).filter(v => v && v.say).map(v => Object.assign(
      v.at != null && v.at !== '' ? {at:+v.at || 0} : {gap:+v.gap || .3}, {say:String(v.say)}));
  return o;
}
let data;
const hot = window.claude && window.claude.hot;
// تعديلات اللوحة بتنحفظ بالمتصفح، بس إذا عدّلت بلوك island-data بالملف، الملف بيكسب
const SRC = 0;
function saved(){ try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); return s && s.src === SRC ? s.data : null; } catch(e){ return null; } }
function persist(){ try { localStorage.setItem(LS, JSON.stringify({src:SRC, data})); } catch(e){} }
if (hot && hot.snapshot) hot.snapshot(() => ({ data }));

const ORD = ['','الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر'];
const ORD_SAY = ['','الأَوَّل','التَّانِي','التَّالِت','الرَّابِع','الخَامِس','السَّادِس','السَّابِع','التَّامِن','التَّاسِع','العَاشِر'];
const NUM_SAY = ['','وَاحَد','تِنِين','تَلَات','أَرْبَع','خَمِس','سِتّ','سَبِع','تَمَان','تِسِع','عَشِر'];
const daysTxt = n => n <= 0 ? 'ولا يوم' : n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوم`;
const daysSay = n => n <= 0 ? 'وَلَا يَوْم' : n === 1 ? 'يَوْم وَاحَد' : n === 2 ? 'يُومِين' : n <= 10 ? `${NUM_SAY[n]} أيَّام` : `${n} يَوْم`;
// اليوم 2 وطالع (بدون عاصفة) = سيناريو المتابعة اليومي: أرقام، أسماء، تشويق، دعوة
const daily = () => !data.stormMode && data.day >= 2;
// event:"chest" = قصة اليوم الثاني (ريح + صندوق غامض + تقوية الخيام)
const chestDay = () => daily() && data.event === 'chest';
// event:"cave" = قصة اليوم الثالث (فتح الصندوق + الخريطة + المغارة المخفية)
const caveDay = () => daily() && data.event === 'cave';
const supplyDay = () => daily() && data.event === 'supply';
// event:"duel" = قصة اليوم الرابع (غيوم سودا، مناطق محمية، الشط ضد الجبل)
const duelDay = () => daily() && (data.event === 'duel' || data.event === 'game' || data.event === 'prestorm');
// event:"game" = اليوم الخامس (نفس شبكة الخيام، بمشاهد ثانية)
const D6 = DEFAULT.event === 'prestorm', GD = DEFAULT.event === 'game' || D6;      // event:"prestorm" = اليوم السادس: نفس الشبكة، سما رمادية ومطر خفيف ومشاهده لحاله
const bigDay = () => supplyDay() || duelDay();      // نفس توزيع الخيام وترتيب الأسماء
const story = () => chestDay() || caveDay() || bigDay();
// السيناريو مكتوب على ثواني مرجعية، وهاي بتحوّله للثواني الحقيقية حسب beats (توقيت الصوت)
const baseT = o => o.event === 'chest' ? [0, 3, 6, 10, 14, 19] : o.event === 'cave' ? [0, 3, 6, 12, 16, 21] : o.event === 'supply' ? [0, 3, 7, 10, 16, 19, 22] : o.event === 'prestorm' ? [0, 7.9, 17.95, 24.6, 34, 43.3, 47.1] : o.event === 'game' ? [0, 7.65, 15.85, 22.12, 30.12, 40.1, 46.5] : o.event === 'duel' ? [0, 6.2, 14.2, 26.75, 29.5, 36.4] : [0, 3, 6, 10, 15.5];
function rt(x){
  const D = data.duration, A = baseT(data), n = A.length - 1, B = data.beats ? [0, ...data.beats, D] : A.map(a => a*D/A[n]);
  let i = 0; while (i < n - 1 && x > A[i+1]) i++;
  return B[i] + (x - A[i])*(B[i+1] - B[i])/(A[i+1] - A[i]);
}
const stormIn = n => n <= 0 ? 'اليوم' : n === 1 ? 'بكرا' : n === 2 ? 'بعد يومين' : n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يوم`;
const travelersTxt = n => n === 0 ? 'ولا مسافر' : n === 1 ? 'مسافر واحد' : n === 2 ? 'مسافرَين' : n <= 10 ? `${n} مسافرين` : `${n} مسافر`;
const statusLive = n => n === 0 ? 'الجزيرة لسا فاضية' : status(n);
const status = n => n === 0 ? 'الجزيرة فاضية' : n === 1 ? 'أول مسافر وصل' : n <= 10 ? `${n} مسافرين وصلوا` : `${n} مسافر وصلوا`;
function counts(){ let b = 0, m = 0; for (const t of data.travelers) t.location === 'beach' ? b++ : m++; return {beach:b, mountain:m, all:b+m}; }
function guardsTxt(){      // "حماية طبقتين: 15  |  طبقة وحدة: 2"
  const n = {}; for (const t of data.travelers){ const k = clamp(data.day - t.joinedDay, 0, 5); n[k] = (n[k] || 0) + 1; }
  const nm = k => k === 0 ? 'خيم جديدة' : k === 1 ? 'طبقة وحدة' : k === 2 ? 'طبقتين' : `${k} طبقات`;
  const ks = Object.keys(n).map(Number).sort((a, b) => b - a), top = ks.filter(k => k > 0);
  return (top.length ? 'حماية ' : '') + ks.slice(0, 3).map(k => `${nm(k)}: *${n[k]}*`).join('  |  ');
}
function fill(s){
  const c = counts();
  const map = {day:data.day, dayName:ORD[data.day] || data.day, dayNameSay:ORD_SAY[data.day] || data.day, daysLeft:data.daysLeft, daysLeftTxt:daysTxt(data.daysLeft), daysLeftSay:daysSay(data.daysLeft), stormIn:stormIn(data.daysLeft),
    count:c.all, beach:c.beach, mountain:c.mountain, seatsLeft:Math.max(0, data.totalSeats - c.all), status:status(c.all), statusLive:statusLive(c.all), travelers:travelersTxt(c.all), guards:guardsTxt(), total:data.totalSeats};
  return s.replace(/\{(\w+)\}/g, (m, k) => k in map ? map[k] : m);
}

/* ================= المشهد ================= */
const stage = $('stage'), canvas = $('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:WEB.dpr < 1.6, powerPreference:'high-performance'});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 9/16, 0.3, 4000);
function resize(){
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(WEB.dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(resize); ro.observe(stage);

/* ألوان الغروب والعاصفة */
const PAL = {
  blue: {h0:'#e8935f',h1:'#8a5a78',h2:'#36477f',h3:'#081231',sun:'#ffb277',sunI:.55,deep:'#071a3a',shallow:'#1d7f97',fog:'#4b4f7c',fogNear:120,fogFar:560,amp:.42,stars:1,
         hemiSky:'#8fa0e0',hemiGround:'#1b2448',hemiI:.62,sunLI:.72,sunLC:'#ff9f78',fillC:'#5f86ff',fillI:.5,cloud:'#6d6a9c',bg:'#081231'},
  calm: {h0:'#ffc66e',h1:'#ff8b48',h2:'#c4604f',h3:'#0b1a44',sun:'#ffd08c',sunI:1,deep:'#0a2541',shallow:'#27a39c',fog:'#d58763',fogNear:150,fogFar:620,amp:.24,stars:.8,
         hemiSky:'#ffc69c',hemiGround:'#28345a',hemiI:.7,sunLI:1.25,sunLC:'#ffb27c',fillC:'#6d86ff',fillI:.3,cloud:'#ffb995',bg:'#0c1940'},
  storm:{h0:'#6d6c6c',h1:'#4c5058',h2:'#2d3440',h3:'#10151d',sun:'#a69c8f',sunI:.15,deep:'#0d1a22',shallow:'#335a5c',fog:'#3c424b',fogNear:30,fogFar:260,amp:1.1,stars:0,
         hemiSky:'#8592a4',hemiGround:'#161b24',hemiI:.6,sunLI:.15,sunLC:'#9aa3b0',fillC:'#8090b0',fillI:.22,cloud:'#3b4049',bg:'#10151d'}
};
for (const p of Object.values(PAL)) for (const k in p) if (typeof p[k] === 'string') p[k] = C(p[k]);

const U = {
  uTime:{value:0}, uAmp:{value:.24}, uStorm:{value:0}, uFlash:{value:0}, uStars:{value:.8},
  uH0:{value:C(0)}, uH1:{value:C(0)}, uH2:{value:C(0)}, uH3:{value:C(0)},
  uSunDir:{value:new V3(0,.1,-1)}, uSunCol:{value:C(0)}, uSunI:{value:1},
  uDeep:{value:C(0)}, uShallow:{value:C(0)}, uFogNear:{value:150}, uFogFar:{value:620}
};
const SKY = `
uniform vec3 uH0,uH1,uH2,uH3,uSunDir,uSunCol; uniform float uSunI,uFlash,uStars;
vec3 skyCol(vec3 d){
  float y=max(d.y,0.);
  vec3 c=mix(uH0,uH1,smoothstep(0.,.07,y));
  c=mix(c,uH2,smoothstep(.05,.26,y));
  c=mix(c,uH3,smoothstep(.2,.78,y));
  float sd=max(dot(normalize(d),uSunDir),0.);
  c+=uSunCol*uSunI*(pow(sd,8.)*.32+pow(sd,70.)*.55);
  c+=uSunCol*uSunI*.28*exp(-y*13.)*pow(sd,2.);
  return c+uFlash*vec3(.55,.6,.75)*(1.-y*.4);
}`;
const WAVES = `
uniform float uTime,uAmp;
float islandR(float a){return 30.+3.*sin(3.*a+1.)+2.*sin(5.*a+2.)+1.2*sin(9.*a+.5);}
float dampF(vec2 p){float d=length(p)-islandR(atan(p.y,p.x));return mix(.22,1.,smoothstep(-2.,16.,d));}
float W(vec2 p,vec2 d,float k,float s,float a,inout vec2 g){float ph=dot(d,p)*k+uTime*s;g+=d*k*a*cos(ph);return a*sin(ph);}
float waves(vec2 p,out vec2 g){g=vec2(0.);float h=0.;
  h+=W(p,normalize(vec2(1.,.35)),.11,1.0,1.,g);
  h+=W(p,normalize(vec2(-.45,1.)),.18,1.4,.6,g);
  h+=W(p,normalize(vec2(.7,-.8)),.31,2.0,.32,g);
  h+=W(p,normalize(vec2(-.9,-.25)),.52,2.6,.16,g);
  return h;}`;

const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({
  uniforms:U, side:THREE.BackSide, depthWrite:false, fog:false,
  vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:SKY+`varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);
    float sd=dot(d,uSunDir);c+=uSunCol*uSunI*(smoothstep(.9992,.9996,sd)*1.4);
    vec3 p=floor(d*360.);float st=fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);
    c+=step(.9984,st)*smoothstep(.32,.85,d.y)*uStars*vec3(.95,.97,1.);
    gl_FragColor=vec4(c,1.);}`
}));
sky.renderOrder = -2; scene.add(sky);

const waterGeo = new THREE.PlaneGeometry(1500, 1500, 300, 300); waterGeo.rotateX(-Math.PI/2);
const water = new THREE.Mesh(waterGeo, new THREE.ShaderMaterial({
  uniforms:U,
  vertexShader:WAVES+`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vec2 g;
    w.y+=waves(w.xz,g)*uAmp*dampF(w.xz);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:SKY+WAVES+`uniform vec3 uDeep,uShallow;uniform float uFogNear,uFogFar,uStorm;varying vec3 vW;
  void main(){vec2 p=vW.xz;vec2 g;float dm=dampF(p);waves(p,g);g*=uAmp*dm;float t=uTime;float fd=1.-smoothstep(30.,200.,length(vW-cameraPosition));
    g+=vec2(cos(p.x*1.7+t*2.3+sin(p.y*.9)),cos(p.y*1.9-t*2.+sin(p.x*1.1)))*(.04+.07*uStorm)*fd;
    g+=vec2(cos(p.x*3.9-p.y*1.3+t*3.1),cos(p.y*4.3+p.x*.7-t*3.4))*(.018+.035*uStorm)*fd;
    vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 v=normalize(cameraPosition-vW);
    float fr=.03+.97*pow(1.-max(dot(n,v),0.),5.);
    vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 sk=skyCol(r);
    float a=atan(p.y,p.x);float d=length(p)-islandR(a)*.955;
    float sh=exp(-max(d,0.)/7.);
    vec3 c=mix(uDeep,uShallow,sh*.85);
    c=mix(c,sk,clamp(fr*1.1+.07,0.,1.));
    float sd=max(dot(r,uSunDir),0.);
    c+=uSunCol*uSunI*(pow(sd,350.)*2.6+pow(sd,28.)*.28);
    float fm=(1.-smoothstep(0.,2.4+uStorm*3.5,d))*(.55+.45*sin(d*4.-t*2.2+sin(a*20.)*.8));
    fm*=smoothstep(-1.2,0.,d);
    fm+=uStorm*smoothstep(.55,1.,sin(p.x*.4+p.y*.25+t*1.3)*sin(p.y*.33-t*.9))*.35;
    c=mix(c,vec3(1.,.96,.9),clamp(fm,0.,1.)*.75);
    float f=smoothstep(uFogNear,uFogFar,length(vW-cameraPosition));
    c=mix(c,skyCol(normalize(vec3(-v.x,.015,-v.z))),f);
    gl_FragColor=vec4(c,1.);}`
}));
scene.add(water);

scene.fog = new THREE.Fog(0xd58763, 150, 620);
const hemi = new THREE.HemisphereLight(0xffc69c, 0x28345a, .7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffb27c, 1.25);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left:-52, right:52, top:52, bottom:-52, near:1, far:400});
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
const fillL = new THREE.DirectionalLight(0x6d86ff, .3); fillL.position.set(60, 40, 80); scene.add(fillL);

/* ================= الجزيرة ================= */
const islandR = a => 30 + 3*Math.sin(3*a+1) + 2*Math.sin(5*a+2) + 1.2*Math.sin(9*a+.5);
const PC = {x:-2, z:-4}, PR = 10.5;
const nz = (x,z) => Math.sin(x*.37+z*.21)*Math.cos(z*.41-x*.13) + .5*Math.sin(x*.9+1.3)*Math.sin(z*.8+2.1);
function H(x, z){
  const r = Math.hypot(x, z), a = Math.atan2(z, x), s = r / islandR(a);
  let h = s >= 1 ? -.3 - (s-1)*22 : -.3 + 1.5*sm(1,.72,s) + 1.1*sm(.72,.35,s) + nz(x,z)*.35*sm(.8,.55,s);
  h = Math.max(h, -8);
  const pr = Math.hypot(x-PC.x, z-PC.z) + nz(x*1.4, z*1.4)*1.1;
  const p = sm(PR*1.35, PR*.72, pr);
  return h + p*7 + p*nz(x*.5, z*.5)*.12;
}
const bp = (a, s, y) => { const R = islandR(a)*s; return new V3(Math.cos(a)*R, y === undefined ? H(Math.cos(a)*R, Math.sin(a)*R) : y, Math.sin(a)*R); };

const R0 = rng(11);
{
  const g = new THREE.PlaneGeometry(108, 108, 216, 216); g.rotateX(-Math.PI/2);
  const pa = g.attributes.position, col = new Float32Array(pa.count*3);
  const sand = C('#e8c07a'), wet = C('#b88c58'), gA = C('#4f8237'), gB = C('#79a447'), rock = C('#8a6a50'), top = C('#8bb055'), bed = C('#7b6a4a');
  const c = new THREE.Color();
  for (let i = 0; i < pa.count; i++){
    const x = pa.getX(i), z = pa.getZ(i), h = H(x, z);
    pa.setY(i, h);
    const s = Math.hypot(x,z) / islandR(Math.atan2(z,x)), e = .6;
    const slope = (Math.abs(H(x+e,z)-H(x-e,z)) + Math.abs(H(x,z+e)-H(x,z-e))) / (2*e);
    c.copy(gA).lerp(gB, .5 + .5*nz(x*.7, z*.7));
    c.lerp(sand, sm(.6,.75,s) * (1 - sm(1.8,2.8,h)));
    if (h < .4) c.lerp(wet, sm(.4,-.2,h));
    if (h < -.4) c.copy(bed);
    const rf = sm(.5,1.05,slope) * sm(2.6,3.8,h); c.lerp(rock, rf);
    if (h > 8.4) c.lerp(top, sm(8.4,9,h) * (1-rf));
    c.multiplyScalar(.95 + R0()*.1);
    col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true, roughness:.95, metalness:0}));
  m.receiveShadow = true; scene.add(m);
}

/* شجر النخيل */
const palms = [];
function makePalm(h, lean){
  const g = new THREE.Group();
  const curve = new THREE.QuadraticBezierCurve3(new V3(0,0,0), new V3(lean*.15*h, h*.55, 0), new V3(lean*.55*h, h, 0));
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, .17, 6), new THREE.MeshStandardMaterial({color:0x86603d, flatShading:true, roughness:1}));
  trunk.castShadow = true; g.add(trunk);
  const crown = new THREE.Group(); crown.position.copy(curve.getPoint(1)); g.add(crown);
  const leafMat = new THREE.MeshStandardMaterial({color:0x3f7b33, flatShading:true, side:THREE.DoubleSide, roughness:.9});
  for (let k = 0; k < 8; k++){
    const fg = new THREE.PlaneGeometry(1, 1, 2, 8), fp = fg.attributes.position, L = 2.6 + R0()*.8;
    for (let i = 0; i < fp.count; i++){
      const u = fp.getX(i), v = fp.getY(i) + .5;
      fp.setXYZ(i, u*(.95*Math.sin(Math.PI*v)+.08), .35*v*L - 1.25*v*v*L*.5, v*L);
    }
    fg.computeVertexNormals();
    const f = new THREE.Mesh(fg, leafMat); f.castShadow = true;
    f.rotation.y = k*Math.PI/4 + R0()*.3; f.rotation.x = -.15 + R0()*.25;
    crown.add(f);
  }
  const nut = new THREE.MeshStandardMaterial({color:0x4a3320, flatShading:true});
  for (let k = 0; k < 3; k++){ const n = new THREE.Mesh(new THREE.IcosahedronGeometry(.17,0), nut); n.position.set(Math.cos(k*2.1)*.22, -.2, Math.sin(k*2.1)*.22); crown.add(n); }
  return {g, crown};
}

/* المواقع */
const HERO_A = 1.25, HERO_S = .85;
const hp = bp(HERO_A, HERO_S), ho = new V3(Math.cos(HERO_A), 0, Math.sin(HERO_A)), ht = new V3(-Math.sin(HERO_A), 0, Math.cos(HERO_A));

for (const [da, s, h] of [[.42,.7,6.2],[-.5,.72,5.4],[.95,.69,6.8],[1.75,.71,5.8],[2.6,.7,6.4],[-1.35,.7,6.],[-2.2,.72,5.2],[3.4,.69,6.6],[-.9,.66,7],[2.1,.66,5]]){
  const a = HERO_A + da, p = makePalm(h, .9 + R0()*.5), pos = bp(a, s);
  p.g.position.copy(pos).y -= .1; p.g.rotation.y = -a + (R0()-.5)*.6;
  p.ph = R0()*6.28; scene.add(p.g); palms.push(p);
}
/* شجيرات وصخور */
{
  const n = 90, bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({flatShading:true, roughness:1}), n);
  const d = new THREE.Object3D(), cs = [C('#3d6e2e'), C('#557f34'), C('#2f5a2a'), C('#6a8f3a')];
  let i = 0, tries = 0;
  while (i < n && tries++ < 3000){
    const a = R0()*Math.PI*2, s = .18 + R0()*.5, p = bp(a, s), pr = Math.hypot(p.x-PC.x, p.z-PC.z);
    if (pr < PR*.8) continue;
    const sc = .35 + R0()*.6; d.position.set(p.x, p.y - .15*sc, p.z); d.scale.set(sc*1.2, sc*.85, sc*1.2); d.rotation.set(0, R0()*6, 0); d.updateMatrix();
    bush.setMatrixAt(i, d.matrix); bush.setColorAt(i, cs[i % 4]); i++;
  }
  scene.userData.bush = bush; bush.count = i; bush.castShadow = true; bush.receiveShadow = true; scene.add(bush);
  const rk = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({color:0x7d6f62, flatShading:true, roughness:1}), 26);
  for (let k = 0; k < 26; k++){
    const a = R0()*Math.PI*2; if (Math.abs(((a-HERO_A+Math.PI*3)%(Math.PI*2))-Math.PI) < .25) { k--; continue; }
    const s = k < 18 ? .95 + R0()*.08 : .4 + R0()*.2, p = bp(a, s), sc = .35 + R0()*.8;
    d.position.set(p.x, Math.max(p.y, -.6) - .1, p.z); d.scale.set(sc, sc*.7, sc*1.1); d.rotation.set(R0(), R0()*6, R0()); if (k < 18 && Math.abs(((a-HERO_A+Math.PI*3)%(Math.PI*2))-Math.PI) < .7) d.scale.setScalar(1e-4);   // الواجهة فاضية قدام الصندوق والخيام
    d.updateMatrix(); rk.setMatrixAt(k, d.matrix);
  }
  rk.castShadow = true; scene.add(rk); scene.userData.rocks = rk;
}

/* ================= قوام (Textures) ================= */
function glowTex(){
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,240,210,1)'); g.addColorStop(.18,'rgba(255,190,100,.85)'); g.addColorStop(.5,'rgba(255,140,50,.22)'); g.addColorStop(1,'rgba(255,120,40,0)');
  x.fillStyle = g; x.fillRect(0,0,128,128); return new THREE.CanvasTexture(c);
}
function cloudTex(seed){
  const r = rng(seed), c = document.createElement('canvas'); c.width = 512; c.height = 200; const x = c.getContext('2d');
  for (let i = 0; i < 26; i++){
    const cx = 60 + r()*392, cy = 110 + (r()-.5)*60 - Math.sin((cx-60)/392*Math.PI)*30, rad = 30 + r()*60;
    const g = x.createRadialGradient(cx,cy,0,cx,cy,rad); g.addColorStop(0,'rgba(255,255,255,.55)'); g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0,0,512,200);
  }
  return new THREE.CanvasTexture(c);
}
function rr(x, X, Y, w, h, r){ x.beginPath(); x.moveTo(X+r,Y); x.arcTo(X+w,Y,X+w,Y+h,r); x.arcTo(X+w,Y+h,X,Y+h,r); x.arcTo(X,Y+h,X,Y,r); x.arcTo(X,Y,X+w,Y,r); x.closePath(); }
function textTex(text, o){
  const c = document.createElement('canvas'), x = c.getContext('2d'), fs = o.fs || 48;
  const font = `${o.w || 600} ${fs}px ${o.font || '"Readex Pro"'}, system-ui, sans-serif`;
  x.font = font; const tw = Math.ceil(x.measureText(text).width), pad = o.pad != null ? o.pad : fs*.7;
  c.width = tw + pad*2; c.height = Math.ceil(fs*(o.lh || 1.75));
  x.font = font; x.direction = o.ltr ? 'ltr' : /[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (o.bg){ rr(x, 3, 3, c.width-6, c.height-6, (c.height-6)/2); x.fillStyle = o.bg; x.fill(); if (o.border){ x.lineWidth = 3; x.strokeStyle = o.border; x.stroke(); } }
  if (o.shadow){ x.shadowColor = o.shadow; x.shadowBlur = fs*.35; }
  x.fillStyle = o.color || '#fff'; x.fillText(text, c.width/2, c.height/2 + fs*.06);
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.anisotropy = 4;
  return {t, aspect:c.width/c.height};
}
const GLOW = glowTex();

/* غيوم */
const clouds = new THREE.Group(), stormClouds = new THREE.Group(); scene.add(clouds, stormClouds);
const sunAz = Math.atan2(-.9, -.42);
for (let i = 0; i < 16; i++){
  const az = sunAz + (R0()-.5)*2.6, dist = 900 + R0()*300, el = .03 + R0()*.13;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex(i+3), transparent:true, depthWrite:false, fog:false, opacity:.75}));
  s.position.set(Math.cos(az)*dist, Math.tan(el)*dist + 20, Math.sin(az)*dist);
  const w = 260 + R0()*320; s.scale.set(w, w*.36, 1); clouds.add(s);
}
for (let i = 0; i < 34; i++){
  const az = R0()*Math.PI*2, dist = 260 + R0()*420, el = .1 + R0()*.22;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex(i+50), transparent:true, depthWrite:false, fog:false, opacity:0, color:0x2c3038}));
  s.position.set(Math.cos(az)*dist, Math.tan(el)*dist + 30, Math.sin(az)*dist);
  const w = 300 + R0()*360; s.scale.set(w, w*.42, 1); stormClouds.add(s);
}

/* طيور */
const birds = [], birdMat = new THREE.MeshBasicMaterial({color:0x1c1520, side:THREE.DoubleSide, transparent:true});
for (let i = 0; i < 7; i++){
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
  const m = new THREE.Mesh(g, birdMat); m.frustumCulled = false; scene.add(m);
  birds.push({m, r:42 + R0()*22, h:20 + R0()*14, sp:.1 + R0()*.06, ph:R0()*6.28, f:5 + R0()*3});
}

/* مطر */
const RN = 3200, rainPos = new Float32Array(RN*6), drops = [];
for (let i = 0; i < RN; i++) drops.push([(R0()-.5)*90, (R0()-.5)*60, (R0()-.5)*90, .8 + R0()*.4]);
const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({color:0xc4d0de, transparent:true, opacity:0, depthWrite:false, fog:false}));
rain.frustumCulled = false; scene.add(rain);

/* ================= الخيام ================= */
function tentGeo(w = 1.3, h = 1.05, d = 1.6){
  const W = w/2, D = d/2, A=[-W,0,D], B=[W,0,D], Cc=[0,h,D], Dd=[-W,0,-D], E=[W,0,-D], F=[0,h,-D];
  const v = [A,B,Cc, Dd,F,E, A,Cc,F, A,F,Dd, B,E,F, B,F,Cc].flat();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
function doorGeo(w = 1.3, h = 1.05, d = 1.6){
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w*.17,0,d/2+.01, w*.17,0,d/2+.01, 0,h*.62,d/2+.01], 3)); g.computeVertexNormals(); return g;
}
const TENT = tentGeo(), DOOR = doorGeo(), EDGES = new THREE.EdgesGeometry(TENT);
const tentMat = new THREE.MeshStandardMaterial({color:0xffffff, emissive:0xff7a2a, emissiveIntensity:.18, flatShading:true, roughness:.85});
const doorMat = new THREE.MeshBasicMaterial({color:0xffb85e});
const wireMat = new THREE.LineBasicMaterial({color:0xffffff, transparent:true, opacity:.5, depthWrite:false});
const ringGeo = (() => { const p = []; for (let i = 0; i <= 40; i++){ const a = i/40*Math.PI*2; p.push(Math.cos(a)*1.25, .06, Math.sin(a)*1.25); } return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); })();
const CLOTH = ['#f3dcb0','#e9a35f','#d8664c','#4f8fc0','#f2efe6','#7fb46c','#c7a3dc','#f0c94e'].map(C);

/* البطل: الخيمة الأولى المضيئة + لافتة "اسمك؟" */
const hero = new THREE.Group(); hero.position.copy(hp).y -= .05; hero.rotation.y = Math.atan2(ho.x, ho.z); scene.add(hero);
{
  const t = new THREE.Mesh(TENT, new THREE.MeshStandardMaterial({color:0xf5e3c0, emissive:0xff8a30, emissiveIntensity:.32, flatShading:true, roughness:.85}));
  t.scale.setScalar(1.45); t.castShadow = true; t.receiveShadow = true; hero.add(t);
  const dr = new THREE.Mesh(DOOR, new THREE.MeshBasicMaterial({color:0xffc070})); dr.scale.setScalar(1.45); hero.add(dr);
  const post = new THREE.MeshStandardMaterial({color:0x5b3d24, flatShading:true});
  // فانوس
  const lp = new THREE.Mesh(new THREE.CylinderGeometry(.05,.06,1.9,6), post); lp.position.set(-1.55, .95, 1.1); lp.castShadow = true; hero.add(lp);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(.5,.05,.05), post); arm.position.set(-1.35, 1.86, 1.1); hero.add(arm);
  const lan = new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.28,8), new THREE.MeshBasicMaterial({color:0xffd59a})); lan.position.set(-1.15, 1.62, 1.1); hero.add(lan);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW, color:0xffb060, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false})); glow.position.copy(lan.position); glow.scale.setScalar(3.2); hero.add(glow);
  const light = new THREE.PointLight(0xffa850, 2.4, 16, 2); light.position.copy(lan.position); hero.add(light);
  const inner = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW, color:0xff9a40, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, opacity:.8})); inner.position.set(0,.55,1.3); inner.scale.setScalar(2.6); hero.add(inner);
  hero.userData = {light, glow, inner};
  // لافتة
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(.06,.07,1.5,6), post); sp.position.set(1.75, .75, 1.3); sp.castShadow = true; hero.add(sp);
  hero.userData.signPost = sp;
}
function buildSign(){
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#c99a5d'; x.fillRect(0,0,512,256);
  for (let i = 0; i < 8; i++){ x.fillStyle = `rgba(90,55,25,${.08+.06*(i%3)})`; x.fillRect(0, i*32 + 6, 512, 3); }
  x.strokeStyle = '#6b4523'; x.lineWidth = 14; x.strokeRect(7,7,498,242);
  x.font = '700 132px "El Messiri", serif'; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#3a2210';
  x.fillText('اسمك؟', 256, 136);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  const wood = new THREE.MeshStandardMaterial({color:0x8a5f36, flatShading:true});
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.5,.75,.07), [wood,wood,wood,wood,new THREE.MeshStandardMaterial({map:t, roughness:.9, emissive:0x3a1d08, emissiveIntensity:.25}),wood]);
  board.position.set(1.75, 1.55, 1.34); board.rotation.y = -.25; board.castShadow = true; hero.add(board);
}

/* أماكن الخيام */
function beachSlot(k){
  const per = 56, ring = Math.floor(k / per), j = k % per + 1, m = Math.ceil(j/2) * (j % 2 ? 1 : -1);
  const rs = [.85,.79,.905,.745][ring % 4], off = (ring % 4) * .028 + Math.floor(ring/4) * .013;
  const a = HERO_A + m * (Math.PI*2/per) + off;
  const p = bp(a, rs);
  return {p, rot:Math.atan2(Math.cos(a), Math.sin(a))};
}
let _face = null;      // ظهر الجبل ما بيبيّن بالكاميرا: الخيام بتتوزع عالقمة ووجه الجبل بس
function mountSlot(k){
  if (bigDay()){
    if (!_face){ _face = []; for (let j = 0; j < 400; j++){ const r = 1.62*Math.sqrt(j + .6), a = j*2.39996 + .9; if (Math.cos(a)*r*caveD.x + Math.sin(a)*r*caveD.z > -2) _face.push(j); } }
    k = _face[k] ?? k;
  }
  const r = 1.62*Math.sqrt(k + .6), a = k*2.39996 + .9;
  const x = PC.x + Math.cos(a)*r, z = PC.z + Math.sin(a)*r;
  return {p:new V3(x, H(x,z), z), rot:Math.atan2(Math.cos(a), Math.sin(a))};
}

function spotSlot(kind, n){
  const list = SPOT_AT[kind], [u, v] = list[(n - 1) % list.length], x = Math.floor((n - 1) / list.length);
  if (kind === 'slope'){ const q = new V3(PC.x, 0, PC.z).addScaledVector(caveD, v).addScaledVector(caveX, u + x*2.6); q.y = H(q.x, q.z) + .25; return {p:q, rot:Math.atan2(caveD.x, caveD.z)}; }
  const a = HERO_A + u + x*.13, q = bp(a, v), gy = q.y; if (kind === 'tree') q.y += 2.7;
  return {p:q, gy, rot:Math.atan2(Math.cos(a), Math.sin(a))};
}
// اللي حوالين الخيمة بالمكان الخاص: شجرة ومنصة وسلم، نخلتين، شجيرات، تراب مرفوع عالجوانب… وراية للقائد
const spotMat = c => new THREE.MeshStandardMaterial({color:c, flatShading:true, roughness:.95, side:THREE.DoubleSide});
function buildSpots(items, group){
  for (const it of items){
    if (!it.spot) continue;
    const g = new THREE.Group(), add = (geo, col, x, y, z) => { const m = new THREE.Mesh(geo, spotMat(col)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    g.position.copy(it.p); g.rotation.y = it.rot; group.add(g);
    const palm = (x, z, h, lean, ry) => { const q = makePalm(h, lean).g; q.position.set(x, -.15, z); q.rotation.y = ry; g.add(q); };
    const bush = (x, y, z, r, c) => add(new THREE.IcosahedronGeometry(r, 1), c, x, y, z).scale.y = .8;
    if (it.spot === 'tree'){
      const h = it.p.y - it.gy;
      add(new THREE.CylinderGeometry(.34, .55, h + .3, 7), 0x7a5232, 0, -h/2 - .15, -.2); add(new THREE.BoxGeometry(3, .16, 2.9), 0xa87443, 0, -.1, 0);
      for (const [x, z] of [[-1.4,-1.3],[1.4,-1.3],[-1.4,1.35],[1.4,1.35]]){ add(new THREE.CylinderGeometry(.06, .06, .75, 5), 0x8a5a30, x, .3, z); const b = add(new THREE.CylinderGeometry(.07, .09, 1.7, 5), 0x6b4527, x*.55, -.85, z*.5 - .1); b.rotation.set(z*.45, 0, -x*.45); }
      for (const x of [-1.4, 1.4]) add(new THREE.BoxGeometry(.07, .07, 2.7), 0x8a5a30, x, .6, 0);
      for (const x of [.55, 1.05]) add(new THREE.CylinderGeometry(.045, .045, h + .2, 5), 0x8a5a30, x, -h/2, 1.62); for (let k = 0; k < 8; k++) add(new THREE.BoxGeometry(.5, .06, .06), 0xa87443, .8, -h + .3 + k*(h - .2)/8, 1.62);
      for (const [x, y, z, r] of [[-1.7,1,-1.9,1.25],[.2,1.9,-2.2,1.5],[1.9,1,-1.8,1.2],[-2.3,-.5,-.9,.85],[2.35,-.45,-.8,.85],[0,.3,-2.5,1.3]]) bush(x, y, z, r, y > 1.5 ? 0x5b9a3f : 0x47822f);
    } else if (it.spot === 'palms'){ palm(-2, -.1, 4.5, -.55, 0); palm(2, -.1, 4.9, .55, 0); }
    else if (it.spot === 'palm') palm(1.9, -.4, 4.8, .6, 0);
    else if (it.spot === 'green'){ for (const [x, z, r, c] of [[-1.7,-.6,.55,0x4f8f36],[-1.5,.7,.35,0x68a845],[1.7,-.5,.6,0x4a8833],[1.6,.8,.32,0x6fb04a],[0,-1.6,.6,0x5a9a3c],[-.9,-1.5,.4,0x68a845]]) bush(x, .12, z, r, c); }
    else if (it.spot === 'slope'){      // أرض مسوّاية وتراب الحفر مرفوع عالجوانب
      add(new THREE.CylinderGeometry(1.95, 2.3, 1.5, 10), 0x8a6a45, 0, -.78, 0);
      if (data.day < 4) for (let k = 0; k < 9; k++){ const a = Math.PI*(.02 + k/8*.96) + Math.PI, m = add(new THREE.DodecahedronGeometry(.46 + (k%3)*.07, 0), [0x7b5b39,0x92714a,0x6f5132][k%3], Math.cos(a)*1.72, .14, Math.sin(a)*1.6); m.scale.y = .75; m.rotation.y = k; }
    }
  }
}

/* ================= تقوية الخيام (joinedDay) =================
   كل يوم بيقضيه المسافر عالجزيرة = طبقة حماية زيادة: الطبقات = day - joinedDay (لحالها، كل ما يتغيّر اليوم).
   1: أوتاد وحبال وحجارة تثبيت ← 2: جذوع خشب عالجناب ← 3: سور حجارة ← 4: حبال متصالبة وأعمدة ← 5: سياج خشب */
function mergeGeo(list){            // [geo, color] ← شكل واحد ملوّن
  const P = [], N = [], K = [];
  for (const [g0, col] of list){ const g = g0.index ? g0.toNonIndexed() : g0, c = C(col); g.computeVertexNormals();
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
function rod(a, b, r, r2){          // عمود/حبل بين نقطتين
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2 || r, r, d.length(), 6);
  g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0), d.normalize()), new V3(1,1,1))); return g;
}
const stone = (x, y, z, r, k) => { const g = new THREE.DodecahedronGeometry(r, 0); g.rotateY(k*1.7); g.scale(1.15, .8, 1); g.translate(x, y, z); return g; };
const LAYERS = (() => {
  const S4 = [[-1,-1],[1,-1],[-1,1],[1,1]], rope = '#ffe9bd', wood = '#8a5a30', wood2 = '#a87443', rk = ['#8d8478','#a39a8c','#776e64'];
  const pegs = mergeGeo(S4.map(([x, z]) => [rod([x*1.2, .34, z*.98], [x*1.08, -.35, z*.9], .062, .075), wood]));
  const ropes = mergeGeo(S4.flatMap(([x, z]) => [[rod([x*.03, 1.04, z*.78], [x*1.17, .24, z*.96], .017), rope], [rod([x*.36, .5, z*.8], [x*1.17, .22, z*.96], .013), rope]]).concat([[rod([0, 1.06, -.82], [0, 1.06, .82], .022), rope]]));
  const stones = mergeGeo(S4.flatMap(([x, z], i) => [[stone(x*.8, .08, z*.66, .2, i), rk[i%3]], [stone(x*.84, .06, z*.3, .15, i + 3), rk[(i+1)%3]]]));
  const logs = mergeGeo([-1, 1].flatMap(x => [[rod([x*.82, .16, -.86], [x*.82, .16, .86], .14), wood2], [rod([x*.98, .12, -.8], [x*.98, .12, .8], .11), wood], [rod([x*.86, .38, -.78], [x*.86, .38, .78], .11), wood]]));
  const wall = mergeGeo(Array.from({length:17}, (_, i) => { const a = Math.PI*.5 + .5 + i/16*(Math.PI*2 - 1); return [stone(Math.cos(a)*1.28, .14 + (i%2)*.06, Math.sin(a)*1.22, .25, i), rk[i%3]]; }));
  const cross = mergeGeo([-1, 1].flatMap(z => [[rod([-.98, .08, z*.55], [0, 1.12, z*.1], .03), rope], [rod([0, 1.12, z*.1], [.98, .08, z*.55], .03), rope]]).concat(S4.map(([x, z]) => [rod([x*1.12, -.3, z*1.1], [x*1.12, 1.0, z*1.1], .075), wood])));
  const fence = mergeGeo(Array.from({length:15}, (_, i) => { const a = Math.PI*.5 + .75 + i/14*(Math.PI*2 - 1.5), x = Math.cos(a)*1.46, z = Math.sin(a)*1.4; return [rod([x, -.3, z], [x*1.02, .85 + (i%3)*.09, z*1.02], .1, .05), i%2 ? wood : wood2]; }));
  return [[{g:stones, drop:1.6}, {g:pegs, drop:1.3}, {g:ropes, drop:0, rope:1}], [{g:logs, drop:1.8}], [{g:wall, drop:1.4}], [{g:cross, drop:0, rope:1}], [{g:fence, drop:1.5}]];
})();
// تدعيم الصندوق لخيام الشط: ألواح خشب عالجناب + حبال ثقيلة فوق الخيمة + عارضة وأعمدة
const BOOST = (() => {
  const w1 = '#c08648', w2 = '#9a622e', rp = '#f3d79a', L = [], R = [];
  const board = (x, z, i) => { const a = new V3(x*.86, .04, z), b = new V3(x*.16, 1.04, z), d = b.clone().sub(a), g = new THREE.BoxGeometry(.075, d.length(), .23), n = d.clone().normalize(); g.applyMatrix4(new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5).add(new V3(x*.06, .04, 0)), new THREE.Quaternion().setFromUnitVectors(new V3(0,1,0), n), new V3(1,1,1))); return [g, i%2 ? w1 : w2]; };
  for (const x of [-1, 1]) for (let i = 0; i < 4; i++) L.push(board(x, -.63 + i*.42, i + (x > 0 ? 1 : 0)));
  L.push([rod([0, 1.16, -.98], [0, 1.16, .98], .085), w2]);
  for (const x of [-1, 1]) L.push([rod([x*.8, -.2, .92], [x*.03, 1.3, .9], .07), w1], [rod([x*.8, -.2, -.92], [x*.03, 1.3, -.9], .07), w1]);
  for (const z of [-.42, 0, .42]) R.push([rod([-1.18, .02, z], [0, 1.27, z], .05), rp], [rod([0, 1.27, z], [1.18, .02, z], .05), rp]);
  for (const x of [-1, 1]) R.push([rod([x*.52, .74, -.8], [x*.52, .74, .8], .045), rp]);
  return [{g:mergeGeo(L), drop:1.7}, {g:mergeGeo(R), drop:.5}];
})();
// من اليوم الرابع وطالع: ولا صخرة. الجبل خشب وأوتاد بس، والشط خشب وحبال
const LAYERS4 = (() => {
  const S4 = [[-1,-1],[1,-1],[-1,1],[1,1]], rope = '#ffe9bd', wood = '#8a5a30', wood2 = '#a87443', G = L => mergeGeo(L);
  const peg = G(S4.map(([x, z]) => [rod([x*1.22, .5, z*1.0], [x*1.06, -.4, z*.9], .085, .1), wood])), brace = G(S4.map(([x, z]) => [rod([x*1.14, .12, z*.96], [x*.42, .66, z*.84], .055), wood2]));
  const fence = (R, n, h) => G(Array.from({length:n}, (_, i) => { const a = Math.PI*.5 + .75 + i/(n - 1)*(Math.PI*2 - 1.5), x = Math.cos(a)*R, z = Math.sin(a)*R*.96; return [rod([x, -.3, z], [x*1.02, h + (i%3)*.09, z*1.02], .1, .05), i%2 ? wood : wood2]; }));
  const frame = G([-1, 1].flatMap(z => [[rod([-1.02, -.2, z*.98], [.06, 1.42, z*.96], .07), wood2], [rod([1.02, -.2, z*.98], [-.06, 1.42, z*.96], .07), wood2]]).concat([[rod([0, 1.3, -1.1], [0, 1.3, 1.1], .075), wood]]));
  const pegs = LAYERS[0][1].g, ropes = LAYERS[0][2].g, logs = LAYERS[1][0].g, cross = LAYERS[3][0].g;
  const rope2 = G([-.63, -.21, .21, .63].flatMap(z => [[rod([-1.2, .02, z], [0, 1.24, z], .032), '#ffe2a6'], [rod([0, 1.24, z], [1.2, .02, z], .032), '#ffe2a6']]).concat(S4.map(([x, z]) => [rod([x*1.2, -.2, z*.63], [x*1.26, .34, z*.63], .07), wood])));
  const f1 = fence(1.46, 15, .85), f2 = fence(1.62, 19, 1.02);
  return {mountain:[[{g:peg, drop:1.3}, {g:brace, drop:1.2}], [{g:logs, drop:1.8}], [{g:f1, drop:1.5}], [{g:frame, drop:1.6}], [{g:f2, drop:1.5}]],
          beach:[[{g:pegs, drop:1.3}, {g:ropes, drop:0, rope:1}], [{g:logs, drop:1.8}, {g:rope2, drop:0, rope:1}], [{g:cross, drop:0, rope:1}], [{g:f1, drop:1.5}], [{g:f2, drop:1.5}]]};
})();
// اليوم الخامس: طوب وحديد خفيف للجبل. صف طوب واطي فيه فراغات ودعامات رفاع، مش سور ولا قلعة
const BRICK = (() => {
  const cs = ['#c8573a', '#d96c49', '#b54a30', '#e07e58'], bk = (x, y, z, ry, i) => [new THREE.BoxGeometry(.3, .13, .16).rotateY(ry).translate(x, y, z), cs[i%4]], L = [];
  for (const s of [-1, 1]){ for (let i = 0; i < 3; i++) L.push(bk(s*(.5 + i*.33), .07, 1.5, 0, i + (s > 0 ? 1 : 0))); for (let i = 0; i < 2; i++) L.push(bk(s*(.84 + i*.33), .21, 1.5, 0, i + 2)); for (let i = 0; i < 4; i++) L.push(bk(s*1.24, .07, 1.3 - i*.34, Math.PI/2, i)); }
  const ir = '#a9b6c4', dk = '#5d6a78', I = []; for (const s of [-1, 1]) I.push([rod([s*1.12, -.2, 1.3], [s*.1, 1.42, 1.02], .032), ir], [rod([s*1.12, -.2, -1.1], [s*.1, 1.42, -.95], .032), dk]); I.push([rod([-.62, .62, 1.17], [.62, .62, 1.17], .024), dk], [new THREE.OctahedronGeometry(.075).translate(0, 1.42, 1.02), '#dfe7ee']);
  return [{g:mergeGeo(L), drop:1.6, at:D6 ? -9 : 37 + 8.15}, {g:mergeGeo(I), drop:1.9, at:D6 ? -9 : 37 + 8.7}];
})();
const boostMat = new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true, roughness:.85, emissive:0xffa030, emissiveIntensity:.2});
const guardMat = new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true, roughness:.9, emissive:0x5a3210, emissiveIntensity:.22});
const ropeMat = new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true, roughness:1, emissive:0xb08a50, emissiveIntensity:.5});
function buildGuards(items, group){
  const out = [];
  const sets = data.day >= 4 ? [[LAYERS4.mountain, items.filter(it => !it.beach)], [LAYERS4.beach, items.filter(it => it.beach)]] : [[LAYERS, items]];
  if (data.day >= 4 && data.mountainWoodBoost){ const own = items.filter(it => !it.beach && it.lv > 0); if (own.length){ const m = new THREE.InstancedMesh(BOOST[0].g, guardMat, own.length); m.castShadow = true; m.frustumCulled = false; group.add(m); out.push({m, own, L:-9, k:0, drop:1.9, at:duelDay() ? 18.35 : -9}); } }
  if (data.day >= 5 && data.mountainBrickIronLight){ const own = items.filter(it => !it.beach); if (own.length) for (const q of BRICK){ const m = new THREE.InstancedMesh(q.g, guardMat, own.length); m.castShadow = true; m.frustumCulled = false; group.add(m); out.push({m, own, L:-9, k:0, drop:q.drop, at:q.at}); } }      // ألواح خشب لخيام الجبل
  for (const [LY, all] of sets) LY.forEach((parts, L) => { const own = all.filter(it => it.lv > L); if (!own.length) return;
    parts.forEach((pt, k) => { const m = new THREE.InstancedMesh(pt.g, pt.rope ? ropeMat : guardMat, own.length); m.castShadow = true; m.frustumCulled = false; group.add(m); out.push({m, own, L, k, drop:pt.drop}); }); });
  return out;
}
// الطبقة الجديدة بتتركّب قدام المشاهد قطعة قطعة (حجارة ← أوتاد ← حبال)، والطبقات القديمة موجودة من الأول
const guardAt = () => chestDay() ? rt(11.5) : caveDay() ? rt(1.7) : supplyDay() ? rt(3.1) : duelDay() ? 17.65 : rt(.6), guardGap = () => bigDay() ? .4 : chestDay() ? Math.max(.55, (rt(12.6) - rt(11.5))/3) : .55;
function updateGuards(t){
  const t0 = guardAt(), gap = guardGap(), o = guardObj;
  for (const g of T.guards){
    g.own.forEach((it, i) => {
      const base = popScale(it, t)*it.sc, duel = duelDay(), isNew = g.at || (g.L === it.lv - 1 && !(duel && it.beach)), lag = it === T.star ? 0 : duel ? .1 + (i % 12)*.06 : .25 + i*.05;
      const u = isNew ? clamp((t - (g.at || t0 + g.k*gap) - lag) / .5) : 1, e = u*u*(3 - 2*u);
      o.position.copy(it.p); o.position.y += -.05 + (1 - e)*g.drop; o.rotation.set(0, it.rot, 0);
      o.scale.setScalar(u <= 0 ? 1e-4 : Math.max(1e-4, base*(g.drop ? Math.min(1, u*4) : .6 + .4*easeBack(u)))); o.updateMatrix(); g.m.setMatrixAt(i, o.matrix);
    });
    g.m.instanceMatrix.needsUpdate = true;
  }
}
const guardObj = new THREE.Object3D();

/* ================= الصندوق الغامض ================= */
const CHEST_A = HERO_A - .17, chestP = bp(CHEST_A, .918), chestO = new V3(Math.cos(CHEST_A), 0, Math.sin(CHEST_A)), chestT = new V3(-Math.sin(CHEST_A), 0, Math.cos(CHEST_A));
chestP.y = Math.max(chestP.y, 0) + .02;
const chest = new THREE.Group(); chest.visible = false; scene.add(chest);
{
  const wood = new THREE.MeshStandardMaterial({color:0x6f4423, flatShading:true, roughness:.95, emissive:0x3a1c08, emissiveIntensity:.5}), dark = new THREE.MeshStandardMaterial({color:0x4f2f17, flatShading:true, roughness:1, emissive:0x2a1406, emissiveIntensity:.5});
  const iron = new THREE.MeshStandardMaterial({color:0x8d7440, flatShading:true, roughness:.45, metalness:.45, emissive:0x3d2a08, emissiveIntensity:.6}), gold = new THREE.MeshStandardMaterial({color:0xffc94d, flatShading:true, roughness:.3, metalness:.4, emissive:0xc07a10, emissiveIntensity:.7});
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; chest.add(o); return o; };
  for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(1.7, .185, 1.02), i % 2 ? wood : dark, 0, .1 + i*.19, 0);      // ألواح الجسم
  const lid = new THREE.CylinderGeometry(.51, .51, 1.7, 10, 1, false, 0, Math.PI); lid.rotateZ(Math.PI/2); lid.scale(1, .8, 1);
  const lidG = new THREE.Group(); lidG.position.set(0, .84, -.5); chest.add(lidG);
  const onLid = (g, m, x, y, z) => { const o = add(g, m, x, y, z + .5); lidG.add(o); return o; };
  const wood2 = wood.clone(); wood2.side = THREE.DoubleSide; onLid(lid, wood2, 0, 0, 0);
  onLid(new THREE.BoxGeometry(1.6, .03, .94), dark, 0, .012, 0);
  for (const x of [-.6, 0, .6]){ const b = new THREE.CylinderGeometry(.535, .535, .12, 10, 1, false, 0, Math.PI); b.rotateZ(Math.PI/2); b.scale(1, .8, 1); onLid(b, iron, x, 0, 0); add(new THREE.BoxGeometry(.12, .8, 1.07), iron, x, .4, 0); }
  const seam = add(new THREE.BoxGeometry(1.72, .045, 1.05), new THREE.MeshBasicMaterial({color:0xffe08a}), 0, .815, 0); seam.castShadow = false;
  onLid(new THREE.BoxGeometry(.3, .34, .1), gold, 0, -.1, .55); onLid(new THREE.TorusGeometry(.1, .03, 6, 12, Math.PI), gold, 0, .08, .57);
  onLid(new THREE.BoxGeometry(.05, .12, .02), new THREE.MeshBasicMaterial({color:0x2a1405}), 0, -.12, .61);
  // كنز جوّا الصندوق (بيبيّن بس لما ينفتح)
  // مواد بناء وحبال (اليوم الثالث) بدل الذهب
  const kitM = {a:new THREE.MeshStandardMaterial({color:0xc98d4e, flatShading:true, roughness:.9, emissive:0x7a4415, emissiveIntensity:.45}), b:new THREE.MeshStandardMaterial({color:0xa86d34, flatShading:true, roughness:.9, emissive:0x5e320f, emissiveIntensity:.45}), r:new THREE.MeshStandardMaterial({color:0xf0d195, flatShading:true, roughness:1, emissive:0x9a7433, emissiveIntensity:.5}), i:iron};
  const part = (p, g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; p.add(o); return o; };
  const coil = (p, x, y, z, rx, ry, k = 1) => { for (let i = 0; i < 4; i++) part(p, new THREE.TorusGeometry((.25 - (i%2)*.03)*k, .05*k, 6, 16), kitM.r, x, y + i*.07*k, z, Math.PI/2 + rx, ry); };
  const goods = new THREE.Group(); chest.add(goods);
  [[-.5,.95,-.1,.1,.2,.5],[-.2,1.02,-.25,0,-.15,.62],[.1,.92,.05,.05,.1,.42],[.45,1,-.2,0,.2,.7]].forEach(([x,y,z,a,b,c], i) => part(goods, new THREE.BoxGeometry(1.15, .08, .2), i%2 ? kitM.a : kitM.b, x*.7, y, z, a, b, c));
  coil(goods, -.45, .86, .2, .15, .1); coil(goods, .42, .84, .22, -.1, -.15, .9);
  // الحزمة اللي بتطلع من الصندوق قدام الكاميرا
  const kit = new THREE.Group(); chest.add(kit);
  for (let i = 0; i < 6; i++) part(kit, new THREE.BoxGeometry(2, .12, .27), i%2 ? kitM.a : kitM.b, (i%2 ? .06 : -.06), -.16 + Math.floor(i/3)*.14, -.3 + (i%3)*.3, 0, (i%2 ? .03 : -.04), 0);
  for (const x of [-.55, .55]) { const q = part(kit, new THREE.TorusGeometry(.4, .055, 6, 18), kitM.r, x, -.08, 0, 0, Math.PI/2); q.scale.set(1.15, .62, 1); }
  coil(kit, -.42, .14, .02, 0, 0, 1.05); coil(kit, .38, .14, .05, 0, 0, 1.05);
  part(kit, new THREE.CylinderGeometry(.035, .04, .85, 6), kitM.b, 0, .5, .3, .25, 0, 1.1); part(kit, new THREE.BoxGeometry(.16, .36, .16), iron, -.36, .31, .2, .25, 0, 1.1);
  const loot = new THREE.Group(); chest.add(loot); for (let i = 0; i < 46; i++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .03, 8), gold); const r = rng(i + 5), x = (r() - .5)*1.4, z = (r() - .5)*.8; c.position.set(x, .86 + .12*(1 - Math.abs(x)/.8)*(1 - Math.abs(z)/.5), z); c.rotation.set(r()*1.2 - .6, r()*3, r()*1.2 - .6); loot.add(c); }
  const spr = (col, sx, sy, y, op) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW, color:col, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, opacity:op})); g.scale.set(sx, sy, 1); g.position.y = y; chest.add(g); return g; };
  const halo = spr(0xffc040, 4.4, 3.4, .8, .55), beam = spr(0xffcf60, 1.5, 12, 4.6, .35);
  const light = new THREE.PointLight(0xffc050, 0, 11, 2); light.position.set(0, 1.7, 1.5); chest.add(light);
  // لمعات ذهبية طالعة من الصندوق
  const n = 26, sp = new Float32Array(n*3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const dust = new THREE.Points(g, new THREE.PointsMaterial({map:GLOW, color:0xffdc80, size:.24, transparent:true, opacity:.95, blending:THREE.AdditiveBlending, depthWrite:false})); dust.frustumCulled = false; chest.add(dust);
  chest.scale.setScalar(1.12); chest.userData = {halo, beam, light, dust, sp, n, lidG, loot, goods, kit};
}
function updateChest(t, wall){
  const cave3 = caveDay(), sup = supplyDay(), on = cave3 || sup || (chestDay() && t > rt(5.4)) || (daily() && !!data.chestOpened); chest.visible = on; const u = chest.userData; if (!on){ u.light.intensity = 0; return; }
  const k = chestDay() ? sm(rt(6.3), rt(8.7), t) : 1, open = sup ? easeBack(sm(rt(10.7), rt(11.6), t)) : cave3 ? easeBack(sm(rt(6.9), rt(8.1), t)) : data.chestOpened ? 1 : 0, fl = 1 - k, sw = Math.sin(Math.min(1, k)*Math.PI*2.5)*fl;          // جاي مع الموج وبيوقف عالشط
  chest.position.copy(chestP).addScaledVector(chestO, fl*7.5 + sw*.5).addScaledVector(chestT, -fl*2.2);
  chest.position.y = chestP.y - fl*.25 + Math.sin(wall*2.1)*.13*fl;
  chest.rotation.set(-.1*k + Math.sin(wall*1.9)*.16*fl, Math.atan2(chestO.x, chestO.z) + .38 + fl*1.1, .07*k + Math.sin(wall*1.5)*.18*fl);
  const gl = .82 + .18*Math.sin(wall*3.1), far = sm(14, 60, camera.position.distanceTo(chest.position)), cta = chestDay() ? sm(rt(14), rt(15), t) : 0, burst = sup ? .7*sm(rt(10.8), rt(11.5), t)*(1 - .55*sm(rt(15), rt(16), t)) : cave3 ? sm(rt(7), rt(7.9), t)*(1 - .6*sm(rt(9.2), rt(10.5), t)) : 0;
  u.lidG.rotation.x = -1.95*open; const mats = sup || !!data.beachSupplyBoost; u.loot.visible = open > .02 && !mats; u.goods.visible = open > .02 && mats;
  { const a = sup ? sm(rt(12.5), rt(13.2), t) : 0, b = sm(rt(14.05), rt(14.4), t), K = u.kit; K.visible = a > .01 && b < .99; if (K.visible){ K.position.set(0, .7 + .95*easeBack(a) + .05*Math.sin(wall*2), .35*a); K.rotation.set(.32, -.38 + .35*Math.sin(wall*.9) + (1 - a)*1.4, .06*Math.sin(wall*1.3)); K.scale.setScalar(Math.max(.01, (.25 + .5*a)*(1 - b))); } }
  u.halo.material.opacity = .5*gl + .3*far; u.halo.scale.set(4.4 + far*5, 3.4 + far*4, 1); if (duelDay()){ u.halo.material.opacity *= .45; u.halo.scale.multiplyScalar(.75); } u.light.intensity = duelDay() ? .55*gl : chestDay() ? 2.1*gl*(1 - .75*sm(rt(9.9), rt(10.4), t)*(1 - sm(rt(14), rt(15), t))) : 1.5*gl + 1.3*burst;
  u.beam.material.opacity = (.12 + .5*Math.max(far, cta*.6, burst*.55))*gl; u.beam.scale.x = 1.5 + far*2.2;
  for (let i = 0; i < u.n; i++){ const ph = (wall*(.22 + (i%5)*.035) + i*.377) % 1, a = i*2.4 + wall*.3; u.sp[i*3] = Math.cos(a)*(.3 + (i%4)*.22); u.sp[i*3+1] = .7 + ph*2.3; u.sp[i*3+2] = Math.sin(a)*(.25 + (i%3)*.2); }
  u.dust.geometry.attributes.position.needsUpdate = true;
}

/* ================= خطوط الضو من الصندوق لخيام الشط ================= */
const glowS0 = () => { const g = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW, color:0xffe2a0, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); g.visible = false; scene.add(g); return g; };
const BM = 22, plankG = (() => { const g = mergeGeo([[new THREE.BoxGeometry(.95, .09, .2), '#c98d4e'], [new THREE.BoxGeometry(.95, .09, .2).translate(0, .1, .07), '#a86d34'], [new THREE.BoxGeometry(.1, .26, .34).translate(0, .04, .03), '#f0d195']]); return g; })();
function buildBoost(items, group){
  const own = items.filter(it => it.beach && (data.day < 4 || it.lv > 0)); if (!data.beachSupplyBoost || !own.length) return null;
  const from = chestP.clone(); from.y += 1.3;
  const ord = own.slice().sort((a, b) => a.p.distanceTo(chestP) - b.p.distanceTo(chestP)); ord.forEach((it, i) => { it.bo = i; });
  const parts = BOOST.map(b => { const m = new THREE.InstancedMesh(b.g, boostMat, own.length); m.castShadow = true; m.frustumCulled = false; group.add(m); return {m, drop:b.drop}; });
  const pk = new THREE.InstancedMesh(plankG, boostMat, own.length); pk.frustumCulled = false; group.add(pk);
  const pts = (n, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n*3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n*3), 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({map:GLOW, size, vertexColors:true, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); p.frustumCulled = false; group.add(p); return p; };
  const beams = pts(own.length*BM, .95), flash = pts(own.length, 6.5);
  const arc = (it, u, out) => { const d = it.p.distanceTo(chestP); out.lerpVectors(from, _bt.copy(it.p).setY(it.p.y + .9), u); out.y += Math.sin(u*Math.PI)*(1.5 + d*.13); return out; };
  return {own, parts, pk, beams, flash, arc};
}
const walker = glowS0(); 
const _bt = new V3(), _bp = new V3(), BFLY = .6;
const boostStep = n => Math.min(.2, 1.1/Math.max(1, n));
const landAt = it => supplyDay() ? rt(14.2) + it.bo*boostStep(T.boost.own.length) + BFLY : -9;
function updateBoost(t, wall){
  const B = T.boost; walker.visible = false; if (!B) return; const o = guardObj, sup = supplyDay();
  { const w = sup ? sm(rt(11.5), rt(12.5), t) : 0, w2 = sm(rt(12.6), rt(13), t), it = B.own.find(q => q.bo === Math.min(1, B.own.length - 1)); walker.visible = w > 0 && w2 < 1 && !!it;      // واحد من أهل الشط ماشي بفانوسه
    if (walker.visible){ _bt.copy(chestP).addScaledVector(chestO, 1.5).addScaledVector(chestT, .9); walker.position.lerpVectors(it.p, _bt, w); walker.position.y = H(walker.position.x, walker.position.z) + .75 + Math.abs(Math.sin(t*9))*.1*(1 - w2); walker.scale.setScalar(1.5*Math.min(1, w*6)*(1 - w2)); } }
  const bp = B.beams.geometry.attributes, fp = B.flash.geometry.attributes, fade = sup ? 1 - sm(rt(15.7), rt(16.4), t) : 0;
  boostMat.emissiveIntensity = .1 + (sup ? .22*sm(rt(14.5), rt(15), t)*(1 - .8*sm(rt(15.6), rt(16.6), t)) : 0);
  B.own.forEach((it, i) => {
    const L = landAt(it), e0 = t - L, base = popScale(it, t)*it.sc;
    B.parts.forEach((q, k) => { const u = sup ? clamp((e0 - k*.16)/.42) : 1, e = u*u*(3 - 2*u);
      o.position.copy(it.p); o.position.y += -.05 + (1 - e)*q.drop; o.rotation.set(0, it.rot, 0); o.scale.setScalar(u <= 0 ? 1e-4 : Math.max(1e-4, base*1.04*Math.min(1, u*3)*(1 + .12*Math.sin(u*Math.PI)))); o.updateMatrix(); q.m.setMatrixAt(i, o.matrix); });
    const h = sup ? (e0 + BFLY)/BFLY : 9, fly = h > 0 && h < 1;
    if (fly){ B.arc(it, h, _bp); o.position.copy(_bp); o.rotation.set(wall*3, it.rot + wall*5, .4); o.scale.setScalar(1.15); } else o.scale.setScalar(1e-4);
    o.updateMatrix(); B.pk.setMatrixAt(i, o.matrix);
    for (let j = 0; j < BM; j++){ const u = j/(BM - 1), n = i*BM + j, v = h > u ? fade*(.28 + .72*Math.exp(-Math.max(0, h - u)*1.6))*(.8 + .2*Math.sin(wall*9 - j*.8)) : 0;
      B.arc(it, u, _bp); bp.position.setXYZ(n, _bp.x, _bp.y, _bp.z); bp.color.setXYZ(n, v, v*.74, v*.3); }
    const f = sup && e0 > 0 ? Math.min(1, e0/.08)*Math.exp(-e0*2.6)*.8 + .06*fade : 0; fp.position.setXYZ(i, it.p.x, it.p.y + .7, it.p.z); fp.color.setXYZ(i, f, f*.72, f*.26);
  });
  for (const q of B.parts) q.m.instanceMatrix.needsUpdate = true; B.pk.instanceMatrix.needsUpdate = true;
  bp.position.needsUpdate = bp.color.needsUpdate = fp.position.needsUpdate = fp.color.needsUpdate = true; B.beams.visible = sup && fade > 0; B.flash.visible = sup;
}

/* ================= الخريطة المضيئة + المغارة المخفية (اليوم الثالث) ================= */
function canTex(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.minFilter = THREE.LinearFilter; return t; }
const GLOWW = canTex(128, 128, (x) => { const g = x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.2,'rgba(255,255,255,.6)'); g.addColorStop(.5,'rgba(255,255,255,.16)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,128,128); });
const glowS = (col, sx, sy, op) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWW, color:col, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, opacity:op})); g.scale.set(sx, sy, 1); return g; };
const CAVE_C = 0x63dcff, caveD = new V3(chestP.x - PC.x, 0, chestP.z - PC.z).normalize(), caveX = new V3(caveD.z, 0, -caveD.x);
if (GD){ const a = HERO_A - .44; chestP.copy(bp(a, .9)); chestP.y = Math.max(chestP.y, 0) + .02; chestO.set(Math.cos(a), 0, Math.sin(a)); chestT.set(-Math.sin(a), 0, Math.cos(a)); }      // صفوف الشط صارت أعرض، فالصندوق انزاح لطرفها
const caveP = new V3(PC.x + caveD.x*13, 0, PC.z + caveD.z*13); caveP.y = H(caveP.x, caveP.z) - .25;
const mapTex = canTex(1024, 720, (x, w, h) => {
  const r = rng(7), edge = []; for (let i = 0; i < 64; i++){ const u = i/64*4, k = Math.floor(u), f = u - k, j = () => (r() - .5)*16; edge.push(k === 0 ? [30 + f*(w-60), 30 + j()] : k === 1 ? [w - 30 + j(), 30 + f*(h-60)] : k === 2 ? [w - 30 - f*(w-60), h - 30 + j()] : [30 + j(), h - 30 - f*(h-60)]); }
  x.beginPath(); edge.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.save(); x.clip();
  const g = x.createRadialGradient(w/2, h/2, 60, w/2, h/2, w*.62); g.addColorStop(0, '#ffe9b4'); g.addColorStop(.65, '#efc67c'); g.addColorStop(1, '#a8692c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++){ x.fillStyle = `rgba(120,70,20,${.03 + r()*.05})`; x.beginPath(); x.arc(r()*w, r()*h, 8 + r()*40, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(120,70,20,.28)'; x.lineWidth = 3; for (const q of [w/3, w*2/3]){ x.beginPath(); x.moveTo(q, 0); x.lineTo(q + 6, h); x.stroke(); }
  // الجزيرة
  x.strokeStyle = '#5b3212'; x.lineWidth = 9; x.lineJoin = x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 80; i++){ const a = i/80*Math.PI*2, R = islandR(a)/islandR(0); x.lineTo(w*.5 + Math.cos(a)*300*R, h*.5 + Math.sin(a)*235*R); } x.closePath(); x.fillStyle = 'rgba(190,130,60,.32)'; x.fill(); x.stroke();
  x.lineWidth = 4; for (let i = 0; i < 9; i++){ const X = i < 5 ? 80 + i*14 : w - 150 + (i - 5)*14, Y = i < 5 ? 130 + i*95 : 150 + (i-5)*120; x.beginPath(); x.arc(X, Y, 14, Math.PI, 0); x.arc(X + 28, Y, 14, Math.PI, 0); x.stroke(); }
  // الجبل والمغارة
  x.lineWidth = 9; x.beginPath(); x.moveTo(350, 330); x.lineTo(430, 190); x.lineTo(480, 250); x.lineTo(540, 160); x.lineTo(660, 330); x.stroke();
  x.fillStyle = '#3a1c08'; x.beginPath(); x.moveTo(478, 372); x.lineTo(478, 325); x.arc(512, 325, 34, Math.PI, 0); x.lineTo(546, 372); x.closePath(); x.fill();
  // الدرب
  x.setLineDash([22, 18]); x.strokeStyle = '#b3261a'; x.lineWidth = 10; x.beginPath(); x.moveTo(600, 560); x.bezierCurveTo(690, 500, 420, 470, 512, 392); x.stroke(); x.setLineDash([]);
  x.lineWidth = 13; x.beginPath(); x.moveTo(578, 540); x.lineTo(622, 584); x.moveTo(622, 540); x.lineTo(578, 584); x.stroke();
  // بوصلة
  x.save(); x.translate(830, 560); x.strokeStyle = x.fillStyle = '#5b3212'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 50, 0, 7); x.stroke(); for (let i = 0; i < 4; i++){ x.rotate(Math.PI/2); x.beginPath(); x.moveTo(0, -72); x.lineTo(13, -10); x.lineTo(-13, -10); x.closePath(); i % 2 ? x.stroke() : x.fill(); } x.restore();
  x.restore(); x.strokeStyle = 'rgba(90,45,12,.8)'; x.lineWidth = 7; x.beginPath(); edge.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.stroke();
});
const mapG = new THREE.Group(); mapG.visible = false; scene.add(mapG);
{ const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.04, 16, 1), new THREE.MeshBasicMaterial({map:mapTex, transparent:true, side:THREE.DoubleSide, fog:false})); m.renderOrder = 3;
  const g = glowS(0xffc860, 6.4, 5, .75); g.position.z = -.15; g.renderOrder = 2; mapG.add(g, m); mapG.userData = {m, g, b:m.geometry.attributes.position.array.slice()}; }
// الدرب المضوي من الصندوق للمغارة
const TRN = 34, trail = new THREE.Group(), trailP = u => { const a = chestP.clone().addScaledVector(caveD, -1.5), b = caveP.clone().addScaledVector(caveD, 2.4), p = a.lerp(b, u).addScaledVector(caveX, Math.sin(u*Math.PI*2)*1.5*Math.sin(u*Math.PI)); p.y = H(p.x, p.z) + .1; return p; };
trail.visible = false; scene.add(trail);
const dashes = Array.from({length:TRN}, (_, i) => { const u = (i + .5)/TRN, p = trailP(u), q = trailP(Math.min(1, u + .01)), c = new THREE.Color(0xffc94d).lerp(new THREE.Color(CAVE_C), sm(.45, 1, u));
  const m = new THREE.Mesh(new THREE.BoxGeometry(.2, .05, .42), new THREE.MeshBasicMaterial({color:c, fog:false})), g = glowS(c, 1.5, 1.5, .5); m.position.copy(p); m.lookAt(q); g.position.copy(p).y += .12; trail.add(m, g); return {m, g, u}; });
const spark = glowS(0xfff0c0, 2.6, 2.6, 1); trail.add(spark);
// المغارة: قوس صخر + باب حجري مسكّر عليه رموز
const cave = new THREE.Group(); cave.visible = false; cave.position.copy(caveP); cave.rotation.y = Math.atan2(caveD.x, caveD.z); cave.scale.setScalar(1.45); scene.add(cave);
{
  const r = rng(21), mats = [0x7d6656, 0x6b5648, 0x8f7663].map(c => new THREE.MeshStandardMaterial({color:c, flatShading:true, roughness:1})), moss = new THREE.MeshStandardMaterial({color:0x4d7a35, flatShading:true, roughness:1});
  const rock = (x, y, z, sc, m) => { const o = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), m || mats[(r()*3)|0]); o.position.set(x, y, z); o.scale.set(sc*(.9 + r()*.3), sc*(.85 + r()*.25), sc*(.8 + r()*.3)); o.rotation.set(r()*3, r()*3, r()*3); o.castShadow = o.receiveShadow = true; cave.add(o); return o; };
  for (let i = 0; i <= 10; i++){ const a = i/10*Math.PI; rock(Math.cos(a)*1.98, 1.45 + Math.sin(a)*1.75, .05 + (i%2)*.12, .52); }
  for (const x of [-1, 1]) for (const [y, z, q] of [[.2, .35, .72], [.95, .1, .6]]) rock(x*(2.02 + r()*.15), y, z, q);
  for (const [x, y, z, q] of [[-1.9,1.2,-1.3,1.5],[1.9,1.1,-1.4,1.5],[0,2.4,-1.7,1.8],[-1.2,2.7,-1.1,1.15],[1.3,2.6,-1.2,1.2],[0,3.3,-1.2,1],[-2.9,.2,-.7,1],[2.9,.1,-.8,1.05]]) rock(x, y, z, q);
  for (const [x, y, z, q] of [[-.9,3.5,-.35,.5],[.5,3.75,-.5,.62],[1.7,3,-.3,.42],[-2,2.6,-.3,.4],[2.75,1,-.2,.4]]) rock(x, y, z, q, moss);
  const arch = new THREE.Shape(); arch.moveTo(-1.6, -.4); arch.lineTo(-1.6, 1.45); arch.absarc(0, 1.45, 1.6, Math.PI, 0, true); arch.lineTo(1.6, -.4); arch.closePath();
  const dark = new THREE.Mesh(new THREE.ShapeGeometry(arch, 18), new THREE.MeshBasicMaterial({color:0x06121c})); dark.position.z = .02; cave.add(dark);
  const gap = new THREE.Mesh(new THREE.RingGeometry(1.28, 1.5, 40), new THREE.MeshBasicMaterial({color:CAVE_C, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); gap.position.set(0, 1.35, .1); cave.add(gap);
  const door = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.38, .34, 14), mats[2]); door.rotation.x = Math.PI/2; door.position.set(0, 1.35, .22); door.castShadow = true; cave.add(door);
  const rune = canTex(512, 512, (x) => { x.translate(256, 256); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = x.lineJoin = 'round'; x.shadowColor = '#fff'; x.shadowBlur = 14; x.lineWidth = 9;
    x.beginPath(); x.arc(0, 0, 222, 0, 7); x.stroke(); x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 112, 0, 7); x.stroke();
    x.lineWidth = 10; x.beginPath(); for (let i = 0; i <= 90; i++){ const a = i/90*Math.PI*5, R = 8 + i*.92; x.lineTo(Math.cos(a)*R, Math.sin(a)*R); } x.stroke();
    const sym = [c => { c.moveTo(-32, 26); c.lineTo(0, -30); c.lineTo(32, 26); c.closePath(); c.moveTo(0, -30); c.lineTo(0, 26); }, c => { for (const y of [-16, 14]){ c.moveTo(-36, y); c.quadraticCurveTo(-18, y - 24, 0, y); c.quadraticCurveTo(18, y + 24, 36, y); } }, c => { c.moveTo(-38, 26); c.lineTo(-12, -24); c.lineTo(4, 4); c.lineTo(16, -12); c.lineTo(38, 26); c.closePath(); }, c => { c.moveTo(10, -34); c.lineTo(-18, 6); c.lineTo(10, 2); c.lineTo(-10, 36); }];
    sym.forEach((f, i) => { const a = -Math.PI/2 + i*Math.PI/2; x.save(); x.translate(Math.cos(a)*167, Math.sin(a)*167); x.beginPath(); f(x); x.stroke(); x.restore(); });
    for (let i = 0; i < 4; i++){ const a = Math.PI/4 + i*Math.PI/2; x.beginPath(); x.arc(Math.cos(a)*167, Math.sin(a)*167, 9, 0, 7); x.fill(); } });
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.22, 40), new THREE.MeshBasicMaterial({map:rune, color:CAVE_C, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); face.position.set(0, 1.35, .41); cave.add(face);
  const halo = glowS(CAVE_C, 8, 7, .4); halo.position.set(0, 1.5, .7); cave.add(halo);
  const beam = glowS(CAVE_C, 2.4, 15, .3); beam.position.set(0, 5, -.4); cave.add(beam);
  const light = new THREE.PointLight(CAVE_C, 0, 15, 2); light.position.set(0, 1.8, 3); cave.add(light);
  cave.userData = {gap, face, halo, beam, light};
}
// برق بعيد بالأفق
const boltTex = canTex(256, 512, (x) => { const r = rng(4); x.strokeStyle = '#fff'; x.lineCap = 'round'; x.shadowColor = '#9fc4ff'; x.shadowBlur = 22; const run = (X, Y, w, n) => { x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); for (let i = 0; i < n; i++){ X += (r() - .5)*62; Y += 30 + r()*18; x.lineTo(X, Y); if (w > 4 && i % 3 === 2){ x.stroke(); run(X, Y, 3, 4); x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); } } x.stroke(); }; run(128, 10, 8, 11); });
const bolts = [-1, 1].map(k => { const b = new THREE.Sprite(new THREE.SpriteMaterial({map:boltTex, color:0xdce9ff, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); b.scale.set(k*80, 165, 1); b.position.copy(caveD).multiplyScalar(-430).addScaledVector(caveX, k > 0 ? 62 : -70).setY(165); b.visible = false; scene.add(b); return b; });
const farFlash = [[14.42, 0], [15.15, 1]];     // مع «ضايل … أيام بس»
const flashK = (t, at) => { const e = t - at; return e < 0 || e > .7 ? 0 : Math.max(0, 1 - e/.14) + .7*Math.max(0, 1 - Math.abs(e - .26)/.1) + .35*Math.max(0, 1 - Math.abs(e - .5)/.12); };
const flashes = () => caveDay() ? farFlash : supplyDay() ? [[17.75, 0], [16.75, 1]] : D6 ? [[.5, 0], [3.3, 1], [5.5, 1], [6.68, 0], [9.6, 1], [13.2, 0], [16.6, 1], [43.42, 0], [43.62, 1], [43.95, 0], [44.5, 1], [45.3, 0], [45.5, 1], [46.0, 1], [46.4, 0], [46.7, 1]].map(q => [q[0] + 37, q[1]]) : GD ? [[.35, 0], [1.1, 1], [5.6, 0], [6.5, 1], [17.1, 1], [17.6, 0], [18.62, 1], [19.3, 0], [33.2, 1], [34.6, 0], [36.4, 1], [37.35, 0], [39.0, 1], [43, 0]].map(q => [q[0] + 37, q[1]]) : duelDay() ? [[.5, 0], [4.75, 1], [5.35, 0], [12.9, 1], [16.5, 0], [20.35, 1], [27.95, 1], [31.72, 0], [31.86, 1]] : null;
function farLightning(t){ let f = 0; const F = flashes(), low = supplyDay(), dl = duelDay(); bolts.forEach((b, i) => { b.position.y = dl ? 100 : low ? 118 : 165; const k = !F ? 0 : dl ? Math.max(...F.map(q => q[1] === i ? flashK(t, q[0]) : 0)) : flashK(t, rt(F[i][0])); if (D6){ const s = t > 80 ? 1.75 : 1; b.scale.set((i ? 80 : -80)*s, 165*s, 1); b.position.y = t > 80 ? 128 : 100; } b.visible = k > .01; b.material.opacity = Math.min(1, D6 && t > 80 ? k*1.8 : k); f = Math.max(f, k); }); return f*.42; }
function updateCave(t, wall){
  const c3 = caveDay(), later = daily() && !c3 && !!data.caveDiscovered;
  const rise = later ? 1 : c3 ? sm(rt(9.9), rt(11.1), t) : 0; cave.visible = rise > 0;
  cave.position.copy(caveP).addScaledVector(caveD, -2.6*(1 - rise)); cave.position.y -= 6.4*(1 - rise) - (rise < 1 ? Math.sin(wall*47)*.06 : 0); if (rise < 1) cave.position.addScaledVector(caveX, Math.sin(wall*53)*.05); trail.visible = later || (c3 && t > rt(9.3));
  const head = later ? 1 : sm(rt(9.4), rt(11.3), t)*1.02, lit = later ? 1 : sm(rt(11), rt(11.9), t), u = cave.userData, pu = .84 + .16*Math.sin(wall*2.3), far = sm(16, 70, camera.position.distanceTo(cave.position));
  u.gap.material.opacity = lit*(.6 + .25*pu); u.face.material.opacity = lit*(.62 + .25*Math.sin(wall*1.7)); u.halo.material.opacity = lit*(.1*pu + .42*far); u.beam.material.opacity = lit*(.08 + .36*far)*pu; u.light.intensity = cave.visible ? .95*lit*pu : 0;
  for (const d of dashes){ const on = clamp((head - d.u)*14), fl = .7 + .3*Math.sin(wall*5 - d.u*22); d.m.visible = d.g.visible = on > 0; d.m.scale.setScalar(Math.max(.01, on)*(1 + far*.9)); d.g.material.opacity = on*(.42 + .3*far)*fl; d.g.scale.setScalar(1.5 + far*1.6); }
  spark.visible = c3 && head > 0 && head < 1.01; if (spark.visible){ spark.position.copy(trailP(Math.min(1, head))).y += .5; spark.scale.setScalar(2.4 + .5*Math.sin(wall*17)); }
  // الخريطة: بتطلع مطوية من الصندوق، بتنفتح قدام الكاميرا، وبعدين بتصير نور وبتنزل عالدرب
  const m = mapG.userData, up1 = sm(rt(7.7), rt(8.6), t), un = sm(rt(8.1), rt(8.9), t), out = sm(rt(9.75), rt(10.25), t);
  mapG.visible = c3 && up1 > 0 && out < 1; if (!mapG.visible) return;
  mapG.position.copy(chestP).addScaledVector(chestO, .7*up1).addScaledVector(chestT, -.15*up1); mapG.position.y += .9 + 1.0*up1 + .07*Math.sin(wall*1.9) - out*1.6; if (out) mapG.position.lerp(trailP(.04), out*.8);
  mapG.quaternion.copy(camera.quaternion); mapG.rotateZ(.05*Math.sin(wall*1.3) + (1 - up1)*1.2); mapG.scale.setScalar(Math.max(.01, (.16 + .47*up1)*(1 - out*.92)));
  const P = m.m.geometry.attributes.position; for (let i = 0; i < P.count; i++){ const x = m.b[i*3], q = x/1.45; P.setXYZ(i, x*(.07 + .93*un), m.b[i*3+1] + .05*Math.sin(q*3 + wall*2)*un, .12*Math.cos(q*2.2 + wall*1.6)*un); } P.needsUpdate = true;
  m.m.material.opacity = 1 - out*.7; m.g.material.opacity = (.6 + .15*Math.sin(wall*3))*up1; m.g.scale.set(2.4 + 4*un, 5, 1);
}

/* ================= الكنوز وشكل الخيمة =================
   مشترك بين الريل والموقع: أشكال الكنوز، وقماش وإضافات الخيمة. travelers[].look = {"cloth":"cloth_sea","add":["add_flag"]} بيلبّس خيمة المسافر تصميمه (data/looks.json). */
const orb = (r, x, y, z, d = 0) => new THREE.IcosahedronGeometry(r, d).translate(x, y, z), hoop = (R, r, a, x, y, z, rz = 0) => new THREE.TorusGeometry(R, r, 5, 14, a).rotateZ(rz).translate(x, y, z), tip = (r, h, x, y, z, n = 6) => new THREE.ConeGeometry(r, h, n).translate(x, y, z);
const roll = (c, c2) => [[new THREE.CylinderGeometry(.1, .1, .42, 9).rotateZ(Math.PI/2).translate(0, .1, 0), c], [new THREE.CylinderGeometry(.106, .106, .05, 9).rotateZ(Math.PI/2).translate(-.12, .1, 0), c2], [new THREE.CylinderGeometry(.106, .106, .05, 9).rotateZ(Math.PI/2).translate(.12, .1, 0), c2], [new THREE.BoxGeometry(.4, .015, .16).translate(0, .012, .13), c]];
const LOOT = {
  cloth_sunset:roll('#f07a3c', '#6d2f6b'), cloth_night:roll('#25306e', '#e9e3ff'), cloth_sea:roll('#1fb5ad', '#d5fff6'), cloth_desert:roll('#d9a441', '#7d4f1d'), cloth_emerald:roll('#1c8f56', '#f2d27a'),
  add_flag:[[rod([0, -.05, 0], [0, .46, 0], .014), '#6b4526'], [new THREE.BoxGeometry(.22, .13, .015).translate(.12, .38, 0), '#e8482f'], [orb(.025, 0, .47, 0), '#ffd45e']],
  add_lights:[[hoop(.12, .012, Math.PI*2, 0, .13, 0), '#3a2a1a'], ...[0, 1, 2, 3, 4, 5].map(i => [orb(.034, Math.cos(i*1.047)*.12, .13 + Math.sin(i*1.047)*.12, .01), ['#ffd45e', '#ff7b54', '#7fe0c3'][i%3]])],
  add_lantern:[[new THREE.CylinderGeometry(.07, .08, .03, 6).translate(0, .015, 0), '#33414f'], [new THREE.CylinderGeometry(.055, .055, .15, 6).translate(0, .105, 0), '#5fc4ff'], [tip(.08, .07, 0, .215, 0, 6), '#33414f'], [hoop(.035, .008, Math.PI*2, 0, .275, 0), '#8fa3b5']],
  add_rug:[...roll('#a8283a', '#f2d27a').slice(0, 3), [new THREE.BoxGeometry(.4, .015, .2).translate(0, .012, .15), '#a8283a'], [new THREE.BoxGeometry(.4, .017, .03).translate(0, .013, .22), '#f2d27a']],
  add_royal:[[new THREE.OctahedronGeometry(.1).scale(1, 1.25, .5).translate(0, .14, 0), '#6d3fb0'], [hoop(.115, .014, Math.PI*2, 0, .14, 0), '#ffd45e'], ...[-1, 0, 1].map(i => [tip(.026, .07, i*.06, .285 - Math.abs(i)*.02, 0, 4), '#ffd45e'])]
};
const CLOTHS = ['cloth_sunset', 'cloth_night', 'cloth_sea', 'cloth_desert', 'cloth_emerald'], ADDS = ['add_flag', 'add_lights', 'add_lantern', 'add_rug', 'add_royal'];
const grad = (x, w, h, ...c) => { const g = x.createLinearGradient(0, 0, 0, h); c.forEach((k, i) => g.addColorStop(i/(c.length - 1), k)); x.fillStyle = g; x.fillRect(0, 0, w, h); };
const wavy = (x, w, y, a, n, c, lw) => { x.beginPath(); for (let i = 0; i <= w; i += 4) x.lineTo(i, y + Math.sin(i/w*Math.PI*2*n)*a); x.strokeStyle = c; x.lineWidth = lw; x.stroke(); };
const star = (x, X, Y, r) => { x.beginPath(); for (let i = 0; i < 8; i++){ const q = i%2 ? r*.38 : r, a = i*Math.PI/4; x.lineTo(X + Math.cos(a)*q, Y + Math.sin(a)*q); } x.closePath(); x.fill(); };
const DRAW = {
  none:(x, w, h) => grad(x, w, h, '#f7e8c8', '#e2c48c'),
  cloth_sunset:(x, w, h) => { grad(x, w, h, '#5b2a6e', '#c8425a', '#ff8a3c', '#ffc95e'); x.fillStyle = '#ffe9a8'; for (const X of [w*.25, w*.75]){ x.beginPath(); x.arc(X, h*.72, 44, Math.PI, 0); x.fill(); } for (const [y, c] of [[.74, '#b8324f'], [.82, '#8c2a62'], [.9, '#5b2a6e']]){ x.fillStyle = c; x.fillRect(0, h*y, w, 10); } },
  cloth_night:(x, w, h) => { grad(x, w, h, '#0d1440', '#26348c', '#5a4bb0'); x.fillStyle = '#fff4c4'; for (let i = 0; i < 34; i++) star(x, (i*83) % w, 12 + (i*47) % (h - 30), 4 + (i%4)*3); for (const X of [w*.3, w*.8]){ x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(X, h*.42, 26, 0, 7); x.fill(); x.fillStyle = '#1b2670'; x.beginPath(); x.arc(X + 13, h*.39, 23, 0, 7); x.fill(); } },
  cloth_sea:(x, w, h) => { grad(x, w, h, '#7ff0df', '#1fb5ad', '#0b6f86'); for (let i = 0; i < 6; i++) wavy(x, w, h*(.16 + i*.15), 8, 6, i%2 ? '#e6fffa' : '#0d8f94', i%2 ? 6 : 9); },
  cloth_desert:(x, w, h) => { grad(x, w, h, '#ffdf8a', '#e0a136', '#a8661f'); for (let i = 0; i < 5; i++) wavy(x, w, h*(.3 + i*.15), 14, 2 + i%2, i%2 ? '#8a5218' : '#fff0bd', 5); x.fillStyle = '#7d4f1d'; for (let i = 0; i < 12; i++){ x.save(); x.translate(i*w/12 + 20, 22); x.rotate(Math.PI/4); x.fillRect(-9, -9, 18, 18); x.restore(); } },
  cloth_emerald:(x, w, h) => { grad(x, w, h, '#36c878', '#128a50', '#07492f'); const s = 64; for (let r = 0; r*s*.5 < h; r++) for (let c = -1; c*s < w; c++){ const X = c*s + (r%2)*s/2, Y = r*s*.5; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + s/2, Y + s/2); x.lineTo(X, Y + s); x.closePath(); x.fillStyle = (r + c)%2 ? 'rgba(190,255,215,.28)' : 'rgba(0,40,24,.28)'; x.fill(); } }
};
function royal(x, w, h){
  x.fillStyle = x.strokeStyle = '#ffdc7a'; for (const y of [8, h - 22]) x.fillRect(0, y, w, 12); x.lineWidth = 5;
  for (let i = 0; i < 8; i++){ const X = (i + .5)*w/8, Y = h*.5; x.beginPath(); x.moveTo(X, Y - 46); x.lineTo(X + 26, Y); x.lineTo(X, Y + 46); x.lineTo(X - 26, Y); x.closePath(); x.stroke(); star(x, X, Y, 17); for (const k of [-1, 1]){ x.beginPath(); x.arc(X + k*w/16, Y, 7, 0, 7); x.fill(); } }
}
const paintCloth = (id, r) => (x, w, h) => { (DRAW[id] || DRAW.none)(x, w, h); if (r) royal(x, w, h); };
function clothGeo(){      // القماش فوق ألواح الخشب والحبال، عشان يبيّن حتى على الخيمة المحصّنة
  const W = .98, TOP = 1.4, D = 1.02, LOW = .16, P = [], U = [], quad = (a, b, c, d, u) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); U.push(...u[0], ...u[1], ...u[2], ...u[0], ...u[2], ...u[3]); };
  for (const s of [-1, 1]) quad([s*W, LOW, D*s], [s*W, LOW, -D*s], [0, TOP, -D*s], [0, TOP, D*s], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (const s of [-1, 1]) for (const k of [-1, 1]) quad([k*W, LOW, D*s], [k*W*.5, LOW, D*s], [0, TOP*.72, D*s], [0, TOP, D*s], [[0, 0], [.14, 0], [.14, .7], [0, 1]]);      // شرايط القماش حوالين الباب
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}
const CLOTHG = clothGeo(), solidM = new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true, roughness:.85, emissive:0x5a3a18, emissiveIntensity:.3});
// it = {p, rot, sc, deck}. بترجّع {g, tick(الوقت), free()}
function makeLook(it, cloth, adds){
  const g = new THREE.Group(), t = new THREE.Group(), N = {g, it, pos:it.p}, on = k => adds.includes(k); g.position.copy(it.p); g.rotation.y = it.rot; t.scale.setScalar(it.sc); g.add(t);
  const mesh = (geo, m = solidM) => { const q = new THREE.Mesh(geo, m); q.castShadow = true; return q; }, gl = (c, o) => new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWW, color:c, transparent:true, opacity:o, blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
  if (cloth || on('add_royal')){ const tx = canTex(512, 256, paintCloth(cloth, on('add_royal'))); t.add(mesh(CLOTHG, new THREE.MeshStandardMaterial({map:tx, emissiveMap:tx, emissive:0xffffff, emissiveIntensity:.42, side:THREE.DoubleSide, roughness:.9}))); }
  if (on('add_flag')){
    t.add(mesh(mergeGeo([[rod([1.02, -.2, -.55], [1.02, 2.15, -.55], .035), '#6b4526'], [new THREE.IcosahedronGeometry(.07, 0).translate(1.02, 2.2, -.55), '#ffd45e']])));
    const fg = new THREE.PlaneGeometry(.74, .44, 8, 2).translate(.39, 0, 0), f = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({color:0xff5a3c, emissive:0xe8482f, emissiveIntensity:.45, side:THREE.DoubleSide, roughness:.9})); f.position.set(1.04, 1.88, -.55); t.add(f); N.flag = {f, b:fg.attributes.position.array.slice()};
  }
  if (on('add_lights')){
    const pts = [], line = []; for (const s of [-1, 1]){ const a = new V3(0, 1.46, 1.08), b = new V3(s*1.2, .72, 1.12); for (let i = 0; i <= 7; i++){ const u = i/7, p = a.clone().lerp(b, u); p.y -= Math.sin(u*Math.PI)*.2; line.push(p); if (i) pts.push(p); } if (s < 0) line.reverse(); }
    t.add(mesh(mergeGeo([-1, 1].map(s => [rod([s*1.2, -.2, 1.12], [s*1.2, .76, 1.12], .035), '#8a5a30'])))); t.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line), new THREE.LineBasicMaterial({color:0x3a2a1a})));
    N.bulbs = pts.map((p, i) => { const s = gl([0xffd45e, 0xff7b54, 0x7fe0c3, 0xff9ad5][i%4], .95), k = gl(0xffffff, 1); s.scale.setScalar(.34); k.scale.setScalar(.12); s.position.copy(p); k.position.copy(p); t.add(s, k); return s; });
  }
  if (on('add_lantern')){
    t.add(mesh(mergeGeo([[rod([-.98, -.2, 1.25], [-.98, 1.15, 1.25], .04), '#5f4329'], [rod([-.98, 1.12, 1.25], [-.68, 1.12, 1.25], .03), '#5f4329'], [new THREE.ConeGeometry(.13, .1, 6).translate(-.7, 1.02, 1.25), '#2c3946'], [new THREE.CylinderGeometry(.1, .12, .04, 6).translate(-.7, .74, 1.25), '#2c3946']])));
    const l = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .22, 6).translate(-.7, .87, 1.25), new THREE.MeshBasicMaterial({color:0x8fd8ff, fog:false})), s = gl(0x3fa8ff, .8); s.position.set(-.7, .87, 1.3); s.scale.setScalar(1.5); t.add(l, s); N.lan = s;
  }
  if (on('add_rug')){
    const rg = new THREE.PlaneGeometry(.62, .95, 4, 10).rotateX(-Math.PI/2), P = rg.attributes.position, c = Math.cos(it.rot), s = Math.sin(it.rot);      // بتنفرش حسب ميلان الأرض
    for (let i = 0; i < P.count; i++){ const x = P.getX(i), z = P.getZ(i) + 1.12*Math.max(1, it.sc/TS*.8), X = it.p.x + x*c + z*s, Z = it.p.z - x*s + z*c, deck = it.deck && Math.abs(x) < .68 && z < .65; P.setXYZ(i, x, (deck ? 0 : Math.max(H(X, Z), H(X + .15, Z), H(X, Z + .15)) - it.p.y) + .05, z); }
    rg.computeVertexNormals(); const tx = canTex(128, 196, (x, w, h) => { x.fillStyle = '#a8283a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#f2d27a'; x.lineWidth = 7; x.strokeRect(9, 9, w - 18, h - 18); x.lineWidth = 3; x.strokeRect(20, 20, w - 40, h - 40); x.fillStyle = '#f2d27a'; for (const y of [.25, .5, .75]){ x.save(); x.translate(w/2, h*y); x.rotate(Math.PI/4); x.fillRect(-15, -15, 30, 30); x.fillStyle = '#1d4e89'; x.fillRect(-8, -8, 16, 16); x.restore(); x.fillStyle = '#f2d27a'; } });
    const r = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({map:tx, emissiveMap:tx, emissive:0xffffff, emissiveIntensity:.35, side:THREE.DoubleSide, roughness:1})); r.receiveShadow = true; g.add(r);
  }
  N.tick = wall => {
    if (N.flag){ const P = N.flag.f.geometry.attributes.position, b = N.flag.b; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(b[i*3]*6 - wall*5)*.09*b[i*3]); P.needsUpdate = true; }
    if (N.bulbs) N.bulbs.forEach((s, i) => { s.material.opacity = .55 + .45*Math.sin(wall*2.6 + i*1.9); }); if (N.lan) N.lan.scale.setScalar(1.45 + .12*Math.sin(wall*3.1));
  };
  N.free = () => { if (g.parent) g.parent.remove(g); g.traverse(o => { if (o.geometry && o.geometry !== CLOTHG && !o.isSprite) o.geometry.dispose(); if (o.material && o.material !== solidM){ if (o.material.map && o.material.map !== GLOWW) o.material.map.dispose(); o.material.dispose(); } }); };
  return N;
}
const hasLook = l => l && (CLOTHS.includes(l.cloth) || (l.add || []).some(k => ADDS.includes(k)));
const buildLooks = (items, group) => items.filter(it => hasLook(it.t.look)).map(it => { const q = makeLook(it, it.t.look.cloth, it.t.look.add || []); group.add(q.g); return q; });

/* ================= الريح: أعلام + رمل ورذاذ ================= */
// مزاج اليوم السادس: رمادي غامق ومطر خفيف ← ضو ذهبي عند «لا!» ← العاصفة بالآخر
const sky6 = t => .8 - .5*sm(17.95, 18.4, t) + .56*sm(43.1, 43.7, t), warm6 = t => sm(17.95, 18.05, t)*(1 - .4*sm(24.4, 25.6, t))*(1 - .92*sm(42.9, 43.6, t)), rain6 = t => !data.preStormMode ? 0 : .42*(1 - sm(17.7, 17.95, t)) + .6*sm(43.3, 43.8, t), W6 = {a:C('#ffc46a'), b:C('#ffe0a6'), g:C('#8d5a34'), s:C('#3d434e'), s2:C('#2a2f39')};
function mood6(t){      // فوق ألوان المشهد العادية
  const w = warm6(t), k = sky6(t); U.uH0.value.lerp(W6.s, .92*k).lerp(W6.a, .4*w); U.uH1.value.lerp(W6.s2, .85*k).lerp(W6.a, .18*w); scene.fog.near = 110; scene.fog.far = 640 - 190*k; U.uFogFar.value = Math.max(U.uFogFar.value, 420); U.uAmp.value = .55 + .55*k; U.uStars.value = 0;
  sun.color.lerp(W6.a, .8*w); sun.intensity += .55*w; hemi.color.lerp(W6.b, .55*w); hemi.groundColor.lerp(W6.g, .4*w); fillL.color.lerp(W6.a, .8*w); fillL.intensity += .28*w; return w;
}
const gustK = t => D6 ? .5 + .3*sky6(t - 37) : duelDay() ? .5 + .45*sm(19.2, 20.4, t)*(1 - sm(22.6, 23.6, t)) + .15*sm(3, 5, t)*(1 - sm(6, 7, t)) : supplyDay() ? .42 + .35*sm(rt(6.8), rt(7.8), t)*(1 - sm(rt(9.6), rt(10.4), t)) : caveDay() ? .5 + .25*sm(rt(11.5), rt(13), t) : story() ? .4 + .6*sm(rt(5.6), rt(6.5), t)*(1 - .6*sm(rt(9.4), rt(11), t)) : 0;
const flags = [];
function makeFlag(pos, h, col, sc){
  const g = new THREE.Group(); g.position.copy(pos); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.045, .07, h, 6), new THREE.MeshStandardMaterial({color:0x6b4526, flatShading:true})); pole.position.y = h/2 - .1; pole.castShadow = true; g.add(pole);
  const fg = new THREE.PlaneGeometry(1.9*sc, .95*sc, 12, 3); fg.translate(.95*sc, 0, 0);
  const f = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({color:col, side:THREE.DoubleSide, roughness:.9, emissive:col, emissiveIntensity:.18})); f.position.y = h - .6*sc; f.castShadow = true; g.add(f);
  scene.add(g); flags.push({g, f, base:fg.attributes.position.array.slice(), L:1.9*sc, ph:flags.length*1.7});
}
{ const x = PC.x - Math.cos(HERO_A)*7, z = PC.z - Math.sin(HERO_A)*7; makeFlag(new V3(x, H(x, z), z), 4.6, 0xe8552f, 1.15); }
makeFlag(bp(HERO_A + .06, .77), 3.9, 0xf0b440, 1); makeFlag(bp(HERO_A - .3, .775), 3.6, 0x3f8fb8, .95);
const SN = 420, sandP = new Float32Array(SN*3), sand = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sandP, 3)), new THREE.PointsMaterial({map:GLOW, color:0xffe3b4, size:.15, transparent:true, opacity:0, depthWrite:false}));
sand.frustumCulled = false; scene.add(sand);
const sandS = Array.from({length:SN}, () => [R0()*30, R0()*12, R0()*30, .7 + R0()*.8, R0()*6.28]);
const windA = HERO_A + Math.PI/2 + .5, windD = new V3(Math.cos(windA), 0, Math.sin(windA));
let windT = 0;
function updateWind(dt, gk){
  windT += dt*(1 + gk*2.2);
  for (const f of flags){ f.g.visible = story() && !((caveDay() || bigDay()) && f === flags[2]); if (!f.g.visible) continue;
    f.g.rotation.y = -windA + Math.sin(windT*.7 + f.ph)*.22; const p = f.f.geometry.attributes.position, b = f.base;
    for (let i = 0; i < p.count; i++){ const x = b[i*3], u = x/f.L; p.setXYZ(i, x*(1 - .05*u), b[i*3+1] - u*u*.35*(1 - gk*.8), Math.sin(windT*3.2 - u*5 + f.ph)*.2*u*(.6 + gk)); }
    p.needsUpdate = true; f.f.geometry.computeVertexNormals();
  }
  sand.material.opacity = .62*sm(.4, .95, gk) + .14*sm(.1, .4, gk); sand.visible = gk > .05; if (!sand.visible) return;
  const c = camera.position, wr = (v, o) => ((v - o + 15) % 30 + 30) % 30 - 15 + o;
  for (let i = 0; i < SN; i++){ const q = sandS[i], sp = dt*(3 + gk*13)*q[3]; q[0] += windD.x*sp; q[2] += windD.z*sp; q[4] += dt*3;
    sandP[i*3] = wr(q[0], c.x); sandP[i*3+1] = c.y - 5 + q[1] + Math.sin(q[4])*.25; sandP[i*3+2] = wr(q[2], c.z); }
  sand.geometry.attributes.position.needsUpdate = true;
}

/* ================= اليوم الرابع: الشط ضد الجبل =================
   خط المنطقة المحمية + أماكن فاضية جوّاها + أطراف مكشوفة حمرا + حاجز الموج + رذاذ + صقر + صاعقة عالقمة + غيوم سودا */
const DUSK0 = C('#2c2a42');
const SAFE = 0x86ffc0, BAD = 0xff4a34, CUTS = [6.2, 8.05, 9.95, 11.65, 14.2, 17.5, 19.95, 22.95, 26.75];
const freeMat = new THREE.LineBasicMaterial({color:SAFE, transparent:true, opacity:.9, depthWrite:false, fog:false}), badMat = new THREE.LineBasicMaterial({color:BAD, transparent:true, opacity:.9, depthWrite:false, fog:false});
const badBody = new THREE.ConeGeometry(1.15, 1.25, 4, 1, true), badFill = new THREE.MeshBasicMaterial({color:0xff3a22, transparent:true, opacity:.4, depthWrite:false, side:THREE.DoubleSide, fog:false});
const darkC = new THREE.Group(); darkC.visible = false; scene.add(darkC);
{ const r = rng(77), back = Math.atan2(-caveD.z, -caveD.x);
  for (let i = 0; i < 34; i++){
    const low = i < 20, az = back + (r() - .5)*(low ? 2.3 : 1.9), dist = 610 + r()*190, el = low ? .015 + r()*.075 : .1 + r()*.1, w = low ? 260 + r()*280 : 190 + r()*200;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex(i + 90), transparent:true, depthWrite:false, fog:false, opacity:0}));
    s.position.set(Math.cos(az)*dist, Math.tan(el)*dist + 8, Math.sin(az)*dist); s.scale.set(w, w*.4, 1); s.userData = {w, k:.8 + r()*.4, dark:low ? r()*.45 : .15 + r()*.85}; darkC.add(s);
  } }
const DC = [C('#0f111b'), C('#545b74'), C('#b6c2e2')], _dc = new THREE.Color();
function updateDark(t, wall, fl){
  const on = duelDay() && !!data.stormCloudsVisible; darkC.visible = on; if (!on) return;
  const a = .66 + .22*sm(2.6, 5, t), near = 1 + (GD ? .12 + .2*sm(15.8, 19, t) : .14*clamp(t/data.duration)); darkC.rotation.y = -wall*.0035;
  darkC.children.forEach(s => { const u = s.userData, g = near*(1 + .025*Math.sin(wall*.35*u.k + u.w)); s.scale.set(u.w*g, u.w*.4*g, 1); s.material.opacity = a;
    s.material.color.copy(_dc.copy(DC[0]).lerp(DC[1], u.dark)).lerp(DC[2], Math.min(.55, fl*(.5 + u.dark))); });
}
// الصقر
const falcon = new THREE.Group(); falcon.visible = false; scene.add(falcon);
{ const M = (c, e = .25) => new THREE.MeshStandardMaterial({color:c, flatShading:true, roughness:.9, side:THREE.DoubleSide, emissive:c, emissiveIntensity:e});
  const add = (p, g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; }, dk = M(0x4a3a30), lt = M(0xe9d9bd), md = M(0x77583d), bk = M(0xf2b53a, .5);
  const b = add(falcon, new THREE.IcosahedronGeometry(.34, 1), md, 0, 0, 0); b.scale.set(.8, .75, 2.1);
  const c = add(falcon, new THREE.IcosahedronGeometry(.3, 1), lt, 0, -.07, .12); c.scale.set(.78, .7, 1.9);
  add(falcon, new THREE.IcosahedronGeometry(.22, 1), dk, 0, .1, .74); const k = add(falcon, new THREE.ConeGeometry(.07, .22, 5), bk, 0, .06, .98); k.rotation.x = Math.PI/2 + .35;
  const tri = v => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); return g; };
  add(falcon, tri([[0,0,-.5],[-.42,0,-1.35],[.42,0,-1.35]]), dk, 0, .02, 0);
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s*.16, .08, .12); falcon.add(w);
    add(w, tri([[0,0,.4],[s*1.15,0,.52],[s*1.15,0,-.28], [0,0,.4],[s*1.15,0,-.28],[0,0,-.42]]), md, 0, 0, 0);
    const tip = new THREE.Group(); tip.position.set(s*1.15, 0, 0); w.add(tip);
    add(tip, tri([[0,0,.52],[s*.9,0,.2],[0,0,-.28], [s*.9,0,.2],[s*1.75,0,-.55],[0,0,-.28]]), dk, 0, 0, 0); return {w, tip, s}; });
  falcon.userData = {wings}; falcon.scale.setScalar(.62); }
const FAL = [29.28, 30.78], _fa = new V3(), _fb = new V3();
function updateFalcon(t, wall){
  const on = duelDay() && !D6 && t > FAL[0] && t < FAL[1] && T && T.duel; falcon.visible = !!on; if (!on) return;
  const P = T.duel.peak, u = (t - FAL[0])/(FAL[1] - FAL[0]);
  const at = (u, o) => o.copy(P).addScaledVector(caveX, 8 - 16*u).addScaledVector(caveD, 2.5 + 3*Math.sin(u*Math.PI)).setY(P.y + 6.3 - 1.6*Math.sin(u*Math.PI) + 1.2*u);
  at(u, _fa); at(u + .02, _fb); falcon.position.copy(_fa); falcon.lookAt(_fb); falcon.rotateZ(-.32*Math.cos(u*Math.PI) + .18);
  const fl = u < .34 || u > .74 ? Math.sin(wall*15)*.55 : .1 + Math.sin(wall*4)*.06;
  for (const q of falcon.userData.wings){ q.w.rotation.z = q.s*(fl + .08); q.tip.rotation.z = q.s*(fl*.6 - .1); }
}
// الصاعقة عالقمة
const strike = new THREE.Group(); strike.visible = false; scene.add(strike);
{ const b = new THREE.Sprite(new THREE.SpriteMaterial({map:boltTex, color:0xe8f1ff, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, depthTest:false, fog:false})); b.scale.set(9, 24, 1); b.position.y = 11.6;
  const g = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWW, color:0xbfd6ff, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); g.scale.setScalar(9);
  const l = new THREE.PointLight(0xbcd2ff, 0, 34, 1.6); l.position.y = 2.5; strike.add(b, g, l); strike.userData = {b, g, l}; }
const HIT = D6 ? 1e4 : GD ? 37 + 18.66 : 21.12;
function updateStrike(t){
  const k = duelDay() && T && T.duel ? flashK(t, HIT) : 0, u = strike.userData; strike.visible = k > .01; u.l.intensity = 5*k; if (!strike.visible) return 0;
  strike.position.copy(T.duel.peak).setY(T.duel.peak.y + 4.3); u.b.material.opacity = Math.min(1, k*1.2); u.g.material.opacity = k; return k*.55;
}

const palisadeG = mergeGeo([[new THREE.CylinderGeometry(.21, .24, 2.1, 7), '#a06a38'], [new THREE.ConeGeometry(.21, .42, 7).translate(0, 1.26, 0), '#d9a765'], [new THREE.CylinderGeometry(.25, .25, .1, 7).translate(0, .42, 0), '#f0d195'], [new THREE.CylinderGeometry(.25, .25, .1, 7).translate(0, -.32, 0), '#f0d195']]);
const stakeG = mergeGeo([[new THREE.CylinderGeometry(.08, .1, 1.1, 5), '#8a5a30'], [new THREE.ConeGeometry(.08, .2, 5).translate(0, .65, 0), '#c08648']]), railG = mergeGeo([[new THREE.CylinderGeometry(.09, .09, 1, 6).rotateX(Math.PI/2), '#b97f45']]);
let T0pair = null;      // [خيمة قديمة، خيمة جديدة] للمقارنة
function buildDuel(items, group){
  if (!duelDay()) return null;
  const R0d = rng(5), B = items.filter(it => it.beach && !it.spot), M = items.filter(it => !it.beach && !it.spot);
  const angOf = p => { let a = Math.atan2(p.z, p.x) - HERO_A; while (a > Math.PI) a -= Math.PI*2; while (a < -Math.PI) a += Math.PI*2; return a; };
  const an = B.map(it => angOf(it.p)), A0 = Math.max(-1.5, Math.min(-.5, ...an) - .1), A1 = Math.min(1.5, Math.max(.5, ...an) + .1);
  const g = (x, z, k = .16) => new V3(x, Math.max(H(x, z), 0) + k, z), P = [], bpt = (a, s) => { const q = bp(HERO_A + a, s); return g(q.x, q.z); };
  // الشط: خط قدام الخيام وبيلف عالجوانب
  for (let a = A0; a <= A1; a += .35/30) P.push(bpt(a, .925));
  for (const a of [A0, A1]) for (let s = .925; s > .7; s -= .012) P.push(bpt(a, s));
  // الجبل: قوس حوالين خيام الوجه والقمة
  const face = Math.atan2(caveD.z, caveD.x), rm = Math.max(7, ...M.map(it => Math.hypot(it.p.x - PC.x, it.p.z - PC.z))) + 1.4, F1 = 1.72;
  const mp = f => { let r = rm, x, z; for (let k = 0; k < 40; k++){ x = PC.x + Math.cos(face + f)*r; z = PC.z + Math.sin(face + f)*r; if (Math.hypot(x, z)/islandR(Math.atan2(z, x)) < .69) break; r -= .5; } return g(x, z); };
  for (let f = -F1; f <= F1; f += .35/rm) P.push(mp(f));
  const Q = P.filter(p => p.distanceTo(chestP) > 1.5);
  const line = new THREE.Points(new THREE.BufferGeometry().setFromPoints(Q), new THREE.PointsMaterial({map:GLOWW, color:SAFE, size:.8, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); line.frustumCulled = false; group.add(line);
  // أوتاد خشب على طول الخط = الحواجز
  const o = new THREE.Object3D(), st = Q.filter((p, i) => i % 4 === 0), stakes = new THREE.InstancedMesh(stakeG, guardMat, st.length);
  st.forEach((p, i) => { o.position.copy(p).y += .28; o.rotation.set((R0d() - .5)*.16, R0d()*6, (R0d() - .5)*.16); o.scale.setScalar(.9 + R0d()*.3); o.updateMatrix(); stakes.setMatrixAt(i, o.matrix); });
  stakes.castShadow = true; stakes.frustumCulled = false; group.add(stakes);
  // أماكن لسا فاضية جوّا، وأماكن برّا عالأطراف
  const tent = (p, rot, m) => { const w = new THREE.Group(); w.position.copy(p); w.rotation.y = rot; w.scale.setScalar(1.15); w.add(new THREE.LineSegments(EDGES, m), new THREE.Line(ringGeo, m)); if (m === badMat){ const bd = new THREE.Mesh(badBody, badFill); bd.position.y = .62; bd.rotation.y = Math.PI/4; w.add(bd); } if (m === badMat) for (const e of [1.02, 1.04]){ const x = new THREE.LineSegments(EDGES, m); x.scale.setScalar(e); w.add(x); }
    const q = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWW, color:m.color, transparent:true, opacity:.5, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); q.scale.setScalar(3); q.position.y = .5; w.add(q); w.userData.q = q; group.add(w); return w; };
  const free = [], bad = [], clear = (p, d) => !items.some(it => Math.hypot(it.p.x - p.x, it.p.z - p.z) < d) && !free.some(f => f.position.distanceTo(p) < 2.6) && p.distanceTo(hp) > 2.8 && p.distanceTo(chestP) > 2.6;
  for (const d of [2.5, 2.1, 1.8]) for (const s of [.865, .82, .9, .775, .73]) for (let a = A0 + .1; a < A1 - .08; a += .035) if (free.length < 0){ const p = bpt(a, s); if (clear(p, d)) free.push(tent(p, Math.atan2(Math.cos(HERO_A + a), Math.sin(HERO_A + a)), freeMat)); }
  const nb = free.length;
  for (const d of [2.4, 1.9]) for (let r = 5; r < rm - 1; r += 1.1) for (let f = -1.2; f < 1.2; f += .16) if (free.length < 0){ const x = PC.x + Math.cos(face + f)*r, z = PC.z + Math.sin(face + f)*r, p = g(x, z, .02); if (clear(p, d)) free.push(tent(p, Math.atan2(Math.cos(face + f), Math.sin(face + f)), freeMat)); }
  for (let k = 0; k < 4; k++) for (const [a, d] of [[A0, -1], [A1, 1]]){ const q = a + d*(.1 + k*.1), s = k % 2 ? .83 : .9; bad.push(tent(bpt(q, s), Math.atan2(Math.cos(HERO_A + q), Math.sin(HERO_A + q)), badMat)); }
  // حاجز الموج
  const step = .5/30, n = Math.floor((A1 - A0 + .06)/step), posts = [], wall = new THREE.InstancedMesh(palisadeG, guardMat, n), rails = new THREE.InstancedMesh(railG, guardMat, n*2);
  for (let i = 0; i < n; i++){ const a = A0 - .03 + i*step, R = islandR(HERO_A + a)*.968; posts.push({p:new V3(Math.cos(HERO_A + a)*R, .5 + (R0d() - .5)*.22, Math.sin(HERO_A + a)*R), a, tilt:(R0d() - .5)*.1, at:23.15 + 1.7*Math.abs(a + .1)/Math.max(A1, -A0)}); }
  for (const m of [wall, rails]){ m.castShadow = true; m.frustumCulled = false; group.add(m); }
  if (GD){ const rk = mergeGeo([[stone(0, 0, 0, .3, 1), '#8d8478'], [stone(.42, -.05, .1, .22, 2), '#a39a8c'], [stone(-.36, -.06, .14, .2, 3), '#776e64']]), m = new THREE.InstancedMesh(rk, guardMat, Math.floor(n/3)); for (let i = 0; i < m.count; i++){ const p = posts[i*3].p, k = 1 + .75/Math.hypot(p.x, p.z); o.position.set(p.x*k, .06, p.z*k); o.rotation.set(0, i*1.9, 0); o.scale.setScalar(.8 + R0d()*.4); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; group.add(m); }
  // رذاذ الموج عالحاجز
  const SN2 = 900, sp = Array.from({length:SN2}, () => ({i:Math.floor(R0d()*n), ph:R0d()*.35, vx:(R0d() - .5)*1.6, vo:.4 + R0d()*1.5, vy:3.4 + R0d()*3.6, g:Math.floor(R0d()*3)})), sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN2*3), 3));
  const spray = new THREE.Points(sg, new THREE.PointsMaterial({map:GLOWW, color:0xf2fbff, size:GD ? .36 : .6, transparent:true, opacity:.85, depthWrite:false})); spray.frustumCulled = false; group.add(spray);
  // لافتات صغيرة
  const tags = [], G = 'rgba(16,92,62,.92)', RD = 'rgba(150,30,20,.92)', GC = '#86ffc0', RC = '#ffb0a0';
  const tag = (txt, p, h, a, b, col, bg) => { const L = textTex(txt, {fs:56, w:700, color:'#fff', bg, border:col}), s = new THREE.Sprite(new THREE.SpriteMaterial({map:L.t, transparent:true, opacity:0, depthWrite:false, depthTest:false, fog:false}));
    s.position.copy(p); s.renderOrder = 9; s.visible = false; s.userData = {asp:L.aspect, h, a, b}; group.add(s); tags.push(s); };
  if (T0pair){ const [o, w] = T0pair; tag(`اليوم ${o.t.joinedDay}: ${o.lv} طبقات`, o.p.clone().setY(o.p.y + 1.46), .03, 10.0, 11.58, GC, G); tag('جديدة اليوم', w.p.clone().setY(w.p.y + 1.46), .03, 10.0, 11.58, RC, RD); }
  const fx = PC.x - Math.cos(HERO_A)*7, fz = PC.z - Math.sin(HERO_A)*7, peak = new V3(fx, H(fx, fz), fz);
  return {A0, A1, line, free, bad, wall, rails, posts, spray, sp, tags, peak, pair:T0pair};
}
function updateDuel(t, wall){
  const D = T && T.duel; if (!D) return; const o = guardObj, zo = sm(6.2, 6.7, t), far = sm(20, 80, camera.position.distanceTo(chestP));
  D.line.material.opacity = zo*(t < 14.2 ? .95 : .45)*(.8 + .2*Math.sin(wall*4)); D.line.material.size = .75 + 1.5*far;
  // الأماكن الفاضية بتختفي وحدة وحدة
  const left = t < 11.8 ? D.free.length : t < 14.2 ? Math.max(2, D.free.length - Math.floor((t - 11.8)/.26)) : 2; freeMat.opacity = .6 + .35*Math.sin(wall*5);
  D.free.forEach((w, i) => { w.visible = t > 6.2 && i >= D.free.length - left && !(t > 9.95 && t < 11.65); });
  const b = t > 10.6 && t < 11.62 ? sm(10.7, 11, t) : 0; badMat.opacity = b*(.65 + .35*Math.sin(wall*7)); badFill.opacity = b*(.34 + .14*Math.sin(wall*7)); D.bad.forEach(w => { w.visible = b > .01; w.userData.q.material.opacity = .55*b*(.65 + .35*Math.sin(wall*7)); });
  // حاجز الموج
  const on = !!data.beachWaveBarrier && t > 22.9; D.wall.visible = D.rails.visible = on;
  if (on && !WEB.still){
    D.posts.forEach((q, i) => { const u = clamp((t - q.at)/.45), e = u >= 1 ? 1 : u <= 0 ? 0 : easeBack(u); o.position.copy(q.p); o.position.y -= 2.9*(1 - e); o.rotation.set(q.tilt, 0, q.tilt*.7); o.scale.setScalar(1); o.updateMatrix(); D.wall.setMatrixAt(i, o.matrix);
      const r = D.posts[Math.min(i + 1, D.posts.length - 1)], k = clamp((t - q.at - .35)/.25), out = 1 + .26/Math.hypot(q.p.x, q.p.z);
      for (const h of [0, 1]){ o.position.set((q.p.x + r.p.x)/2*out, h ? 1.0 : .28, (q.p.z + r.p.z)/2*out); o.rotation.set(0, Math.atan2(r.p.x - q.p.x, r.p.z - q.p.z), 0); o.scale.set(1, 1, k > 0 && i < D.posts.length - 1 ? .56*k : 1e-4); o.updateMatrix(); D.rails.setMatrixAt(i*2 + h, o.matrix); } });
    D.wall.instanceMatrix.needsUpdate = D.rails.instanceMatrix.needsUpdate = true;
  }
  D.spray.visible = on && t > 24.1;
  if (D.spray.visible){ const P = D.spray.geometry.attributes.position, per = 1.75;
    D.sp.forEach((s, j) => { const q = D.posts[s.i].p, R = Math.hypot(q.x, q.z), c = ((t - 24.15 + s.g*.1 + q.x*.02) % per + per) % per - s.ph, k = c > 0 ? c : 99, y = -.1 + s.vy*k - 5.2*k*k, m = 1 + (.45 + s.vo*k)/R;
      P.setXYZ(j, q.x*m - q.z/R*s.vx*k, y > -.3 ? y : -60, q.z*m + q.x/R*s.vx*k); }); P.needsUpdate = true; }
  for (const s of D.tags){ const u = s.userData, a = sm(u.a, u.a + .25, t)*(1 - sm(u.b - .2, u.b, t)); s.visible = a > .01; s.material.opacity = a;
    if (s.visible){ const d = camera.position.distanceTo(s.position), h = u.h*2*d*Math.tan(camera.fov*Math.PI/360)*(.8 + .2*easeBack(clamp((t - u.a)/.3))); s.scale.set(h*u.asp, h, 1); } }
}

let T = null; // كائنات المسافرين الحالية
const labelCache = new Map();
function nameLabel(name){
  if (!labelCache.has(name)) labelCache.set(name, textTex('\u2066' + name + '\u2069', {fs:50, w:700, pad:24, lh:1.5, ltr:1, bg:'rgba(8,12,26,.84)', border:'rgba(255,224,160,.95)'}));
  return labelCache.get(name);
}
// ما في خيمة تانية بينها وبين الكاميرا اللي جاي من جهة البحر
const openSea = (it, all) => !all.some(o => { if (o === it || o.beach) return false; const x = o.p.x - it.p.x, z = o.p.z - it.p.z, u = x*caveD.x + z*caveD.z; return u > .5 && u < 10 && Math.hypot(x - u*caveD.x, z - u*caveD.z) < 3.2; });
function buildTravelers(){
  if (T){ scene.remove(T.group); T.tents.dispose(); T.doors.dispose(); T.glowGeo.dispose(); T.guards.forEach(g => g.m.dispose()); if (T.boost){ T.boost.parts.forEach(q => q.m.dispose()); T.boost.pk.dispose(); T.boost.beams.geometry.dispose(); T.boost.flash.geometry.dispose(); } T.labels.forEach(l => l.material.dispose()); }
  const group = new THREE.Group(); scene.add(group);
  const list = data.travelers, n = list.length;
  const tents = new THREE.InstancedMesh(TENT, tentMat, Math.max(1, n));
  const doors = new THREE.InstancedMesh(DOOR, doorMat, Math.max(1, n));
  tents.castShadow = true; tents.receiveShadow = true; tents.count = doors.count = n;
  const items = [], glowPos = new Float32Array(Math.max(1,n)*3);
  let bi = 0, mi = 0, nb = 0, nm = 0, nd = 0;
  // جديد بالفيديو = انضم من بعد الفيديو اللي قبله (باليومي: مبارح أو اليوم)
  const fresh = t => D6 ? t.joinedDay >= data.day : daily() ? t.joinedDay >= data.day - 1 : t.joinedDay === data.day;
  const newB = list.filter(t => t.location === 'beach' && fresh(t)).length;
  const newM = list.filter(t => t.location === 'mountain' && fresh(t)).length;
  const stepB = Math.min(.14, 1.8/Math.max(1,newB)), stepM = Math.min(.14, 1.6/Math.max(1,newM));
  const stepD = Math.min(.28, (rt(2.6) - rt(.6))/Math.max(1, newB + newM));
  // حلقة الصندوق: أحدث 9 عالشط و22 عالجبل بياخدوا الأماكن اللي قدام الكاميرا، فالتصوير بيضل نفسه مهما زاد العدد
  const tot = b => list.filter(t => !t.spot && (t.location === 'beach') === b).length, used = {}; let cb = 0, cm = 0;
  const nB = tot(true), nM = tot(false);
  const slot = (j, n, c) => !bigDay() || n <= c ? j : j >= n - c ? j - (n - c) : j + c;
  const back = k => bigDay() && (k === 10 || k === 12) ? (k === 10 ? 56 : 176) : bigDay() && k > 12 && k < 32 ? [60,61,62,63,64,58,59,65,174,175,172,173,170,171,57,177,168,169,67][k - 13] : k;      // الزيادة بتوقف ورا الصف الأول، مش برا الكادر
  list.forEach((t, i) => {
    const beach = t.location === 'beach', rk = t.spot ? -1 : beach ? nB - 1 - bi : nM - 1 - mi, sl = t.spot ? spotSlot(t.spot, used[t.spot] = (used[t.spot] || 0) + 1) : beach ? beachSlot(back(slot(bi++, nB, 9))) : mountSlot(slot(mi++, nM, 22));
    const isNew = fresh(t); beach ? cb++ : cm++;
    const k = data.duration / 17; let pop = -1;
    // اليومي: الخيام الجديدة بتنوّر وقت اللقطة الجوية بالأول؛ اليوم الأول: وقت الشط والجبل
    if (isNew){ pop = D6 ? (beach ? 39.4 + nb*.13 : 41.75 + nm*.25) : GD ? .02 + (nd++)*.8/Math.max(1, newB + newM) : daily() ? rt(.6) + (nd++)*stepD : (beach ? 8.8*k + nb*stepB : 11.5*k + nm*stepM); beach ? nb++ : nm++; }
    tents.setColorAt(i, CLOTH[hash(t.name) % CLOTH.length]);
    items.push({t, rk, spot:t.spot, gy:sl.gy, p:sl.p, rot:sl.rot, pop, beach, lv:clamp(data.day - t.joinedDay, 0, LAYERS.length), sc:.92 + (hash(t.name)%7)*.025});
  });
  if (tents.instanceColor) tents.instanceColor.needsUpdate = true;
  if (bigDay()){      // «الخيمة الأقوى»: أقوى خيمة بتوقف عالحافة قدام الكاميرا
    const M = items.filter(it => !it.beach && !it.spot), sea = it => (it.p.x - PC.x)*caveD.x + (it.p.z - PC.z)*caveD.z;
    const edge = M.filter(it => openSea(it, items)).sort((a, b) => sea(b) - sea(a))[0], top = M.slice().sort((a, b) => (b.lv - a.lv))[0];
    if (edge && top && top !== edge && top.lv > edge.lv){ [edge.p, top.p] = [top.p, edge.p]; [edge.rot, top.rot] = [top.rot, edge.rot]; }
  }
  // الجيران: اللي طلب يكون جنب صاحبه بيبدّل مكانه مع أقرب خيمة لصاحبه
  const moved = new Set();
  for (const it of items) for (const n of it.t.near || []){
    const fr = items.find(o => o.t.name.toLowerCase() === n && o.beach === it.beach); if (!fr || fr === it) continue;
    if (moved.has(it) && moved.has(fr)) continue;
    const me = !it.spot && !moved.has(it) ? it : !fr.spot && !moved.has(fr) ? fr : null; if (!me) continue; const host = me === it ? fr : it, d = o => o.p.distanceTo(host.p);
    const to = items.filter(o => o !== host && !o.spot && o.beach === me.beach && (o === me || !moved.has(o))).sort((a, b) => d(a) - d(b))[0];
    if (to && to !== me){ [me.p, to.p] = [to.p, me.p]; [me.rot, to.rot] = [to.rot, me.rot]; [me.gy, to.gy] = [to.gy, me.gy]; }
    moved.add(me); moved.add(host);
  }
  T0pair = null;
  if (duelDay()) gridPlace(items);
  else if (false){      // خيمة قديمة محصّنة جنب خيمة جديدة اليوم، بأول صف عالشط
    const ok = it => !it.spot && !(it.t.near || []).length && !moved.has(it), side = b => { const a = items.filter(it => it.beach === b && ok(it)), o = a.slice().sort((x, y) => y.lv - x.lv)[0], w = a.filter(it => it.lv === 0).pop(); return o && w && o.lv > 0 ? [o, w] : null; };
    const P = side(true) || side(false), put = (me, sl) => { const to = items.filter(o => o.beach === me.beach && ok(o) && (me === P[0] || o !== P[0])).sort((a, b) => a.p.distanceTo(sl.p) - b.p.distanceTo(sl.p))[0]; if (to && to !== me){ [me.p, to.p] = [to.p, me.p]; [me.rot, to.rot] = [to.rot, me.rot]; } };
    if (P){ if (P[0].beach){ put(P[0], beachSlot(4)); put(P[1], beachSlot(2)); } T0pair = P; }
  }
  const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
  const glows = new THREE.Points(glowGeo, new THREE.PointsMaterial({map:GLOW, color:0xffaa55, size:2.3, transparent:true, opacity:.95, blending:THREE.AdditiveBlending, depthWrite:false}));
  glows.frustumCulled = false;
  group.add(tents, doors, glows);
  // أحدث المسافرين (الجداد هاليوم، وإذا ما في جداد: آخر المسجّلين) = الأسماء اللي بيعرضها الزوم
  const pool = items.filter(it => it.pop >= 0), src = pool.length ? pool : items;
  const show = src.slice(-data.featured).reverse();
  if (pool.length && (caveDay() || bigDay())) for (const it of items.filter(it => it.pop < 0).reverse()) if (show.length < data.featured) show.push(it);
  // حلقة الصندوق بتصوّر الشط والجبل: كل جهة إلها حصتها (الأحدث أول)، حتى لو كل الجداد من جهة وحدة
  if (bigDay()){
    const by = b => items.filter(it => it.beach === b && !it.spot).reverse(), B = by(true), M = by(false), N = data.featured, h = N >> 1;
    const b = Math.min(B.length, Math.max(h, N - M.length)), m = Math.min(M.length, N - b);
    show.length = 0; for (let i = 0; i < Math.max(b, m); i++){ if (i < m) show.push(M[i]); if (i < b) show.push(B[i]); }
  }
  show.forEach((it, r) => { it.feat = r; });
  // أسماء
  const labels = [];
  items.forEach((it, i) => {
    if (i < n - 1e9 && it.feat == null) return;
    const gw = duelDay() ? Math.min(signW(it.t.name), capW(it)) : 0, L = WEB.sign(it.t.name, gw || signW(it.t.name));
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map:L.t, transparent:true, depthWrite:false, depthTest:!bigDay()}));
    s.userData = {it, w:gw || signW(it.t.name), sq:L.k || 1, h:it.spot || (bigDay() && it.beach && it.rk > 8) ? 1 : bigDay() ? .76 : it.feat != null ? .72 : .62, aspect:L.aspect, pri:bigDay() ? it.rk : it.feat != null ? it.feat : 100, late:it.spot ? -1 : it.beach ? (it.rk > 8 ? it.rk - 9 : it.rk + 1) : it.rk > 10 ? it.rk : it.rk + 500, off:0, a:0, tA:0, s:0, d:0};
    s.renderOrder = it.feat != null ? 6 : 5; group.add(s); labels.push(s);
  });
  // أماكن الخيام المستقبلية (هيكل أبيض)
  const wires = [];
  const addWire = (sl, it) => {
    const w = new THREE.Group(); w.position.copy(sl.p); w.rotation.y = sl.rot;
    if (duelDay()) w.scale.setScalar(TS); w.add(new THREE.LineSegments(EDGES, wireMat), new THREE.Line(ringGeo, wireMat)); group.add(w); wires.push({w, it});
  };
  items.forEach(it => { if (it.pop >= 0) addWire(it, it); });
  if (!duelDay()){ for (let k = 0; k < 12; k++) addWire(beachSlot(bi + k)); for (let k = 0; k < 9; k++) addWire(mountSlot(mi + k)); }
  if (duelDay()) gridExtras(items, group); else buildSpots(items, group);
  const guards = buildGuards(items, group), boost = buildBoost(items, group), duel = buildDuel(items, group); if (scene.userData.rocks) scene.userData.rocks.visible = data.day < 4;
  const looks = buildLooks(items, group);
  T = {looks, group, tents, doors, glows, glowGeo, glowPos, items, labels, wires, guards, boost, duel, base:{beach:cb - nb, mountain:cm - nm}};
  rebuildKeys();
}
const dummy = new THREE.Object3D();
const easeBack = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3*Math.pow(x-1,3) + c1*Math.pow(x-1,2); };
function popScale(it, t){ return it.pop < 0 ? 1 : t < it.pop ? 0 : clamp(easeBack(clamp((t - it.pop)/.55)), 0, 1.2); }
function updateTravelers(t, wall, storm){
  if (!T) return;
  let pb = 0, pm = 0;
  T.items.forEach((it, i) => {
    const s = popScale(it, t) * it.sc;
    if (it.pop >= 0 && t >= it.pop) it.beach ? pb++ : pm++;
    const sh = storm * (Math.sin(wall*13 + i) * .045 + Math.sin(wall*7.1 + i*1.7) * .03);
    dummy.position.copy(it.p).y -= .05; dummy.rotation.set(sh*.5, it.rot, sh); dummy.scale.setScalar(Math.max(s, 1e-4)); dummy.updateMatrix();
    T.tents.setMatrixAt(i, dummy.matrix); T.doors.setMatrixAt(i, dummy.matrix);
    const fx = Math.sin(it.rot), fz = Math.cos(it.rot);
    T.glowPos[i*3] = it.p.x + fx*1.0; T.glowPos[i*3+1] = s > .05 ? it.p.y + .45 : -999; T.glowPos[i*3+2] = it.p.z + fz*1.0;
  });
  T.tents.instanceMatrix.needsUpdate = true; T.doors.instanceMatrix.needsUpdate = true; T.glowGeo.attributes.position.needsUpdate = true;
  T.glows.material.size = (D6 ? 2.0 + .7*warm6(t) + 1.6*Math.exp(-Math.max(0, t - 17.95)*3)*(t >= 17.95 ? 1 : 0) : 2.3) * (.9 + .1*Math.sin(wall*9) * Math.sin(wall*5.3)) * (1 - storm*.25);
  for (const l of T.labels){
    const u = l.userData, it = u.it, s = Math.min(1, popScale(it, t - .25));
    if (u.h0 == null) u.h0 = u.h; u.h = u.h0*(1 - .42*starK(it));
    u.s = s; l.scale.set(u.h*u.aspect*s, u.h*s, 1);
  }
  for (const w of T.wires) w.w.visible = !w.it || t < w.it.pop + .1;
  updateGuards(story4(t)); for (const q of T.looks) q.tick(wall); updateBoost(t, wall); updateDuel(story4(t), wall);
  const cta = duelDay() ? sm(29.5, 30.5, t) : supplyDay() ? sm(rt(19), rt(20), t) : caveDay() ? sm(rt(16), rt(17), t) : story() ? sm(rt(14), rt(15), t) : daily() ? sm(rt(10), rt(11), t) : 0;
  wireMat.opacity = (.38 + .16*Math.sin(wall*2.4)) * (1 - cta) + (.75 + .2*Math.sin(wall*3)) * cta;
  return {beach:T.base.beach + pb, mountain:T.base.mountain + pm};
}

/* ترتيب الأسماء على الشاشة: ولا اسم فوق التاني ولا لحظة.
   كل اسم بيضل فوق خيمته، وإذا في اسم تحته بياخد مكانه بينرفع بالزبط قد ما لازم. إذا احتاج ينطّ لمكان جديد بيطلع بنعومة من مكانه الجديد (ما بيمرق فوق غيره).
   بالزحمة الأولوية لأحدث المسافرين، وبعدين الأقرب للكاميرا. */
const _lv = new V3(), _up = new V3(), _rt = new V3(), MAX_NAMES = 12, LBL = 1.65;
// لقطة التقوية قريبة، فاسم الخيمة بيصغر شوي وبينزل لحتى ما يغطي الحبال ويضل تحت العدّاد
const starK = it => T && it === T.star && chestDay() ? sm(rt(10.3), rt(11), t)*(1 - sm(rt(14), rt(14.6), t)) : 0;
const lbl = it => LBL - .12*starK(it) - (T.duel && T.duel.pair && t >= 9.95 && t < 11.65 && T.duel.pair.includes(it) ? .35 : 0);
// الأسماء بتطلع مجموعات مرتبة: كل مجموعة بتضل ثابتة شوي، كل اسم فوق خيمته بالزبط، وبعدها بيجي دور اللي لسا ما بيّنوا
const PG = .85, rowsUp = 2.4;
const tentSeen = p => { const c = camera.position; for (let k = 1; k < 14; k++){ const f = k/14, x = c.x + (p.x - c.x)*f, z = c.z + (p.z - c.z)*f; if (H(x, z) > c.y + (p.y + 1.5 - c.y)*f + .3) return false; } return true; };
function pageLabels(cand, placed, pk, px, ch){
  const on = T.pg ? cand.filter(l => T.pg.has(l)) : [], need = l => (l.userData.seen || 0) < .42;
  const old = !T.pg || t < T.pgT || t - T.pgT > PG, left = T.pg && on.length < T.pg.size*.6;
  const cut = duelDay() && T.pg && CUTS.some(c => T.pgT < c && t >= c);      // لقطة جديدة = مجموعة أسماء جديدة
  if (cut || left || (old && (!T.pg || t < T.pgT || cand.some(l => need(l) && !T.pg.has(l))))){
    const box = placed.slice(), pg = new Set(), hit = (r, q) => r[0] < q[1] && r[1] > q[0] && r[2] < q[3] && r[3] > q[2];
    const back = t > (duelDay() ? 11.65 : rt(17.6)) ? -1 : 1;      // بالآخر الدور للأقدم اللي لسا ما بيّنوا
    cand.sort((a, b) => (need(b) - need(a)) || back*(a.userData[pk] - b.userData[pk]) || (a.userData.d - b.userData.d));
    for (const l of cand){
      const u = l.userData, g = 9*px, r = [u.x - u.hw - 16*px, u.x + u.hw + 16*px, u.y - u.hh - g, u.y + u.hh + g];
      if (!tentSeen(u.it.p)) continue;
      const up = 2*u.hh + 4*px; for (let j = 0; j < (need(l) && !u.it.beach ? 2 : 1) && box.some(q => hit(r, q)); j++){ r[2] -= up; r[3] -= up; }      // أو سطر لفوق (سطرين بالكثير للي لسا ما بيّن عالجبل)
      if (r[2] < ch*.17 || box.some(q => hit(r, q))) continue;
      box.push(r); pg.add(l);
    }
    T.pg = pg; T.pgT = t;
  }
  const k = cand.filter(l => T.pg.has(l)); cand.length = 0; cand.push(...k);
}
function layoutLabels(dt){
  if (!T) return;
  if (stableNames()) return layoutStable();
  leads.visible = false;
  camera.updateMatrixWorld();
  const cw = renderer.domElement.width, ch = renderer.domElement.height, px = cw/1080;
  const f = ch / (2*Math.tan(camera.fov*Math.PI/360));
  const hit = (r, q) => r[0] < q[1] && r[1] > q[0] && r[2] < q[3] && r[3] > q[2];
  // النصوص فوق المشهد (العدّاد والكابشن) ممنوع الاسم يغطّيها
  const placed = [], sr = stage.getBoundingClientRect(), kx = cw / (sr.width || 1), ky = ch / (sr.height || 1);
  for (const el of [hud, capEl]){
    if (el === hud && !hud.classList.contains('on')) continue;
    if (el === capEl && !capEl.textContent.trim()) continue;
    const b = el.getBoundingClientRect(); if (!b.width) continue;
    placed.push([(b.left - sr.left)*kx - 10*px, (b.right - sr.left)*kx + 10*px, (b.top - sr.top)*ky - 8*px, el === capEl && bigDay() ? ch*2 : (b.bottom - sr.top)*ky + 8*px]);
  }
  if (T.duel) for (const g of T.duel.tags) if (g.visible){ _lv.copy(g.position).applyMatrix4(camera.matrixWorldInverse); const z = -_lv.z, x = cw/2 + _lv.x*f/z, y = ch/2 - _lv.y*f/z, w = g.scale.x*f/z/2, h = g.scale.y*f/z/2; if (z > .5) placed.push([x - w, x + w, y - h, y + h]); }
  const m = 22*px, cand = [], quiet = (caveDay() && t > rt(6.15) && t < rt(16.4)) || (supplyDay() && ((t > rt(1.2) && t < rt(3.1)) || (t > rt(7.5) && t < rt(16.6)))) || (duelDay() && ((t >= 17.5 && t < 26.75) || (t >= 11.65 && t < 14.2))), pair = duelDay() && t >= 9.95 && t < 11.65 ? T.duel && T.duel.pair || [] : null;   // وقت الصندوق والمغارة: بدون أسماء
  for (const l of T.labels){
    const u = l.userData, it = u.it; u.tA = 0;
    _lv.set(it.p.x, it.p.y + lbl(it), it.p.z).applyMatrix4(camera.matrixWorldInverse); u.z = -_lv.z;
    if (u.s < .01 || u.z < .5){ u.a = 0; continue; }
    u.x = cw/2 + _lv.x*f/u.z; u.y = ch/2 - _lv.y*f/u.z;
    u.b = bigDay() ? (q => q*.0195 > 1 ? Math.min(q*.0195, 2.2) : Math.min(1, q*.027))(ch*u.z/(u.h*u.s*f)) : 1;      // أصغر حجم بينقرأ عالموبايل
    u.hw = u.h*u.aspect*u.s*u.b*f/u.z/2; u.hh = u.h*u.s*u.b*f/u.z/2; if (u.b !== 1) l.scale.multiplyScalar(u.b);
    const x0 = u.x; if (bigDay() && x0 > 0 && x0 < cw && u.hw*2 < cw*.6) u.x = clamp(x0, m + u.hw + 1, cw - m - u.hw - 1); u.ox = u.x - x0;   // خيمة عالطرف: الاسم بينزاح لجوا الكادر
    if (pair && !pair.includes(it)){ u.a = 0; continue; }
    u.d = u.z; if (!quiet && u.x - u.hw > m && u.x + u.hw < cw - m && u.y + u.hh > 0 && u.y - u.hh < ch) cand.push(l);
  }
  const pk = supplyDay() && t > rt(16.6) ? 'late' : 'pri';   // لقطة الجبل الثانية: الأولوية للي ما طلع اسمهم بالأولى
  // الدور: اللي اسمه بيّن ثانية كاملة بيفضّي المحل للي لسا ما بيّن
  if (t < (T.lblT || 0)) for (const l of T.labels) l.userData.seen = 0; T.lblT = t;
  if (bigDay()) pageLabels(cand, placed, pk, px, ch);
  else {
    cand.sort((a, b) => (a.userData[pk] - b.userData[pk]) || (a.userData.d - b.userData.d));
    cand.length = Math.min(cand.length, MAX_NAMES);
  }
  // من تحت لفوق حسب المكان الحالي، فاللي مصفوفين فوق بعض بيضل ترتيبهم ثابت. والاسم اللي كان مرفوع بينزل شوي شوي بس لما يفضى مكانه
  for (const l of cand){ const u = l.userData; u.y0 = u.y - (u.a > .02 ? u.off*Math.max(0, 1 - dt*4) : 0); }
  cand.sort((a, b) => b.userData.y0 - a.userData.y0);
  const rect = (u, y) => [u.x - u.hw - 12*px, u.x + u.hw + 12*px, y - u.hh - 3*px, y + u.hh + 3*px];
  for (const l of cand){
    const u = l.userData; let y = u.y0, r = rect(u, y), q;
    for (let k = 0; k < 16 && (q = placed.find(c => hit(r, c))); k++){ y = q[2] - u.hh - 3.5*px; r = rect(u, y); }
    if (q || u.y - y > Math.max(9*u.hh, 260*px) || (bigDay() && u.y - y > 2*rowsUp*u.hh) || r[2] < ch*.17) continue;   // ولا فوق العدّاد
    placed.push(r); u.tA = 1; if (u.hh*2 > .018*ch && u.a > .6) u.seen = (u.seen || 0) + dt;
    const dy = u.y - y; if (Math.abs(dy - u.off) > .9*u.hh) u.a = 0;   // نطّة: بيطلع من جديد بمكانه
    u.off = dy;
  }
  const k = Math.min(1, dt*12); _up.setFromMatrixColumn(camera.matrixWorld, 1); _rt.setFromMatrixColumn(camera.matrixWorld, 0);
  for (const l of T.labels){
    const u = l.userData, it = u.it;
    if (u.s >= .01 && u.z >= .5 && !u.tA && u.a > .02){      // اسم عم يختفي: بيكمّل بس إذا ما في حدا محله
      const r = rect(u, u.y - u.off); if (placed.some(c => hit(r, c))) u.a = 0; else placed.push(r);
    }
    u.a += (u.tA - u.a)*k;
    l.material.opacity = u.a; l.visible = u.s > .01 && u.a > .02;
    l.position.set(it.p.x, it.p.y + lbl(it), it.p.z); if (u.z >= .5) l.position.addScaledVector(_up, u.off*u.z/f).addScaledVector(_rt, (u.ox || 0)*u.z/f);
  }
}

/* ================= صفوف منتظمة (من اليوم الرابع) =================
   كل الخيام بشبكة وحدة بتواجه الكاميرا: صفوف الشط تحت وصفوف الجبل فوقها، 7 بكل صف، وفوق كل خيمة لافتة بيضا باسمها.
   الشبكة محسوبة من زاوية التصوير نفسها، فالصفوف بتطلع مستقيمة عالشاشة مهما كانت الأرض مايلة. */
const COLS = GD ? 8 : 7, CELL = GD ? 1.87 : 1.9, VE = 38*Math.PI/180, TS = GD ? .64 : .68, KP = GD ? 71 : 79, SW = D6 ? [17.95, 24.6] : GD ? [9.75, 15.2] : [4.7, 12.25], CARD_AT = D6 ? 1e4 : GD ? 40.1 : 36.35, NJ = [38.9, 41.45, 43.3];      // NJ: لقطتين الواصلين الجداد (الشط، الجبل)
const capW = it => GD ? (it.col === 0 || it.col === COLS - 1 ? 182 : 250) : it.tier ? 290 : 246;      // أوسع لافتة حسب العمود
const NEWT = [0, 4.7, 9, 12.25, 16.55, 16.56, 19.6, 22, 24.55, 27.15, 29.25, 50], OLDT = [0, 3.1, 6.2, 9.95, 11.6, 14.2, 17.5, 19.95, 22.95, 26.75, 29.4, 37];
const story4 = x => { if (GD) return 37 + x; if (!duelDay()) return x; let i = 0; while (i < NEWT.length - 2 && x > NEWT[i+1]) i++; return OLDT[i] + (x - NEWT[i])*(OLDT[i+1] - OLDT[i])/(NEWT[i+1] - NEWT[i]); };      // ثواني الصوت الجديد ← ثواني المشاهد
const VD = caveD.clone().multiplyScalar(Math.cos(VE)).setY(Math.sin(VE)), VU = caveD.clone().multiplyScalar(-Math.sin(VE)).setY(Math.cos(VE));
const gAt = (u, s) => { const x = PC.x + caveX.x*u + caveD.x*s, z = PC.z + caveX.z*u + caveD.z*s; return new V3(x, H(x, z), z); };
const gV = (s, y) => y*Math.cos(VE) - s*Math.sin(VE);
function gHit(u, v){ for (let s = 33; s > -11; s -= .04){ const p = gAt(u, s); if (gV(s, p.y) >= v){ p.s = s; return p; } } return null; }
const inGrid = p => { const x = p.x - PC.x, z = p.z - PC.z, u = x*caveX.x + z*caveX.z, s = x*caveD.x + z*caveD.z; return Math.abs(u) < COLS*CELL/2 + 1.1 && s > -8; };
const G = {v0:-18, v1:10, rows:0};
function gridPlace(items){
  const rowsOf = n => Math.ceil(n/COLS), side = b => items.filter(it => it.beach === b), B = side(true), M = side(false), rb = rowsOf(B.length), rm = rowsOf(M.length);
  const vb = gV(29, gAt(0, 29).y), top = 10.1, pg = (top - vb - 1.2)/Math.max(1, rb + rm - 2), pb = GD ? pg : 1.3, pm = GD ? pg : Math.min(1.5, Math.max(1.2, (top + 7.7)/Math.max(1, rm - 1)));
  const nat = it => signW(it.t.name);
  const fill = (L, R, v0, pv, r0, beach) => {
    const cell = Array.from({length:R}, () => Array(COLS).fill(null)), left = new Set(L), n = L.length, last = n - (R - 1)*COLS, off = Math.floor((COLS - last)/2);
    const free = (r, c) => r < R && c >= 0 && c < COLS && !cell[r][c] && (r < R - 1 || (c >= off && c < off + last)), put = (it, r, c) => { cell[r][c] = it; left.delete(it); };
    const cells = []; for (let r = 0; r < R; r++) for (let c = 0; c < COLS; c++) if (free(r, c)) cells.push([r, c]);
    const by = n => items.find(o => o.beach === beach && o.t.name.toLowerCase() === n);
    if (D6){ const nw = L.filter(it => it.pop >= 0).slice(0, COLS), c0 = Math.floor((COLS - nw.length)/2); nw.forEach((it, i) => put(it, 0, c0 + i)); }      // الواصلين الجداد جنب بعض بأول صف
    if (beach){ const old = L.filter(it => !it.spot && it.lv >= 3)[0], nw = L.filter(it => !it.spot && it.lv === 0 && !(it.t.near || []).length).pop(); if (old && nw && !GD){ put(old, 0, COLS - 2); put(nw, 0, COLS - 1); T0pair = [old, nw]; } }      // المقارنة: خيمة قديمة جنب جديدة عالطرف
    else if (D6) G.star = L.filter(it => it.lv >= 3)[0]; else { const st = L.filter(it => !it.spot && !(it.t.near || []).length && it.lv >= 3)[0]; if (st){ put(st, 0, 3); G.star = st; } }
    // الأصحاب جنب بعض بنفس الصف
    for (const it of L){ if (!left.has(it) || !(it.t.near || []).length) continue; const g = [it]; for (let i = 0; i < g.length; i++) for (const n of g[i].t.near || []){ const o = by(n); if (o && left.has(o) && !g.includes(o)) g.push(o); }
      if (g[0].spot && g.length > 2) g.splice(1, 0, g.shift());
      let ok = null; for (let r = R - 2; r >= 0 && !ok; r--) for (let c = 1; c + g.length < COLS && !ok; c++) if (g.every((_, k) => free(r, c + k))) ok = [r, c]; if (ok) g.forEach((o, k) => put(o, ok[0], ok[1] + k)); }
    // الأماكن الخاصة والخيام الجديدة عالأطراف
    const ed = cells.filter(([r, c]) => c === 0 || c === COLS - 1), edge = it => { const pool = (it.spot === 'slope' ? ed.filter(([r]) => r > 0 && r < 6) : it.spot ? ed : ed.slice().reverse()).filter(([r, c]) => free(r, c)); if (pool.length) put(it, pool[0][0], pool[0][1]); };
    for (const it of L) if (left.has(it) && it.spot) edge(it);
    if (!GD) for (const it of L) if (left.has(it) && it.lv === 0) edge(it);
    // الباقي: الأسماء الطويلة بالأعمدة اللي لافتتها أوسع
    const rest = [...left].sort((a, b) => nat(b) - nat(a)), fr = cells.filter(([r, c]) => free(r, c)), rim = c => GD ? c === 0 || c === COLS - 1 : !(c % 2), wide = fr.filter(([r, c]) => !rim(c)), slim = fr.filter(([r, c]) => rim(c));
    for (const it of rest){ const q = wide.length ? wide.shift() : slim.shift(); put(it, q[0], q[1]); }
    for (let r = 0; r < R; r++) for (let c = 0; c < COLS; c++){ const it = cell[r][c]; if (!it) continue; const u = (c - (COLS - 1)/2)*CELL, v = v0 + r*pv, p = gHit(u, v) || gAt(u, -8); const dh = H(p.x - caveD.x*.5, p.z - caveD.z*.5) - H(p.x + caveD.x*.5, p.z + caveD.z*.5);
      it.p = p; it.dv = v - gV(p.s === undefined ? -8 : p.s, p.y) - (!beach && dh > .3 ? .28*Math.cos(VE) : 0); it.deck = !beach && dh > .3; if (it.deck) p.y += .28; it.gy = p.y; it.rot = Math.atan2(caveD.x, caveD.z); it.sc = TS; it.row = r0 + r; it.col = c; it.tier = c % 2; }
    for (const R1 of cell){ const q = R1.filter(Boolean), m = q.reduce((a, it) => a + it.p.x*VD.x + it.p.y*VD.y + it.p.z*VD.z, 0)/Math.max(1, q.length); for (const it of q) it.dd = m - (it.p.x*VD.x + it.p.y*VD.y + it.p.z*VD.z); }      // لافتات الصف كلهن على نفس البعد عن الكاميرا
  };
  G.star = null; fill(B, rb, vb, pb, 0, true); fill(M, rm, top - pm*(rm - 1), pm, rb, false); G.v0 = vb; G.v1 = top; G.rows = rb + rm;
}
const deckG = mergeGeo([[new THREE.BoxGeometry(1.36, .12, 1.3).translate(0, -.08, 0), '#a87443'], [new THREE.BoxGeometry(1.36, .03, .1).translate(0, -.01, .5), '#c98d4e'], [new THREE.CylinderGeometry(.06, .07, 1.5, 5).translate(-.58, -.8, .56), '#8a5a30'], [new THREE.CylinderGeometry(.06, .07, 1.5, 5).translate(.58, -.8, .56), '#8a5a30']]);
function gridExtras(items, group){
  const D = items.filter(it => it.deck), o = new THREE.Object3D(), m = new THREE.InstancedMesh(deckG, guardMat, Math.max(1, D.length)); m.count = D.length; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m);
  D.forEach((it, i) => { o.position.copy(it.p); o.rotation.set(0, it.rot, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  for (const it of items){ if (!it.spot) continue; const sd = it.col < COLS/2 ? -1 : 1, q = it.p.clone().addScaledVector(caveX, sd*1.75), add = (geo, col, x, y, z) => { const k = new THREE.Mesh(geo, spotMat(col)); k.position.set(q.x + x, H(q.x, q.z) + y, q.z + z); k.castShadow = true; group.add(k); return k; };
    if (it.spot === 'palm' || it.spot === 'palms'){ const g = makePalm(3.1, .4).g; g.scale.setScalar(.8); g.position.copy(q).setY(H(q.x, q.z) - .1); g.rotation.y = -Math.atan2(caveX.z*sd, caveX.x*sd); group.add(g); }
    else if (it.spot === 'tree'){ add(new THREE.CylinderGeometry(.14, .22, 1.5, 6), 0x7a5232, 0, .7, 0); for (const [x, y, z, r] of [[0,1.9,0,.75],[.45,1.5,.2,.5],[-.45,1.55,-.1,.52]]) add(new THREE.IcosahedronGeometry(r, 1), y > 1.8 ? 0x5b9a3f : 0x47822f, x, y, z); }
    else if (it.spot === 'green') for (const [x, z, r] of [[0,0,.42],[.5,.4,.3],[-.3,.6,.26]]) add(new THREE.IcosahedronGeometry(r, 0), 0x5a9a3c, x, .12, z); }
  // اللي كان واقف محل الصفوف (شجيرات ونخيل وأعلام وخيمة الترحيب) بينشال
  hero.visible = false; flags.forEach((f, i) => { if (i) f.g.visible = false; });
  const bs = scene.userData.bush; if (bs && !bs.userData.cut){ bs.userData.cut = 1; const mt = new THREE.Matrix4(), p = new V3(), z = new THREE.Matrix4().makeScale(1e-4, 1e-4, 1e-4); for (let i = 0; i < bs.count; i++){ bs.getMatrixAt(i, mt); p.setFromMatrixPosition(mt); if (inGrid(p)) bs.setMatrixAt(i, z); } bs.instanceMatrix.needsUpdate = true; }
}
/* لافتة بيضا ناصعة ونص أسود عريض. العرض الأقصى حسب العمود، والاسم الطويل كثير بينضغط شوي بالعرض بدل ما ينقصّ */
const SGH = D6 ? 34.8 : GD ? 37 : 40, SFS = GD ? 26 : 28, SPAD = GD ? 9 : 11, signCtx = document.createElement('canvas').getContext('2d'), signFont = fs => `700 ${fs}px "Readex Pro", "Segoe UI", system-ui, sans-serif`;
function signW(name){ signCtx.font = signFont(100); return signCtx.measureText('\u2066' + name + '\u2069').width/100*SFS + SPAD*2; }
function signTex(name, w){
  const K = 2, c = document.createElement('canvas'); c.width = Math.ceil(w*K); c.height = SGH*K; const x = c.getContext('2d'), nat = signW(name) - SPAD*2, k = Math.min(1, (w - SPAD*2)/nat);
  rr(x, 1, 1, c.width - 2, c.height - 2, 7*K); x.fillStyle = '#FFFFFF'; x.fill(); x.lineWidth = 2*K; x.strokeStyle = '#111111'; x.stroke();
  x.translate(c.width/2, c.height/2 + SFS*K*.05); x.scale(k, 1); x.font = signFont(SFS*K); x.direction = 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#111111'; x.fillText('\u2066' + name + '\u2069', 0, 0);
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.anisotropy = 4; return {t, aspect:c.width/c.height, w, k};
}
// كاميرا مرور الصفوف: عدسة طويلة من نفس زاوية الشبكة، بتطلع من أول صف عالشط لآخر صف عالجبل
const SFOV = 13, SDIST = 1920/(2*Math.tan(SFOV*Math.PI/360)*KP), ZT = 462, ZB = 1428;
const sweepV = x => { const a = G.v0 + (1345 - 960)/KP, b = G.v1 - (960 - 700)/KP; if (GD){ const u = clamp((x - SW[0] - .1)/(SW[1] - SW[0] - .2)), k = 1/.7, A0 = G.v1 - (960 - 975)/KP, B0 = G.v0 - (960 - 1075)/KP; return lerp(A0, B0, u < .3 ? k*u*u/.6 : u > .7 ? 1 - k*(1 - u)*(1 - u)/.6 : k*(u - .15)); }      // اليوم الخامس: من فوق الجبل لتحت الشط
  const u = clamp((x - SW[0] - 1.0)/(SW[1] - SW[0] - 2.15)), e = u < .12 ? u*u/.24 : u > .88 ? .88 - (1 - u)*(1 - u)/.24 : u - .06; return lerp(a, b, e/.88); };
const ZJ = {newB:{k:1.32, z:98, y:.6}, newM:{k:1.75, z:150, y:.6}}, newOf = m => T.items.filter(it => it.pop >= 0 && it.beach === (m === 'newB'));
function newCam(m, x, p, l){ const L = newOf(m), q = ZJ[m], a = m === 'newB' ? NJ[0] : NJ[1]; l.set(0, 0, 0); if (!L.length) l.copy(gAt(0, 12)); else { for (const it of L) l.add(it.p); l.divideScalar(L.length); } l.addScaledVector(VU, q.y + .25 - .16*(x - a)); p.copy(l).addScaledVector(VD, SDIST*KP/q.z*(1 - .012*(x - a))); }
function sweepCam(x, p, l){ l.set(PC.x, 0, PC.z).addScaledVector(VU, sweepV(x)).addScaledVector(VD, 12); p.copy(l).addScaledVector(VD, SDIST); }
const shotOf = x => x >= SW[0] && x < SW[1] ? 'rows' : D6 && x >= NJ[0] && x < NJ[2] ? (x < NJ[1] ? 'newB' : 'newM') : !GD && x >= SW[1] && x < 16.56 ? 'pair' : null;
const leadGeo = new THREE.BufferGeometry(); leadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(1200*6), 3));
const leads = new THREE.LineSegments(leadGeo, new THREE.LineBasicMaterial({color:0xffffff, transparent:true, opacity:.9, depthTest:false, depthWrite:false, fog:false})); leads.frustumCulled = false; leads.renderOrder = 4; leads.visible = false; scene.add(leads);
const stableNames = () => duelDay(), _pl = new V3(), _pp = new V3();
// مكان لافتة كل خيمة عالشاشة (1080×1920) حسب مصفوفة الكاميرا
const anchor = (it, mode, o) => { o.set(it.p.x, it.p.y + (mode === 'pair' ? 1.0 : .84), it.p.z); return mode === 'pair' ? o : o.addScaledVector(VU, it.dv || 0).addScaledVector(VD, it.dd || 0); };
function signRect(it, w, inv, f, mode){
  anchor(it, mode, _pl).applyMatrix4(inv); const z = -_pl.z; if (z < .5) return null;
  const nj = ZJ[mode], k = nj ? nj.k : mode === 'pair' ? 1.5 : 1, x = 540 + _pl.x*f/z, y = 960 - _pl.y*f/z, W = w*k, Hh2 = SGH*k, cy = y - 9 - Hh2/2 - (mode === 'pair' ? 0 : it.tier*(SGH + (D6 ? .2 : GD ? .5 : 3))*(nj ? k*1.06 : 1)), cx = clamp(x, 9 + W/2, 1071 - W/2);
  return {x, y, z, cx, cy, W, H:Hh2, a:nj || mode === 'pair' ? 1 : Math.min(sm(ZT - 6, ZT + 24, cy - Hh2/2), 1 - sm(ZB - 24, ZB + 6, cy + Hh2/2))};
}
function layoutStable(){
  camera.updateMatrixWorld(); _up.setFromMatrixColumn(camera.matrixWorld, 1); _rt.setFromMatrixColumn(camera.matrixWorld, 0);
  const f = 1920/(2*Math.tan(camera.fov*Math.PI/360)), mode = shotOf(t), L = leadGeo.attributes.position; let n = 0;
  for (const l of T.labels){
    const u = l.userData, it = u.it, q = mode && (D6 ? (mode === 'rows' ? it.pop < 0 : it.pop >= 0 && it.beach === (mode === 'newB')) : mode === 'rows' || (T0pair || []).includes(it)) ? signRect(it, u.w, camera.matrixWorldInverse, f, mode) : null;
    u.a = q ? q.a : 0; l.visible = u.a > .02; l.material.opacity = u.a; if (!l.visible) continue;
    anchor(it, mode, _pp); u.z = q.z;
    l.position.copy(_pp).addScaledVector(_rt, (q.cx - q.x)*q.z/f).addScaledVector(_up, (q.y - q.cy)*q.z/f); const h = q.H*q.z/f; l.scale.set(h*u.aspect, h, 1);
    if (u.a > .5 && mode === 'rows'){ const j = n*2; n++; L.setXYZ(j, _pp.x, _pp.y, _pp.z); _pl.copy(_pp).addScaledVector(_up, (q.y - q.cy - q.H/2)*q.z/f); L.setXYZ(j + 1, _pl.x, _pl.y, _pl.z); }
  }
  leads.visible = n > 0; leadGeo.setDrawRange(0, n*2); L.needsUpdate = true;
}
// الفحص الإلزامي قبل التصدير: كل يوزر بالملف إله خيمة ولافتة، واللافتة بتبيّن كاملة وبدون تداخل
function checkNames(){
  if (!T || !duelDay()) return null;
  const all = data.travelers.map(x => x.name), cam = new THREE.PerspectiveCamera(SFOV, 9/16, .3, 4000), f = 1920/(2*Math.tan(SFOV*Math.PI/360)), time = T.labels.map(() => 0), P = new V3(), L = new V3(); let over = 0, clip = 0; const bad = [];
  for (let i = Math.ceil(SW[0]*30); i < SW[1]*30; i++){ sweepCam(i/30, P, L); cam.position.copy(P); cam.lookAt(L); cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse, R = [];
    T.labels.forEach((l, k) => { if (D6 && l.userData.it.pop >= 0) return; const q = signRect(l.userData.it, l.userData.w, inv, f, 'rows'); if (!q || q.a < .05) return; if (q.a > .9) time[k] += 1/30; if (q.cx - q.W/2 < 4 || q.cx + q.W/2 > 1076) clip++; R.push([q.cx - q.W/2, q.cx + q.W/2, q.cy - q.H/2, q.cy + q.H/2, l.userData.it.row, l.userData.it.col]); });
    if (i % 5 === 0) for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) if (R[a][0] < R[b][1] && R[b][0] < R[a][1] && R[a][2] < R[b][3] && R[b][2] < R[a][3]){ over++; if (bad.length < 12) bad.push([i, R[a], R[b]].map(String)); } }
  if (D6) for (const m of ['newB', 'newM']) for (let i = Math.ceil((m === 'newB' ? NJ[0] : NJ[1])*30); i < (m === 'newB' ? NJ[1] : NJ[2])*30; i++){ newCam(m, i/30, P, L); cam.fov = SFOV; cam.position.copy(P); cam.lookAt(L); cam.updateMatrixWorld(); const R = [];
    T.labels.forEach((l, k) => { const it = l.userData.it; if (it.pop < 0 || it.beach !== (m === 'newB')) return; const q = signRect(it, l.userData.w, cam.matrixWorldInverse, f, m); if (!q) return; time[k] += 1/30; if (q.cx - q.W/2 < 4 || q.cx + q.W/2 > 1076 || q.cy < 420 || q.cy > 1420) clip++; for (const a of R) if (a[0] < q.cx + q.W/2 && q.cx - q.W/2 < a[1] && a[2] < q.cy + q.H/2 && q.cy - q.H/2 < a[3]) over++; R.push([q.cx - q.W/2, q.cx + q.W/2, q.cy - q.H/2, q.cy + q.H/2]); }); }
  const uniq = a => new Set(a).size, tents = T.items.filter(it => it.row != null && it.p).map(it => it.t.name), vis = T.labels.filter((l, k) => time[k] >= 1.2).map(l => l.userData.it.t.name);
  const r = {totalInJSON:all.length, totalRenderedTents:uniq(tents), totalVisibleLabels:uniq(vis), overlaps:over, bad, clipped:clip, minSeconds:+Math.min(...time).toFixed(2), rows:G.rows, squeezed:+Math.min(...T.labels.map(l => l.userData.sq)).toFixed(2), missingInScene:all.filter(n => !tents.includes(n)), missingInList:all.filter(n => !vis.includes(n))};
  r.totalRenderedInScene = r.totalRenderedTents; r.totalShownInList = r.totalVisibleLabels; r.ok = r.totalInJSON === r.totalRenderedTents && r.totalRenderedTents === r.totalVisibleLabels && uniq(all) === all.length && !over && !clip;
  console.log(`فحص اليوزرات: totalInJSON = ${r.totalInJSON} | totalRenderedTents = ${r.totalRenderedTents} | totalVisibleLabels = ${r.totalVisibleLabels} → ${r.ok ? 'متطابق ✅' : 'مش متطابق ❌'}`, r); return r;
}

/* ================= العدّاد الذهبي العائم ================= */
const gold3 = new THREE.Group(); gold3.visible = false; scene.add(gold3);
{ const c = document.createElement('canvas'); c.width = 1024; c.height = 460; const tx = new THREE.CanvasTexture(c), bk = document.createElement('canvas'); bk.width = 1024; bk.height = 460; const tb = new THREE.CanvasTexture(bk); tx.minFilter = tb.minFilter = THREE.LinearFilter; tx.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(1, 460/1024); for (let i = 0; i < 18; i++){ const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map:i < 17 ? tb : tx, transparent:true, alphaTest:.02, depthTest:false, depthWrite:false, fog:false, color:i < 17 ? new THREE.Color().setHSL(.085, .85, .2 + .012*i) : 0xffffff})); m.position.z = i*.0052; m.renderOrder = 20 + i; gold3.add(m); }
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWW, color:0xffb63a, transparent:true, opacity:.5, blending:THREE.AdditiveBlending, depthTest:false, depthWrite:false, fog:false})); gl.scale.set(1.25, .7, 1); gl.position.z = -.05; gl.renderOrder = 19; gold3.add(gl);
  gold3.userData = {n:-1, draw(n){ for (const [cv, front] of [[c, 1], [bk, 0]]){ const x = cv.getContext('2d'); x.clearRect(0, 0, 1024, 460); x.font = '700 400px "Readex Pro", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'ltr';
      if (front){ const g = x.createLinearGradient(0, 60, 0, 400); g.addColorStop(0, '#fff6c8'); g.addColorStop(.35, '#ffd65a'); g.addColorStop(.52, '#f2a91c'); g.addColorStop(.7, '#ffd76a'); g.addColorStop(1, '#d98a12'); x.fillStyle = g; x.fillText(n, 512, 245); x.lineWidth = 6; x.strokeStyle = '#fff3c0'; x.strokeText(n, 512, 245); } else { x.fillStyle = '#fff'; x.fillText(n, 512, 245); x.lineWidth = 10; x.strokeStyle = '#fff'; x.strokeText(n, 512, 245); } }
    tx.needsUpdate = tb.needsUpdate = true; }}; }
function updateGold(t, n){
  const on = duelDay() && !D6 && t < (GD ? 1.95 : SW[0]); gold3.visible = on; if (!on) return; const u = gold3.userData; if (u.n !== n){ u.n = n; u.draw(String(n)); }
  const d = 30, hp2 = d*Math.tan(camera.fov*Math.PI/360), e = easeBack(clamp((t - .02)/.36))*(GD ? 1 - sm(1.72, 1.95, t) : 1), w = hp2*2*9/16*.86*Math.max(.01, e); camera.updateMatrixWorld();
  gold3.position.set(0, hp2*(1 - 2*.245) + Math.sin(t*2.2)*.12, -d).applyMatrix4(camera.matrixWorld); gold3.quaternion.copy(camera.quaternion); gold3.rotateY(-.42 + .55*sm(0, 3.4, t)); gold3.rotateX(.1 + .03*Math.sin(t*1.7)); gold3.scale.setScalar(w);
}

/* ================= زجاجة الرسالة المختومة ================= */
const GT5 = [1.85];
const BOT = D6 ? [1e4, 1e4 + 9] : GD ? [15.82, 17.95] : [30.72, 35.5], bottle = new THREE.Group(), BA = HERO_A + .82; bottle.visible = false; scene.add(bottle);
const botP = bp(BA, .945), botO = new V3(Math.cos(BA), 0, Math.sin(BA)), botT = new V3(-Math.sin(BA), 0, Math.cos(BA)); botP.y = Math.max(botP.y, 0) + .3;
{ const M = (c, e, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color:c, emissive:c, emissiveIntensity:e, roughness:.7}, o)), b = new THREE.Group(); bottle.add(b);
  const prof = [[0,0],[.3,0],[.36,.05],[.37,.2],[.37,.98],[.33,1.12],[.2,1.28],[.13,1.4],[.125,1.66],[.165,1.68],[.165,1.76],[.12,1.77]].map(([x, y]) => new THREE.Vector2(x, y));
  const paper = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .86, 18), M(0xf5dfae, .55)); paper.position.y = .58; paper.rotation.z = .1; b.add(paper);
  const pe = new THREE.Mesh(new THREE.TorusGeometry(.1, .022, 6, 18), M(0xc9a566, .35)); pe.rotation.x = Math.PI/2; pe.position.set(-.04, 1.01, 0); b.add(pe);
  const rib = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .11, 18), M(0xd8352a, .5)); rib.position.y = .58; rib.rotation.z = .1; b.add(rib);
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), new THREE.MeshPhongMaterial({color:0x9fe8d6, emissive:0x2c6f62, transparent:true, opacity:.36, shininess:140, specular:0xffffff, side:THREE.DoubleSide, depthWrite:false})); b.add(glass);
  for (const [x, w, o] of [[-.24, .05, .75], [.2, .03, .4]]){ const g = new THREE.Mesh(new THREE.PlaneGeometry(w, .72), new THREE.MeshBasicMaterial({color:0xffffff, transparent:true, opacity:o, depthWrite:false, side:THREE.DoubleSide})); g.position.set(x, .6, .3); b.add(g); }
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(.125, .11, .26, 12), M(0xa9743c, .3)); const lid = new THREE.Group(); b.add(lid); cork.position.y = 1.82; lid.add(cork);
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(.15, .175, .2, 14), M(0xc4231c, .55, {roughness:.35})); wax.position.y = 1.88; lid.add(wax); for (let i = 0; i < 5; i++){ const d = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), wax.material); d.scale.y = 2.1 + (i % 3)*.6; d.position.set(Math.cos(i*1.26)*.16, 1.74, Math.sin(i*1.26)*.16); lid.add(d); }
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .05, 16), M(0xffc94d, .8, {metalness:.4, roughness:.3})); seal.rotation.x = Math.PI/2; seal.position.set(0, .58, .37); b.add(seal);
  b.traverse(o => { if (o.isMesh && o !== glass) o.castShadow = true; }); b.position.y = -.75; const rig = new THREE.Group(); rig.add(b); bottle.add(rig);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWW, color:0xffc040, transparent:true, opacity:.6, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})), core = halo.clone(); core.material = halo.material.clone(); core.material.color.set(0xfff0b0); bottle.add(halo, core);
  const N = 40, sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N*3), 3)); const dust = new THREE.Points(sg, new THREE.PointsMaterial({map:GLOWW, color:0xffdc80, size:.2, transparent:true, opacity:.95, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); dust.frustumCulled = false; bottle.add(dust);
  const light = new THREE.PointLight(0xffc050, 0, 9, 2); light.position.set(0, 1.4, 0); bottle.add(light);
  // الرسالة اللي جواها
  const ray = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWW, color:0xffd064, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); ray.position.y = 2.6; bottle.add(ray);
  const note = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.7, 14, 1), new THREE.MeshBasicMaterial({transparent:true, side:THREE.DoubleSide, fog:false})); note.visible = false; note.renderOrder = 8; bottle.add(note);
  const ink = () => canTex(1024, 645, (x, w, h) => { const g = x.createRadialGradient(w/2, h/2, 40, w/2, h/2, w*.6); g.addColorStop(0, '#fff0c4'); g.addColorStop(.7, '#f3d08c'); g.addColorStop(1, '#b67a36'); x.fillStyle = g; x.fillRect(8, 18, w - 16, h - 36); x.lineWidth = 8; x.strokeStyle = '#7d4a1a'; x.strokeRect(36, 46, w - 72, h - 92); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillStyle = '#a3170f'; x.font = '700 190px "El Messiri", serif'; x.fillText('إنذار رسمي', w/2, h*.42); x.fillStyle = '#4a2609'; x.font = '700 92px "El Messiri", serif'; x.fillText('العاصفة ' + stormIn(DEFAULT.daysLeft), w/2, h*.74); });
  bottle.userData = {rig, halo, core, dust, light, N, lid, ray, note, ink}; }
function updateBottle(t, wall){
  const on = duelDay() && !!data.messageBottleFound && t > BOT[0] - .05 && t < BOT[1], u = bottle.userData; bottle.visible = on; u.light.intensity = on ? .9 + .25*Math.sin(wall*3) : 0; if (!on) return;
  const e = GD ? 1 : sm(BOT[0] - .2, BOT[0] + 1.35, t), f = 1 - e, g = .8 + .2*Math.sin(wall*3.2), op = GD && data.messageBottleOpened ? sm(16.05, 16.4, t) : 0, k = GD ? .5 + .9*op : .55 + .45*sm(31.8, 33.3, t);
  if (GD){ const q = clamp((t - 16.05)/.75); u.lid.visible = q < 1; u.lid.position.set(q*1.1, q*2.6 - q*q*1.3, q*.5); u.lid.rotation.z = -q*5; u.ray.material.opacity = .5*op*g; u.ray.scale.set(2.2, 7*op + .01, 1); u.light.intensity += 1.6*op;
    const n = sm(16.3, 16.85, t), w = sm(16.55, 16.95, t); u.note.visible = n > 0; if (n > 0 && !u.note.material.map){ u.note.material.map = u.ink(); u.note.material.needsUpdate = true; } u.note.position.set(0, .6 + 1.25*n + .04*Math.sin(wall*2), 0).addScaledVector(botO, .5*n); u.note.quaternion.copy(camera.quaternion); u.note.scale.set((.12 + .88*w)*(.4 + .6*n)*.8, (.4 + .6*n)*.8, 1); }
  bottle.position.copy(botP).addScaledVector(botO, f*4.2).addScaledVector(botT, -f*1.2); bottle.position.y += -.12*f + Math.sin(wall*2.6)*.16*f;
  u.rig.rotation.set(0, Math.atan2(botO.x, botO.z), 0); u.rig.rotateZ((GD ? .55 : 1.0) + .5*f*Math.sin(wall*2)); u.rig.rotateY(.25*Math.sin(wall*1.4)*f); u.rig.scale.setScalar(1.15);
  u.halo.scale.setScalar((4.4 + k)*g); u.halo.material.opacity = .3*k; u.core.scale.setScalar(1.8*g); u.core.material.opacity = .16*k;
  const a = u.dust.geometry.attributes.position; for (let i = 0; i < u.N; i++){ const ph = (wall*(.25 + (i % 5)*.04) + i*.377) % 1, r = .35 + (i % 7)*.16, q = i*2.4 + wall*.4; a.setXYZ(i, Math.cos(q)*r, -.1 + ph*2.2, Math.sin(q)*r); } a.needsUpdate = true;
}

/* ================= الكاميرا ================= */
const up = (v, y) => v.clone().setY(v.y + y);
const hpx = (o, t2, y) => up(hp.clone().addScaledVector(ho, o).addScaledVector(ht, t2), y);
const mdir = new V3(Math.cos(HERO_A - .9), 0, Math.sin(HERO_A - .9));
const KEYS = [
  {t:0,    p:new V3(-30, 70, 160),                           l:new V3(0, 17, 0)},          // لقطة جوية واسعة
  {t:2.46, p:hpx(24, 6, 9),                                  l:up(hp, -1.5)},              // نزول نحو الخيمة
  {t:4.34, p:hpx(10.5, -.4, 3),                              l:hpx(0, -.9, .1)},             // الخيمة المضيئة + اسمك؟
  {t:6.23, p:hpx(1.5, -7, 2.4),                              l:hpx(30, 0, 4)},             // النظر للبحر: العاصفة جاية
  {t:8.72, p:bp(HERO_A + .55, 1.25, 7),                      l:bp(HERO_A - .25, .86, 0)},  // الشط
  {t:9.89, p:bp(HERO_A - .4, 1.42, 8.5),                     l:bp(HERO_A - .95, .8, 1)},   // على طول الشط
  {t:10.99, p:new V3(PC.x + mdir.x*24, 21, PC.z + mdir.z*24), l:new V3(PC.x, 7.5, PC.z)},   // الجبل
  {t:17,   p:new V3(55, 47, 107),                            l:new V3(0, -3, 0)}           // الجزيرة كاملة
];
function scaleKeys(d){ return KEYS.map(k => ({t:k.t * d / 17, p:k.p, l:k.l})); }
let keys = scaleKeys(17);
/* سيناريو اليوم 2 وطالع (15.5 ثانية، وبيتمدد مع duration):
   0–3 لقطة جوية والخيام بتنوّر ← 3–6 زوم ناعم جنب خيام أحدث المسافرين ← 6–10 رافعة لفوق والنظر للأفق والسما بتغمق ← 10–15.5 الجزيرة كاملة مع الأماكن الفاضية */
function dailyKeys(){
  const K = [], add = (t, p, l) => K.push({t:rt(t), p, l});
  add(0,   new V3(-34, 78, 168), new V3(0, -12, 0));   // الجزيرة فوق النص، مش وراه
  add(2.7, new V3(-16, 46, 96),  new V3(0, -8, 0));
  const F = T ? T.items.filter(it => it.feat != null) : [];
  const fb = F.filter(it => it.beach), fm = F.filter(it => !it.beach);
  const cen = a => a.reduce((s, it) => s.add(it.p), new V3()).divideScalar(a.length);
  const spread = (a, c) => a.reduce((m, it) => Math.max(m, it.p.distanceTo(c)), 0);
  // الشط: الكاميرا واقفة عند أول صف الخيام وبتطّلع على طوله، فالأسماء بتصف ورا بعض (القريب كبير والبعيد أصغر)، وبتمشي معه شوي
  const an = fb.map(it => Math.atan2(it.p.z, it.p.x)).sort((a, b) => a - b), a0 = an[0], a1 = an[an.length - 1];
  const beachPts = () => bigDay() ? [[bp(a0 - .33, 1.34, 8.6), bp(a1 - .24, .79, -3.6)], [bp(a0 - .29, 1.31, 8), bp(a1 - .18, .79, -3.4)]] : caveDay() ? [[bp(a0 - .3, 1.2, 7), bp(a1 - .2, .83, -.6)], [bp(a0 - .26, 1.2, 6.5), bp(a1 - .15, .83, -.5)]] : [[bp(a0 - .32, 1.0, 6.4), bp(a1 + .05, .85, 1.3)],
                          [bp(a0 - .12, 1.03, 5.6), bp(a1 + .18, .84, 1.3)]];
  // الجبل: من جهة الشط (فالكاميرا بتطلع عالمنحدر بدل ما تقطع الجبل)، فوق الخيام وبتلف حواليها شوي
  const mountPts = () => {
    const c = cen(fm), side = fb.length ? bp(a1, .85).sub(c).setY(0).normalize() : mdir.clone();
    const a = Math.atan2(side.z, side.x), sp = spread(fm, c), R = (10.5 + sp*2.1)*(bigDay() ? 1.42 : 1), y = c.y + 7.5 + sp*.5, dy = bigDay() ? -1.9 : .8;   // كل خيام الجبل المعروضة جوّا الكادر
    const at = da => new V3(c.x + Math.cos(a + da)*R, y, c.z + Math.sin(a + da)*R);
    return [[at(-.22), up(c, dy)], [at(.22), up(c, dy)]];
  };
  let pts;
  if (fb.length && fm.length){ const b = beachPts(), m = mountPts(); pts = [[3.1, ...b[0]], [4.4, ...b[1]], [5.25, ...m[0]], [6.2, ...m[1]]]; }
  else if (fb.length){ const b = beachPts(); pts = [[3.1, ...b[0]], [6.0, ...b[1]]]; }
  else if (fm.length){ const m = mountPts(); pts = [[3.1, ...m[0]], [6.0, ...m[1]]]; }
  else pts = [[3.6, hpx(10.5, -.4, 3), hpx(0, -.9, .1)], [6.0, hpx(8, 1.5, 3.4), hpx(0, -.9, .3)]];
  if (duelDay()){
    const A = (t, p, l, c) => K.push({t, p, l, cut:!!c}), w = (R, y, s = .1) => new V3(chestO.x*R, y, chestO.z*R).addScaledVector(chestT, R*s), D = T && T.duel; K.length = 0;
    const F = (f) => { K[K.length - 1].f = f; };
    // ١) الهوك: الجزيرة كاملة والعدّاد الذهبي فوقها
    const hk = (R, y, s) => new V3(PC.x, 0, PC.z).addScaledVector(caveD, R).addScaledVector(caveX, s).setY(y);
    if (D6){
      A(0, hk(98, 52, 12), hk(0, 13, 0)); A(5.25, hk(84, 44, 3), hk(0, 13, 0));
      A(5.25, hk(80, 8, 7), hk(0, 19, 0), 1); A(7.9, hk(74, 7, 3), hk(0, 19, 0));
      A(7.9, gAt(33, 27).setY(15), gAt(13, 6).setY(2), 1); A(13.0, gAt(24, 31).setY(12), gAt(9, 6).setY(2.5));
      A(13.0, gAt(-27, 30).setY(9), gAt(-11, 6).setY(3), 1); A(SW[0], gAt(-20, 33).setY(7.5), gAt(-7, 6).setY(4));
      A(SW[0], hk(80, 60, 0), hk(0, 0, 0), 1); F(SFOV); A(SW[1], hk(80, 60, 0), hk(0, 0, 0));
      A(SW[1], hk(92, 50, -16), hk(0, 5, 0), 1); A(30.0, hk(80, 43, -5), hk(0, 5, 0));
      A(30.0, hk(74, 30, 17), hk(0, 6, 0), 1); A(34, hk(66, 27, 9), hk(0, 6, 0));
      A(34, hk(88, 46, 8), hk(0, 0, 0), 1); A(NJ[0], hk(80, 42, 3), hk(0, 0, 0));
      A(NJ[0], hk(80, 60, 0), hk(0, 0, 0), 1); A(NJ[2], hk(80, 60, 0), hk(0, 0, 0));
      A(NJ[2], hk(98, 21, -4), hk(0, 14, 0), 1); A(data.duration, hk(86, 18, 2), hk(0, 14, 0));
      K.tension = .5; return K;
    }
    if (GD){
      const v5 = (s, R, y, u) => gAt(u, s).addScaledVector(caveD, R).setY(y), sb5 = (a, s, y) => bp(HERO_A + a, s, y), bt5 = (o, s, y) => botP.clone().addScaledVector(botO, o).addScaledVector(botT, s).setY(y), st5 = G.star;
      // الهوك: الجزيرة تحت الغيوم السودا
      A(0, hk(88, 34, 10), hk(0, 5, 0)); A(GT5[0], hk(66, 25, 3), hk(0, 6, 0)); A(4.05, hk(62, 23, 0), hk(0, 6, 0)); A(4.05, hk(74, 17, -12), hk(0, 13, 0), 1); A(7.62, hk(66, 15, -5), hk(0, 13, 0));
      // الطوب والحديد وهم بيركبوا على خيمة بالجبل
      if (st5){ T.star = st5; const tb = (out, side, y) => st5.p.clone().addScaledVector(caveD, out).addScaledVector(caveX, side).setY(st5.p.y + y); A(7.62, tb(5.0, 1.7, 1.9), up(st5.p, .5), 1); A(SW[0], tb(4.1, .2, 1.6), up(st5.p, .42)); } else A(7.62, hk(60, 30, 0), hk(0, 4, 0), 1);
      A(SW[0], hk(80, 60, 0), hk(0, 0, 0), 1); F(SFOV); A(SW[1], hk(80, 60, 0), hk(0, 0, 0));
      // حاجز الموج
      A(SW[1], sb5(.33, 1.2, 2.6), sb5(-.12, .94, 1.0), 1); A(BOT[0], sb5(.18, 1.18, 2.4), sb5(-.2, .94, 1.0));
      A(BOT[0], bt5(6.6, .9, 2.5), bt5(0, 0, 1.0), 1); A(BOT[1], bt5(5.7, .2, 2.4), bt5(0, 0, 1.35));
      // العاصفة قرّبت
      A(BOT[1], hk(70, 9, 13), hk(0, 15, 0), 1); A(19.88, hk(61, 7, 8), hk(0, 15, 0));
      A(19.88, hk(80, 44, 8), hk(2, 0, 0), 1); A(22.12, hk(66, 36, 4), hk(2, 0, 0));
      A(22.12, hk(74, 20, -10), hk(0, 13, 0), 1); A(23.86, hk(70, 19, -6), hk(0, 13, 0));
      const dp = gAt(15.4, 13.5), dq = (out, side, y) => dp.clone().addScaledVector(caveD, out).addScaledVector(caveX, side).setY(dp.y + y);
      A(23.86, dq(6.2, 1.6, 1.7), dq(0, 0, .75), 1); A(26.92, dq(5.4, -1.2, 1.6), dq(0, 0, .8));
      A(26.92, hk(84, 44, -8), hk(2, 0, 0), 1); A(30.12, hk(76, 40, -3), hk(2, 0, 0));
      A(30.12, hk(76, 16, 12), hk(0, 13, 0), 1); A(34, hk(66, 14, 6), hk(0, 13, 0));
      A(34, dq(7.4, 1.9, 1.35), dq(0, 0, 1.15), 1); A(37, dq(6.5, .2, 1.2), dq(0, 0, 1.25)); A(CARD_AT, dq(6.9, -.15, 1.3), dq(0, 0, 1.6));
      A(CARD_AT, hk(86, 46, -8), hk(4, -8, 0), 1); A(data.duration, hk(80, 44, -2), hk(4, -8, 0));
      K.tension = .5; return K;
    }
    A(0, hk(92, 47, 9), hk(6, -2, 0)); A(SW[0], hk(82, 43, 2), hk(6, -2, 0));
    // ٢) صفوف الشط وبعدين صفوف الجبل (الحركة الدقيقة بـ sweepCam)
    A(SW[0], hk(80, 60, 0), hk(0, 0, 0), 1); F(SFOV); A(SW[1], hk(80, 60, 0), hk(0, 0, 0));
    // ٣) خيمة من اليوم الأول جنب خيمة جديدة عالطرف
    const pr = T0pair; if (pr){ const c = pr[0].p.clone().add(pr[1].p).multiplyScalar(.5), q = (o, s, y) => c.clone().addScaledVector(caveD, o).addScaledVector(caveX, s).setY(c.y + y); A(SW[1], q(7.4, -1.6, 2.7), q(0, 0, .45), 1); A(16.56, q(6.7, .8, 2.3), q(0, 0, .45)); }
    // ٤) الكل مفكّر الجبل أأمن
    A(16.56, hk(84, 46, -14), hk(4, 0, 0), 1); A(19.6, hk(78, 44, -9), hk(4, 0, 0));
    const st = G.star; if (T) T.star = st || null;
    if (st){ const tb = (out, side, y) => st.p.clone().addScaledVector(caveD, out).addScaledVector(caveX, side).setY(st.p.y + y); A(19.6, tb(7.2, 2.4, 2.6), up(st.p, .5), 1); A(22, tb(6, -.6, 2.1), up(st.p, .55)); }
    const pk = D ? D.peak : new V3(PC.x, H(PC.x, PC.z), PC.z), v = (R, y, s) => pk.clone().addScaledVector(caveD, R).addScaledVector(caveX, s).setY(pk.y + y);
    A(22, v(19, 4.4, 2.4), up(pk, 4.3), 1); A(24.55, v(16.5, 5, -1.6), up(pk, 4.5));
    const sb = (a, s, y) => bp(HERO_A + a, s, y); A(24.55, sb(.62, 1.42, 5), sb(-.04, .95, -.9), 1); A(27.15, sb(.36, 1.36, 4), sb(-.22, .95, -.7));
    // ٥) وقفة التركيز
    A(27.15, hk(80, 44, 4), hk(5, -1, 0), 1); A(29.25, hk(77, 43, 3), hk(5, -1, 0));
    // ٦) الصقر وبعدين زجاجة الرسالة
    A(29.25, v(15, 3.2, -4.5), up(pk, 5.2), 1); A(30.72, v(14, 3.6, -2), up(pk, 5.4));
    const bt = (o, s, y) => botP.clone().addScaledVector(botO, o).addScaledVector(botT, s).setY(y); A(30.72, bt(11, 2.8, 4.2), bt(1.2, 0, -.6), 1); A(32.6, bt(7.6, 1.4, 3.1), bt(0, 0, -.35)); A(35.5, bt(6.5, .4, 2.7), bt(0, 0, -.3));
    // ٦ب) ما فيه وقت!
    A(35.5, hk(62, 33, -10), hk(4, -1, 0), 1); A(CARD_AT, hk(50, 29, -5), hk(4, 0, 0));
    // ٧) بطاقة النهاية: الجزيرة وراها
    A(CARD_AT, hk(86, 46, -8), hk(4, -8, 0), 1); A(data.duration, hk(80, 44, -2), hk(4, -8, 0));
    K.tension = .5; return K;
  }
  if (supplyDay()){
    const cb = (out, side, y) => chestP.clone().addScaledVector(chestO, out).addScaledVector(chestT, side).setY(y);
    K.length = 1; add(.95, new V3(-12, 42, 104), new V3(0, -10, 0)); add(2.05, cb(8.6, 2.4, 3.3), up(chestP, -.1)); add(2.75, cb(6.9, 1.2, 2.6), up(chestP, 0));
    // نخلة بين الكاميرا وخيام الشط = بتنشال من هالحلقة، عشان ما تغطي اسم حدا
    if (fb.length){ const b = beachPts(), hide = (P, A, B) => { const d = B.clone().sub(A).setY(0), L = d.length(), u = P.clone().sub(A).setY(0).dot(d)/(L*L); return u > -.15 && u < 1.1 && P.clone().setY(0).distanceTo(A.clone().setY(0).addScaledVector(d, u)) < 10; };
      for (const pm of palms) pm.g.visible = !fb.some(it => hide(pm.g.position, b[0][0], it.p) || hide(pm.g.position, b[1][0], it.p)); }
    const q = pts.length === 4 ? [3.6, 4.95, 5.6, 6.7] : [3.7, 6.6]; pts.forEach(([, p, l], i) => add(q[i], p, l));
    if (pts.length === 4) K.splice(K.length - 2, 0, {t:rt(5.28), p:pts[1][1].clone().lerp(pts[2][1], .5).setY(19), l:pts[1][2].clone().lerp(pts[2][2], .55)});
    // التذكير: خيمة قوية (أقدم المسافرين) وهي صامدة بالريح
    const old = T ? T.items.filter(it => it.lv > 0) : [], sea = it => (it.p.x - PC.x)*caveD.x + (it.p.z - PC.z)*caveD.z, om = old.filter(it => !it.beach && !it.spot).sort((a, b) => (b.lv - a.lv) || (sea(b) - sea(a))), open = it => openSea(it, T.items), st = om.find(open) || om[0] || old[0] || (T && T.items[0]); if (T) T.star = null;
    if (st){ const o = st.beach ? new V3(Math.sin(st.rot), 0, Math.cos(st.rot)) : caveD, g = new V3(o.z, 0, -o.x), tb = (out, side, y) => st.p.clone().addScaledVector(o, out).addScaledVector(g, side).setY(st.p.y + y);
      add(7.6, tb(7.6, 2.4, 3.3), up(st.p, -.1)); add(9.3, tb(6.4, -.6, 2.7), up(st.p, -.05));
      add(9.95, tb(6.4, -.6, 2.7).lerp(cb(13, 2.6, 5), .5).setY(st.p.y + 2.5), st.p.clone().lerp(chestP, .45)); }
    // الصندوق: بيفتح، وبتطلع المواد، وبعدين على طول الشط والضو واصل لكل خيمة
    add(10.5, cb(8.2, 2.2, 3.3), up(chestP, .2)); add(11.6, cb(7.2, 1.2, 2.8), up(chestP, .5)); add(13.5, cb(7, .1, 2.9), up(chestP, .75));
    if (T && T.boost){ const b = beachPts(); add(14.35, b[0][0], b[0][1]); add(15.75, b[1][0].clone().lerp(b[1][1], .2).setY(7.2), b[1][1]); }
    // طلعة للجبل والبرق وراه، وبعدين الجزيرة كاملة
    const pk = fm.length ? cen(fm) : new V3(PC.x, H(PC.x, PC.z), PC.z), mv = (R, y, s) => new V3(pk.x, 0, pk.z).addScaledVector(caveD, R).addScaledVector(caveX, s).setY(pk.y + y);
    add(17, mv(27, 2.6, 3), up(pk, .4)); add(18.7, mv(20, 3.6, -1.2), up(pk, .5));
    const ct = chestP.clone().multiplyScalar(.35), w = (R, y) => new V3(chestO.x*R, y, chestO.z*R).addScaledVector(chestT, R*.1); add(20.2, w(62, 17), ct.clone().setY(-6)); add(22, w(76, 25), ct.clone().setY(-11));
    K.tension = .5; return K;
  }
  if (story()){
    if (caveDay()) K.splice(1, 1, {t:rt(2.35), p:new V3(-6, 25, 70), l:new V3(2, -9, 14)});   // قريبة كفاية تبيّن الطبقة الجديدة وهي بتنزل عالخيام
    const q = caveDay() ? [2.95, 4.15, 4.75, 5.85] : [3.0, 3.95, 4.65, 5.85]; pts.forEach(([, p, l], i) => add(pts.length === 4 ? q[i] : [3.1, 5.6][i], p, l));
    if (caveDay() && pts.length === 4) K.splice(K.length - 2, 0, {t:rt(4.45), p:pts[1][1].clone().lerp(pts[2][1], .5).setY(19), l:pts[1][2].clone().lerp(pts[2][2], .55)});   // فوق النخيل مش جوّاه
    if (caveDay()){
      const cb = (out, side, y) => chestP.clone().addScaledVector(chestO, out).addScaledVector(chestT, side).setY(y), cv = (out, side, y) => caveP.clone().addScaledVector(caveD, out).addScaledVector(caveX, side).setY(caveP.y + y);
      add(6.75, cb(8.8, 2.6, 3.4), up(chestP, .5)); add(7.7, cb(7, 1.2, 2.5), up(chestP, .35)); add(8.6, cb(6.6, .4, 2.6), up(chestP, .5)); add(9.6, cb(6.1, -.2, 2.6), up(chestP, .55));
      add(10.5, cb(5.5, -1.8, 7.2), trailP(.55).setY(1.2)); add(11.9, cv(13, 1.6, 3.6), up(caveP, .9)); add(13.2, cv(16.5, .6, 2.8), up(caveP, 1.9)); add(15.8, cv(21, -2, 2.9), up(caveP, 2.2));
      const ct = chestP.clone().multiplyScalar(.35), w = (R, y) => new V3(chestO.x*R, y, chestO.z*R).addScaledVector(chestT, R*.1);
      add(17.6, w(60, 17), ct.clone().setY(-6)); add(21, w(76, 25), ct.clone().setY(-11));
      K.tension = .5; return K;
    }
    // الصندوق: نزلة سريعة لعند الموج وبعدين تقريب بطيء
    const cb = (out, side, y) => chestP.clone().addScaledVector(chestO, out).addScaledVector(chestT, side).setY(y);
add(7.1, cb(12.5, 4.6, 4.4), chestP.clone().addScaledVector(chestO, 3.6).setY(-.4)); add(8.5, cb(7.4, 2.4, 2.8), up(chestP, -.25)); add(9.9, cb(4.9, 1, 2), up(chestP, 0));
    // خيمة من اليوم الأول وهي بتتقوّى
    const old = T ? T.items.filter(it => it.lv > 0) : [], ob = old.filter(it => it.beach), st = ob[ob.length - 1] || old[old.length - 1] || (T && T.items[0]);
    if (T) T.star = st;
    if (st){ const o = new V3(Math.sin(st.rot), 0, Math.cos(st.rot)), g = new V3(o.z, 0, -o.x), tb = (out, side, y) => st.p.clone().addScaledVector(o, out).addScaledVector(g, side).setY(st.p.y + y);
      add(10.45, tb(9.5, -2.5, 4.4), up(st.p, -.4)); add(11.1, tb(7.4, 2.2, 3.1), up(st.p, -.15)); add(12.4, tb(6.6, .8, 2.7), up(st.p, -.08)); add(13.8, tb(6.0, -1.2, 2.5), up(st.p, -.05)); }
    // الدعوة: الجزيرة كاملة والصندوق مضوي قدامها
    const w = (R, y) => new V3(chestO.x*R, y, chestO.z*R).addScaledVector(chestT, R*.12);
    const ct = chestP.clone().multiplyScalar(.35); add(15.5, w(60, 14), ct.clone().setY(-7)); add(19, w(76, 23), ct.clone().setY(-11));
    K.tension = .5; return K;
  }
  pts.forEach(([t, p, l]) => add(t, p, l));
  // التشويق: من البحر، الجزيرة بخيامها المضيئة قدامنا والسما وراها بتغمق، والكاميرا بتقرّب ببطء فوق الموج
  add(7.7, new V3(31, 9.5, 68), new V3(0, 9, 0));
  add(9.9, new V3(25, 8.5, 56), new V3(0, 10, 0));
  // الدعوة: فوق الشط والهياكل الفاضية جنب الخيام، وبعدين الجزيرة كاملة
  add(11.6, new V3(36, 27, 66),  new V3(3, 1, 10));
  add(15.5, new V3(56, 46, 104), new V3(0, -2, 0));
  K.tension = .55;   // حركة أنعم بدون ما تلف لبرّا بين اللقطات
  return K;
}
function rebuildKeys(){ for (const pm of palms) pm.g.visible = true; if (T) T.plan = null; keys = daily() ? dailyKeys() : scaleKeys(data.duration); }
function herm(K0, t, f, out){
  let K = K0;
  if (K0.some(k => k.cut)){ let a = 0, b = K0.length; for (let i = 0; i < K0.length; i++) if (K0[i].cut){ if (K0[i].t <= t) a = i; else { b = i; break; } } K = K0.slice(a, b); K.tension = K0.tension; }      // قَطع بين اللقطات
  const n = K.length;
  if (t <= K[0].t) return out.copy(K[0][f]);
  if (t >= K[n-1].t) return out.copy(K[n-1][f]);
  let i = 0; while (K[i+1].t < t) i++;
  const a = K[i], b = K[i+1], dt = b.t - a.t, u = (t - a.t) / dt, u2 = u*u, u3 = u2*u;
  const tan = j => (j <= 0 || j >= n-1) ? new V3() : K[j+1][f].clone().sub(K[j-1][f]).divideScalar(K[j+1].t - K[j-1].t);
  const ten = K.tension || 1, m0 = tan(i).multiplyScalar(ten), m1 = tan(i+1).multiplyScalar(ten);
  return out.copy(a[f]).multiplyScalar(2*u3 - 3*u2 + 1).addScaledVector(m0, (u3 - 2*u2 + u)*dt).addScaledVector(b[f], -2*u3 + 3*u2).addScaledVector(m1, (u3 - u2)*dt);
}
const cp = new V3(), cl = new V3();
function updateCamera(t, wall){
  const d = data.duration;
  herm(keys, Math.min(t, d), 'p', cp); herm(keys, Math.min(t, d), 'l', cl);
  let fv = 50; if (duelDay() && t >= SW[0] && t < SW[1]){ fv = SFOV; sweepCam(t, cp, cl); } if (D6 && t >= NJ[0] && t < NJ[2]){ fv = SFOV; newCam(shotOf(t), t, cp, cl); } if (camera.fov !== fv){ camera.fov = fv; camera.updateProjectionMatrix(); }
  if (t > d){ const tau = t - d, w = .035, ang = w*(tau - 1.6*(1 - Math.exp(-tau/1.6))); cp.applyAxisAngle(new V3(0,1,0), ang); }
  if (!stableNames()) cl.x += Math.sin(wall*.7)*.12, cl.y += Math.sin(wall*.9)*.08, cl.z += Math.cos(wall*.6)*.12;      // مع الأسماء الثابتة: ولا هزّة كاميرا
  const minY = Math.max(H(cp.x, cp.z), 0) + 1.2; if (cp.y < minY) cp.y = minY;
  camera.position.copy(cp); camera.lookAt(cl);
}

/* ================= التشغيل ================= */
let t = 0, playing = false, storm = 0, wall = 0, last = performance.now(), countdown = 0, cdTimer = null;
let flashAt = -1, nextFlash = 3, R = rng(99);
const scrub = $('scrub'), playBtn = $('play'), timeEl = $('time');
function restart(noCd){
  clearInterval(cdTimer); capIdx = -2; t = 0; playing = false; R = rng(99); nextFlash = wall + 1.6; stage.classList.remove('playing');
  SND.init(); SND.stop();
  const go = () => { t = 0; capIdx = -2; playing = true; stage.classList.add('playing'); playBtn.textContent = 'إعادة التشغيل من البداية'; SND.begin(); };
  if (!noCd && $('cd').checked){
    countdown = 3; playBtn.textContent = `يبدأ بعد ${countdown}…`;
    cdTimer = setInterval(() => { countdown--; if (countdown <= 0){ clearInterval(cdTimer); go(); } else playBtn.textContent = `يبدأ بعد ${countdown}…`; }, 1000);
  } else go();
}
let waveT = 0;
const tmpC = new THREE.Color();
let blueK = 0;   // 0 = غروب دافي، 1 = أزرق داكن
const mixC = (out, k, s) => out.copy(PAL.calm[k]).lerp(PAL.blue[k], blueK).lerp(PAL.storm[k], s);
const mixN = (k, s) => lerp(lerp(PAL.calm[k], PAL.blue[k], blueK), PAL.storm[k], s);
const sunH = new V3(-.42, 0, -.9).normalize();

function tick(now){
  WEB.perf(now - last); const rdt = Math.min(.25, (now - last)/1000), dt = Math.min(.05, rdt); last = now; wall += dt;
  const pt = t;
  if (playing) t += rdt;   // الوقت الحقيقي، لحتى يضل الصوت والصورة متزامنين حتى لو الجهاز بطّأ
  const D = data.duration;
  storm += ((data.stormMode ? 1 : 0) - storm) * Math.min(1, dt*1.4);
  // اليومي: من الثانية 6 السما بتميل للغروب الداكن والموج والريح بيعلوا شوي، وبترجع تفتح شوي وقت الدعوة
  const ts = story4(t), gk = Math.max(gustK(ts), 0);
  const s5 = D6 ? 0 : GD ? sm(15.8, 18, t)*(1 - .5*sm(19.8, 20.6, t)) + .6*sm(33.8, 35, t)*(1 - sm(39.6, 40.4, t)) : 0;
  blueK = D6 ? .8 - .5*warm6(t) : GD ? .4 + .35*s5 : duelDay() ? .34 + .3*sm(2.8, 5.5, ts) - .22*sm(6, 7, ts) + .28*sm(18.8, 20.2, ts)*(1 - .6*sm(22.8, 24, ts)) : supplyDay() ? .12 + .5*sm(rt(6.8), rt(8.2), t)*(1 - .75*sm(rt(9.8), rt(11), t)) + .5*sm(rt(15.8), rt(17.2), t) : caveDay() ? .3 + .6*sm(rt(5.6), rt(9), t) : 0;
  const dusk = D6 ? sky6(t) : GD ? .15 + .27*s5 : duelDay() ? .12 + .14*sm(2.8, 5.5, ts) - .1*sm(6, 7, ts) + .2*sm(18.8, 20.2, ts)*(1 - .6*sm(22.8, 24, ts)) : supplyDay() ? .16*sm(rt(15.8), rt(17), t) : caveDay() ? .12*sm(rt(11.5), rt(13), t) : story() ? .42 * sm(rt(6), rt(7.4), t) * (1 - .55*sm(rt(14), rt(15.4), t)) : daily() ? .7 * sm(rt(6), rt(7.6), t) * (1 - .5*sm(rt(10.2), rt(12), t)) : 0;
  const sk = Math.max(storm, dusk);
  waveT += dt*(1 + gk*.4); U.uTime.value = waveT; U.uStorm.value = sk;
  // الشمس تغيب ببطء
  const el = THREE.MathUtils.degToRad(lerp(7.5, 3, clamp(t / D)));
  U.uSunDir.value.set(sunH.x*Math.cos(el), Math.sin(el), sunH.z*Math.cos(el));
  for (const k of ['h0','h1','h2','h3']) mixC(U['uH' + k[1]].value, k, sk);
  if (duelDay()){ const k = .48 + .12*sm(2.6, 5, t); U.uH0.value.lerp(DUSK0, k); U.uH1.value.lerp(DUSK0, k*.7); }      // البحر بيعكس غيوم سودا
  mixC(U.uSunCol.value, 'sun', sk); U.uSunI.value = mixN('sunI', sk) * lerp(1, .82, clamp(t/D));
  mixC(U.uDeep.value, 'deep', sk); mixC(U.uShallow.value, 'shallow', sk);
  U.uFogNear.value = mixN('fogNear', sk); U.uFogFar.value = mixN('fogFar', sk);
  U.uAmp.value = mixN('amp', sk) + gk*.1 + (duelDay() ? .08 + .12*sm(22.9, 24.5, ts) : 0); U.uStars.value = mixN('stars', sk) * sm(.2, 1, t/D + .3);
  mixC(scene.fog.color, 'fog', sk); scene.fog.near = U.uFogNear.value * .6; scene.fog.far = U.uFogFar.value;
  mixC(hemi.color, 'hemiSky', sk); mixC(hemi.groundColor, 'hemiGround', sk);
  mixC(sun.color, 'sunLC', sk); sun.intensity = mixN('sunLI', sk) * lerp(1, .8, clamp(t/D));
  mixC(fillL.color, 'fillC', sk); fillL.intensity = mixN('fillI', sk);
  sun.position.copy(U.uSunDir.value).multiplyScalar(160); sun.target.position.set(0,0,0);
  const w6 = D6 ? mood6(t) : 0, rk = Math.max(storm, D6 && !shotOf(t) ? rain6(t) : 0);
  // برق
  let fl = 0;
  if (storm > .3){
    if (wall > nextFlash){ flashAt = wall; nextFlash = wall + 2.2 + R()*4; SND.thunder(); }
    const e = wall - flashAt; if (e >= 0 && e < .6) fl = Math.max(0, 1 - e/.1) + .75*Math.max(0, 1 - Math.abs(e - .22)/.07) + .4*Math.max(0, 1 - Math.abs(e - .4)/.06);
  }
  fl *= storm; fl = Math.max(fl, farLightning(WEB.sky(ts)), updateStrike(ts)); updateDark(t, wall, fl); U.uFlash.value = fl * .9; $('flash').style.opacity = (fl * .28).toFixed(3);
  hemi.intensity = mixN('hemiI', sk) + fl * 1.4;
  // غيوم
  clouds.children.forEach(s => { mixC(s.material.color, 'cloud', sk); s.material.opacity = .75 * (1 - sk*.6); });
  stormClouds.children.forEach(s => { s.material.opacity = .92 * Math.max(storm, D6 ? .55*sky6(t) : 0); s.material.color.setRGB(.17 + fl*.5, .19 + fl*.5, .22 + fl*.55); });
  clouds.rotation.y = wall * .004; stormClouds.rotation.y = wall * .02;
  // البطل
  const hu = hero.userData, fk = .85 + .1*Math.sin(wall*11)*Math.sin(wall*7.3) + .05*Math.sin(wall*23) - storm*.25*Math.max(0, Math.sin(wall*17)*Math.sin(wall*5));
  hu.light.intensity = 2.4 * fk * lerp(1, 1.3, clamp(t/D)); hu.glow.scale.setScalar(3.2 * fk); hu.inner.material.opacity = .8 * fk;
  hero.children[0].rotation.z = storm * Math.sin(wall*12) * .03;
  // نخيل
  for (const p of palms){ const amp = lerp(.035, .2, Math.max(storm, dusk*.5, gk*.45)); p.crown.rotation.z = Math.sin((gk ? windT*.8 : wall)*1.3 + p.ph)*amp + storm*.22 + gk*.09; p.crown.rotation.x = Math.sin(wall*1.1 + p.ph*2)*amp*.6; p.g.rotation.z = Math.sin(wall*.9 + p.ph)*amp*.15 + storm*.05; }
  // طيور
  birdMat.opacity = 1 - storm; birds.forEach(b => {
    b.m.visible = storm < .95 && !D6 && !(GD && shotOf(t) === 'rows');
    const a = b.ph + wall*b.sp, y = Math.sin(wall*b.f + b.ph)*.55;
    b.m.position.set(Math.cos(a)*b.r, b.h + Math.sin(wall*.5 + b.ph)*2, Math.sin(a)*b.r); b.m.rotation.y = -a;
    const p = b.m.geometry.attributes.position.array;
    p.set([0,0,.3, 0,0,-.3, -1.2,y,-.1, 0,0,-.3, 0,0,.3, 1.2,y,-.1]); b.m.geometry.attributes.position.needsUpdate = true;
  });
  // مطر
  rain.visible = rk > .02; rain.material.opacity = .55 * rk;
  if (rain.visible){
    const vy = 42, vx = 11, vz = 4;
    for (let i = 0; i < RN; i++){
      const d = drops[i]; d[1] -= vy*d[3]*dt; d[0] += vx*dt; d[2] += vz*dt;
      if (d[1] < -30){ d[1] += 60; d[0] = (R0()-.5)*90; d[2] = (R0()-.5)*90; }
      if (d[0] > 45) d[0] -= 90; if (d[2] > 45) d[2] -= 90;
      const j = i*6; rainPos[j] = d[0]; rainPos[j+1] = d[1]; rainPos[j+2] = d[2];
      rainPos[j+3] = d[0] - vx*.035; rainPos[j+4] = d[1] + vy*.035*d[3]; rainPos[j+5] = d[2] - vz*.035;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  // المسافرين والكاميرا والنصوص
  const cnt = WEB.travelers(t, wall, storm);
  WEB.camera(dt, wall);
  WEB.world(t, wall, dt, gk);
  WEB.labels(dt);
  rain.position.copy(camera.position);
  sky.position.copy(camera.position);
  const zo = (a, b, c, e) => sm(a, b, t) * (1 - sm(c, e, t));
  if (zone.beach && daily()){ zone.beach.material.opacity = zone.mount.material.opacity = 0; }
  else if (zone.beach){ zone.beach.material.opacity = zo(8.6*D/17, 9.1*D/17, 10.2*D/17, 10.7*D/17); zone.mount.material.opacity = zo(10.6*D/17, 11.1*D/17, 14.17*D/17, 14.9*D/17); }
  // الصوت: كلام كل نص بوقته، نغمة لكل خيمة جديدة، وأصوات الطبيعة حسب مكان الكاميرا
  try {
    if (playing){
      for (const c of caps()) if (c.from > pt && c.from <= t){ SND.whoosh(); if (c.sfx === 'gust') SND.gust(); }
      SND.voiceTick(pt, t);
      if (T) for (const it of T.items) if (it.pop > pt && it.pop <= t) SND.pluck();
      if (caveDay()){ const hit = x => x > pt && x <= t;
        for (const x of [7.15, 7.35, 7.55, 8.2, 8.45, 10.95, 11.2]) if (hit(rt(x))) SND.pluck();
        if (hit(rt(6.9))) SND.chest(); if (hit(rt(6.9)) || hit(rt(9.4))) SND.whoosh(); if (!data.mix && hit(rt(9.95))) SND.thunder(.5); if (hit(rt(farFlash[0][0])) || hit(rt(farFlash[1][0]))) SND.thunder(.35); }
      if (supplyDay()){ const hit = x => x > pt && x <= t; if (hit(rt(10.7))) SND.chest(); for (const [x] of flashes()) if (hit(rt(x))) SND.thunder(.35);
        if (T && T.boost) for (const it of T.boost.own) if (it.bo < 8 && hit(landAt(it) + .1)) SND.knock(.8); }
      if (duelDay()){ const ps = story4(pt), hit = x => x > ps && x <= ts; if (!D6) for (const [x] of flashes()) if (hit(x)) SND.thunder(.32); if (hit(HIT)) SND.thunder(.75); if (D6) sfx6(x => x > pt && x <= t); else if (GD) gameSfx(x => x > pt && x <= t); else { if (pt < 29.6 && t >= 29.6) SND.falcon(); for (const x of [31.62, 33.6]) if (pt < x && t >= x) SND.glass(); } for (const x of [17.8, 18.15, 18.5, 18.85, 23.2, 23.45, 23.7, 23.95, 24.2, 24.45]) if (hit(x)) SND.knock(.8); }
      if (T && T.star && chestDay()) for (let k = 0; k < 3; k++){ const x = guardAt() + k*guardGap() + .4; if (x > pt && x <= t) SND.pluck(); }
    }
    SND.update({dt, wall, storm, rain:D6 ? rain6(t) : 0, dusk:Math.max(dusk, gk*.6), near:1 - clamp((camera.position.y - 3)/70), heroNear:1 - clamp((camera.position.distanceTo(hp) - 4)/14)});
  } catch(e){ console.warn('audio', e); }
  if (playing || document.activeElement !== scrub){ scrub.max = D; scrub.value = Math.min(t, D); }
  timeEl.textContent = `${Math.min(t, D).toFixed(1)} / ${D} ث`;
  renderer.render(scene, camera);
  if (EXP.on) EXP.hook();
}
// وقت تصدير الفريمات، الرسم بيمشي على ساعة التصدير مش على شاشة الجهاز
function frame(now){ if (!EXP.offline) tick(now); requestAnimationFrame(frame); }


/* ================= بعد العاصفة: كل الجزيرة حطام، وخيمة الناجي لحالها واقفة =================
   بيشتغل بس إذا في finale بالبيانات. بينعمل مرة وحدة فوق المشهد الجاهز (كل القطع مجمّعة، فالموبايل بيضل خفيف). */
const RU = {}, BIG = 1.4, CLEAR = 2.1;
function ruin(){
  const win = RU.win = T.items.find(it => uniq(it.t.name) === uniq(data.finale.survivor || '')), r = rng(4127), rr2 = (a, b) => a + (b - a)*r();
  const m = new THREE.Matrix4(), w = new THREE.Matrix4(), k = new THREE.Matrix4(), p = new V3(), o = new THREE.Object3D(), Z = new THREE.Matrix4().makeScale(1e-4, 1e-4, 1e-4), c = new THREE.Color();
  T.items.forEach(it => { it.gone = r() < .22; it.wy = r()*6.28; });
  const near = q => { let b = null, d = 1.2; for (const it of T.items){ const e = Math.hypot(it.p.x - q.x, it.p.z - q.z); if (e < d){ d = e; b = it; } } return b; };
  const D = T.duel || {};
  /* الخيام وطبقات الحماية: مكسّرة ومرمية بالأرض */
  for (const g of T.group.children.slice()){
    if (!g.isInstancedMesh) continue; const cloth = g === T.tents, door = g === T.doors, fence = g === D.wall || g === D.rails;
    for (let i = 0; i < g.count; i++){
      g.getMatrixAt(i, m); p.setFromMatrixPosition(m); const it = fence ? null : near(p); if (it && it === win){ if (!cloth) g.setColorAt(i, c.set(0xffffff)); w.makeTranslation(-win.p.x, -win.p.y, -win.p.z).multiply(m); o.rotation.set(0, 0, 0); o.scale.setScalar(BIG); o.position.copy(win.p); o.updateMatrix(); g.setMatrixAt(i, k.multiplyMatrices(o.matrix, w)); continue; }
      const f = cloth ? .5 : .42 + r()*.2; if (cloth) g.getColorAt(i, c); else c.set(0xffffff); c.lerp(_grey, cloth ? .35 : 0).multiplyScalar(f); g.setColorAt(i, c);
      if (door || (cloth && it && it.gone) || (!cloth && r() < (g === D.rails ? .8 : fence ? .5 : .45))){ g.setMatrixAt(i, Z); continue; }
      const b = it ? it.p : p, a = r()*6.28, y0 = H(b.x, b.z); w.makeTranslation(-b.x, -b.y, -b.z).multiply(m);
      if (cloth){ o.rotation.set(rr2(-.2, .2), rr2(-.7, .7), rr2(-.2, .2)); o.scale.set(rr2(1, 1.25), rr2(.14, .34), rr2(.95, 1.2)); o.position.set(b.x + rr2(-.22, .22), y0 + .02, b.z + rr2(-.22, .22)); }
      else if (fence){ o.rotation.set(Math.cos(a)*rr2(.15, .95), 0, Math.sin(a)*rr2(.15, .95)); o.scale.setScalar(1); o.position.set(b.x, b.y - rr2(.1, .5), b.z); }
      else { const t = rr2(.9, 1.5); o.rotation.set(Math.cos(a)*t, rr2(-1, 1), Math.sin(a)*t); o.scale.setScalar(rr2(.7, .95)); o.position.set(b.x + rr2(-.45, .45), y0 + rr2(-.02, .1), b.z + rr2(-.45, .45)); }
      if (win && !fence && Math.hypot(o.position.x - win.p.x, o.position.z - win.p.z) < CLEAR){ g.setMatrixAt(i, Z); continue; }      // ساحة نظيفة حوالين الناجي
      o.updateMatrix(); k.multiplyMatrices(o.matrix, w); g.setMatrixAt(i, k);
    }
    g.instanceMatrix.needsUpdate = true; if (g.instanceColor) g.instanceColor.needsUpdate = true;
  }
  T.items.forEach((it, i) => { T.glowPos[i*3 + 1] = -999; }); T.glowGeo.attributes.position.needsUpdate = true;
  for (const q of T.looks) if (q.it !== win) q.g.visible = false; if (D.spray) D.spray.visible = false; if (D.line) D.line.visible = false;
  T.wires.forEach(q => { q.w.visible = false; }); flags.forEach(f => scene.remove(f.g));      // هياكل الأماكن والأعلام طارت بالعاصفة
  guardMat.emissiveIntensity = .05; ropeMat.emissiveIntensity = .12; tentMat.emissiveIntensity = Math.min(tentMat.emissiveIntensity, .12);
  /* الأرض والشجر */
  for (const q of scene.children) if (q.isMesh && q.material.vertexColors && q.geometry.attributes.position.count > 3000) q.material.color.set(0x8d857b);
  const bs = scene.userData.bush; if (bs){ for (let i = 0; i < bs.count; i++) if (r() < .55) bs.setMatrixAt(i, Z); bs.material.color.set(0x7c7567); bs.instanceMatrix.needsUpdate = true; }
  palms.forEach((q, i) => { const up = i === 3 || i === 7; const ms = new Set(); q.g.traverse(n => { if (n.material) ms.add(n.material); }); ms.forEach(n => n.color.lerp(_dry, up ? .35 : .75)); if (up){ q.g.rotation.x = .3; q.crown.scale.set(.8, .6, .8); return; } q.g.rotation.x = (r() < .5 ? -1 : 1)*rr2(1.3, 1.47); q.g.position.y += .22; if (r() < .35) q.crown.visible = false; });
  for (const q of T.group.children) if (q.isMesh && !q.isInstancedMesh && q.material.isMeshStandardMaterial) q.visible = false; else if (q.isGroup && q.children[0] && q.children[0].geometry && q.children[0].geometry.type === 'TubeGeometry') q.rotation.x = 1.35;      // الشجر اللي كان جنب الخيام
  const inst = (geo, mat, n, fn) => { const g = new THREE.InstancedMesh(geo, mat, n); g.frustumCulled = false; g.castShadow = true; for (let i = 0; i < n; i++){ o.scale.setScalar(1); fn(i); o.updateMatrix(); g.setMatrixAt(i, o.matrix); g.setColorAt(i, c); } T.group.add(g); return g; };
  const std = side => new THREE.MeshStandardMaterial({flatShading:true, roughness:1, side:side || THREE.FrontSide}), spot = () => { const it = T.items[Math.floor(r()*T.items.length)]; p.set(it.p.x + rr2(-1.5, 1.5), 0, it.p.z + rr2(-1.5, 1.5)); if (win && Math.hypot(p.x - win.p.x, p.z - win.p.z) < CLEAR) p.x += CLEAR*2; p.y = H(p.x, p.z); };
  const WOOD = ['#5d4630', '#745739', '#3e3024', '#86694a'], RAG = CLOTH;
  inst(new THREE.BoxGeometry(.1, .06, 1.1), std(), 300, () => { spot(); o.position.copy(p).y += .06; o.rotation.set(rr2(-.35, .35), r()*6.28, rr2(-.3, .3)); o.scale.set(rr2(.7, 1.4), 1, rr2(.35, 1.1)); c.set(WOOD[Math.floor(r()*4)]); });
  inst(new THREE.PlaneGeometry(.7, .5, 2, 1).rotateX(-Math.PI/2), std(THREE.DoubleSide), 130, () => { spot(); o.position.copy(p).y += .07; o.rotation.set(rr2(-.3, .3), r()*6.28, rr2(-.3, .3)); o.scale.setScalar(rr2(.5, 1.2)); c.set(RAG[Math.floor(r()*RAG.length)]).lerp(_grey, .3).multiplyScalar(.6); });
  RU.sea = inst(new THREE.BoxGeometry(.16, .1, 1.5), std(), 80, () => { const a = r()*6.28, R = islandR(a)*rr2(1.0, 1.22); o.position.set(Math.cos(a)*R, .16, Math.sin(a)*R); o.rotation.set(rr2(-.1, .1), r()*6.28, rr2(-.2, .2)); o.scale.set(1, 1, rr2(.4, 1.2)); c.set(WOOD[Math.floor(r()*4)]).multiplyScalar(.8); });
  /* حروق الصواعق */
  const burn = canTex(128, 128, (x, a, b) => { const g = x.createRadialGradient(a/2, b/2, 4, a/2, b/2, a/2); g.addColorStop(0, 'rgba(12,9,8,.92)'); g.addColorStop(.45, 'rgba(22,16,13,.7)'); g.addColorStop(1, 'rgba(22,16,13,0)'); x.fillStyle = g; x.fillRect(0, 0, a, b); });
  const bm = new THREE.MeshBasicMaterial({map:burn, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4}), hot = [];
  for (let i = 0; i < 40 && hot.length < 11; i++){ spot(); if (hot.some(h => h.distanceTo(p) < 5) || (win && win.p.distanceTo(p) < 4)) continue; const h = p.clone(); hot.push(h);
    const g = new THREE.PlaneGeometry(1, 1, 7, 7).rotateX(-Math.PI/2), a = g.attributes.position, s = rr2(3, 4.6); for (let j = 0; j < a.count; j++){ const x = a.getX(j)*s, z = a.getZ(j)*s; a.setXYZ(j, x, H(h.x + x, h.z + z) - h.y + .05, z); } const q = new THREE.Mesh(g, bm); q.position.copy(h); T.group.add(q); }
  /* دخان */
  RU.smoke = []; for (const h of hot.slice(0, 6)) for (let i = 0; i < 5; i++){ const q = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWW, color:0x2a2e34, transparent:true, opacity:0, depthWrite:false})); q.userData = {h, u:i/5, d:rr2(-.5, .5)}; T.group.add(q); RU.smoke.push(q); }
  /* الناجي: خيمته، ناره، وعلمه */
  if (win) RU.fire = camp(win);
  RU.on = true; renderer.shadowMap.needsUpdate = true;
}
const _grey = new THREE.Color('#5a5650'), _dry = new THREE.Color('#6b5a3a');
function camp(win){
  const g = new THREE.Group(), M = (geo, col, x, y, z, e) => { const q = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color:col, flatShading:true, roughness:.9, emissive:e || 0, emissiveIntensity:e ? 1 : 0, side:THREE.DoubleSide})); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q; };
  const at = (u, s) => { const x = win.p.x + caveX.x*u + caveD.x*s, z = win.p.z + caveX.z*u + caveD.z*s; return [x, H(x, z), z]; };
  const [fx, fy, fz] = at(.35, 1.75); for (let i = 0; i < 4; i++){ const q = M(new THREE.CylinderGeometry(.045, .05, .5, 5).rotateZ(Math.PI/2 - .25), 0x5b3d22, fx, fy + .07, fz); q.rotation.y = i*.8; }
  const [px, py, pz] = at(-1.05, 1.15), skin = 0xd9a066; M(new THREE.CylinderGeometry(.09, .14, .42, 7), 0x2f6db3, px, py + .36, pz); M(new THREE.IcosahedronGeometry(.115, 1), skin, px, py + .68, pz); for (const d of [-.06, .06]) M(new THREE.CylinderGeometry(.04, .045, .2, 5), 0x2c2a33, px + caveX.x*d, py + .1, pz + caveX.z*d);
  const arm = M(new THREE.CylinderGeometry(.03, .03, .34, 5), skin, px + caveX.x*.15, py + .66, pz + caveX.z*.15); arm.rotation.z = -.35; M(new THREE.CylinderGeometry(.02, .025, .42, 5), 0x5b3d22, px + caveX.x*.21, py + .92, pz + caveX.z*.21);
  const [qx, qy, qz] = at(1.0, -.2); M(new THREE.CylinderGeometry(.03, .04, 2.5, 6), 0x7a5232, qx, qy + 1.25, qz); const fl = new THREE.PlaneGeometry(1, .56, 8, 2).translate(.5, 0, 0), flag = M(fl, 0xf2b233, qx, qy + 2.15, qz, 0x2a1a00); flag.rotation.y = Math.atan2(-caveX.z, caveX.x);
  const sp = (x, y, z, s, col, op) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWW, color:col, transparent:true, opacity:op, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); q.position.set(x, y, z); q.scale.setScalar(s); q.userData.s = s; g.add(q); return q; };
  const tip = [px + caveX.x*.21, py + 1.17, pz + caveX.z*.21], L = new THREE.PointLight(0xffa648, 1.7, 13, 1.6); L.position.set(fx, fy + 1.3, fz); g.add(L); scene.add(g);
  return {L, flag, base:Float32Array.from(fl.attributes.position.array), s:[sp(fx, fy + .28, fz, .95, 0xff9a2e, 1), sp(fx, fy + .22, fz, .45, 0xfff0b0, 1), sp(fx, fy + .5, fz, 3.6, 0xff8a24, .34), sp(...tip, .5, 0xffb44a, 1), sp(...tip, .22, 0xfff3c4, 1)]};
}
/* الجو كل فريم: غيم رمادي بارد، والضو الدافي بس عند الناجي */
const MOOD = {h:['#2a323e', '#2c3541', '#222a35', '#141a23'].map(q => new THREE.Color(q)), fog:new THREE.Color('#414a55'), sun:new THREE.Color('#c3cedb'), sky:new THREE.Color('#a9b7c8'), gr:new THREE.Color('#33302f'), deep:new THREE.Color('#0f1d26'), sh:new THREE.Color('#33545a')};
function ruinMood(wall, dt){
  if (!RU.on) return; chest.visible = false; chest.userData.light.intensity = 0; ['uH0', 'uH1', 'uH2', 'uH3'].forEach((k, i) => U[k] && U[k].value.lerp(MOOD.h[i], .86)); U.uDeep.value.lerp(MOOD.deep, .7); U.uShallow.value.lerp(MOOD.sh, .7); U.uSunI.value *= .08;
  scene.fog.color.lerp(MOOD.fog, .85); hemi.color.lerp(MOOD.sky, .85); hemi.groundColor.lerp(MOOD.gr, .8); hemi.intensity = .85; sun.color.lerp(MOOD.sun, .85); sun.intensity = .85; fillL.intensity *= .6;
  for (const q of RU.smoke){ const d = q.userData; d.u += dt*.075; if (d.u > 1) d.u -= 1; const u = d.u; q.position.set(d.h.x + u*2.6 + Math.sin(wall*.5 + d.d*9)*.25*u, d.h.y + .3 + u*6.5, d.h.z + d.d*u*2); q.scale.setScalar(1 + u*4.2); q.material.opacity = .5*Math.min(1, u*6)*(1 - u); }
  const f = RU.fire; if (f){ const k = still ? 1 : 1 + .16*Math.sin(wall*11)*Math.sin(wall*7.3) + .07*Math.sin(wall*23); f.L.intensity = 1.7*k; f.s.forEach((q, i) => q.scale.set(q.userData.s*k, q.userData.s*(i === 2 ? k : 1.25*k), 1)); const a = f.flag.geometry.attributes.position, b = f.base; if (!still){ for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(b[i*3]*6 - wall*5)*.09*b[i*3]); a.needsUpdate = true; } }
}

/* ================= الموقع التفاعلي =================
   هالملف بينحط جوّا مشهد الريل نفسه (tools/build_site.py)، فكل شي بالمشهد (H, caveD, T, ...) بيوصله.
   الوقت واقف على لحظة وحدة من القصة، والبحر والريح والغيوم والصقر بيضلوا ماشيين. */
const E = i => document.getElementById(i), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const faceAz = Math.atan2(caveD.x, caveD.z), UP = new V3(0, 1, 0), _a = new V3(), _b = new V3(), _c = new V3();
const uniq = n => String(n).replace(/^@/, '').toLowerCase();
/* الإضافات (الكنوز وغيرها) ملفات مستقلة بـ tools/web/features، وبتشبك عالموقع من هون. إذا إضافة خربت، الجزيرة بتضل شغالة */
const HOOK = {tick:[], pick:[], card:[], close:[]}, hook = (k, ...a) => HOOK[k].map(f => { try { return f(...a); } catch(e){ console.error('إضافة', k, e); return null; } });
bottle.remove(bottle.userData.light);      // ضو زيادة بيثقّل الموبايل
renderer.shadowMap.autoUpdate = false;
// كل نخلة كانت 12 قطعة رسم، بتصير قطعتين
{ const m = new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true, side:THREE.DoubleSide, roughness:.9});
  for (const q of palms){ const L = q.crown.children.slice(); const g = mergeGeo(L.map(c => { c.updateMatrix(); return [c.geometry.clone().applyMatrix4(c.matrix), '#' + c.material.color.getHexString()]; })); q.crown.remove(...L); const k = new THREE.Mesh(g, m); k.castShadow = true; q.crown.add(k); } }

/* ---------- الكاميرا ---------- */
const mk = (t, r, az, pol) => ({t:t.clone(), r, az, pol});
const S = mk(new V3(0, 2, 0), 150, faceAz + .5, 1.0), G2 = mk(S.t, S.r, S.az, S.pol);
let fly = null, mode = 'all', sel = null, idle = true, shift = 0, shiftTo = 0, fovNow = 50;
const W2 = () => stage.clientWidth, H2 = () => stage.clientHeight, asp = () => W2()/H2();
const wide = w => w/(2*Math.tan(25*Math.PI/180)*Math.min(asp(), 1.1));      // البعد اللي بيوسّع w بعرض الشاشة
const mean = L => L.length ? L.reduce((s, it) => s.add(it.p), new V3()).divideScalar(L.length) : new V3(PC.x, 8, PC.z);
const side = b => T.items.filter(it => it.beach === b);
function view(k){
  if (k === 'beach') return mk(mean(side(true)), clamp(wide(11), 15, 40), faceAz - .12, 1.02);
  if (k === 'mountain') return mk(mean(side(false)), clamp(wide(12.5), 18, 44), faceAz + .1, .95);
  return mk(new V3(PC.x, asp() < .8 ? 9 : 4, PC.z).addScaledVector(caveD, 5), clamp(wide(52), 70, 122), faceAz + .1, asp() < .8 ? 1.25 : 1.2);
}
const isWin = it => !!data.finale && it === RU.win, topOf = it => isWin(it) ? 1.22 : .84;
const nearTent = it => isWin(it) ? mk(_a.copy(it.p).setY(it.p.y + .6), clamp(wide(6.2), 8, 12), faceAz + .3, 1.3) : mk(_a.copy(it.p).setY(it.p.y + .45), clamp(wide(4.9), 6.2, 11), faceAz + (it.col > 3 ? -.26 : .26), 1.06);
function go(to, dur){
  idle = false; if (mode === 'walk' && walk.on) stopWalk();
  let d = to.az - S.az; d = Math.atan2(Math.sin(d), Math.cos(d)); const far = S.t.distanceTo(to.t), dr = Math.abs(Math.log(to.r/S.r));
  fly = {a:mk(S.t, S.r, S.az, S.pol), b:mk(to.t, to.r, S.az + d, to.pol), u:0, d:still ? .01 : dur || clamp(1.1 + far*.035 + dr*.45 + Math.abs(d)*.3, 1.2, 3), hop:S.r < 40 && far > 6 ? Math.min(26, far*.9) : 0};
}
function keepIn(g){
  const R = Math.hypot(g.t.x, g.t.z); if (R > 30){ g.t.x *= 30/R; g.t.z *= 30/R; }
  g.r = clamp(g.r, 3.6, 150); g.pol = clamp(g.pol, .22, 1.5);
}
WEB.camera = (dt) => {
  if (walk.on) return walkCam(dt);
  if (fly){
    fly.u = Math.min(1, fly.u + dt/fly.d); const x = fly.u, e = x*x*x*(x*(x*6 - 15) + 10), a = fly.a, b = fly.b;
    S.t.lerpVectors(a.t, b.t, e); S.r = Math.exp(lerp(Math.log(a.r), Math.log(b.r), e)) + fly.hop*Math.sin(Math.PI*e); S.az = lerp(a.az, b.az, e); S.pol = lerp(a.pol, b.pol, e);
    G2.t.copy(S.t); G2.r = S.r; G2.az = S.az; G2.pol = S.pol; if (x >= 1) fly = null;
  } else {
    if (idle && !still) G2.az += dt*.045;
    keepIn(G2); const k = 1 - Math.exp(-dt*10); S.t.lerp(G2.t, k); S.r += (G2.r - S.r)*k; S.az += (G2.az - S.az)*k; S.pol += (G2.pol - S.pol)*k;
  }
  const s = Math.sin(S.pol); camera.position.set(S.t.x + S.r*s*Math.sin(S.az), S.t.y + S.r*Math.cos(S.pol), S.t.z + S.r*s*Math.cos(S.az));
  camera.position.y = Math.max(camera.position.y, Math.max(H(camera.position.x, camera.position.z), 0) + 1.1);
  camera.lookAt(S.t); lens(50, dt);
};
let lensKey = '';
function lens(fov, dt){      // عدسة + رفع المشهد لفوق لما تكون البطاقة مفتوحة
  fovNow += (fov - fovNow)*Math.min(1, dt*5); shift += (shiftTo - shift)*Math.min(1, dt*7);
  const w = W2(), h = H2(), key = [w, h, fovNow.toFixed(2), shift.toFixed(1)].join(); if (key === lensKey) return; lensKey = key;
  camera.fov = fovNow; camera.aspect = w/h; camera.setViewOffset(w, h, 0, Math.round(shift), w, h);
}

/* ---------- اللمس والماوس ---------- */
const P = new Map(); let tap = null, pin = null;
function touched(){ idle = false; fly = null; say(''); }
function pan(dx, dy){
  const k = 2*S.r*Math.tan(25*Math.PI/180)/H2(); _a.set(Math.cos(S.az), 0, -Math.sin(S.az)); _b.set(-Math.sin(S.az), 0, -Math.cos(S.az));
  G2.t.addScaledVector(_a, -dx*k).addScaledVector(_b, dy*k*1.25); const y = Math.max(0, H(G2.t.x, G2.t.z)) + .4; G2.t.y += (y - G2.t.y)*.25;
}
canvas.addEventListener('pointerdown', e => {
  try { canvas.setPointerCapture(e.pointerId); } catch(_){}
  P.set(e.pointerId, {x:e.clientX, y:e.clientY, b:e.button}); canvas.classList.add('drag'); E('hints').hidden = true; if (document.activeElement === E('q')) E('q').blur();
  tap = P.size === 1 ? {x:e.clientX, y:e.clientY, t:performance.now()} : null; pin = null;
});
canvas.addEventListener('pointermove', e => {
  const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 9) return; if (tap){ tap = null; p.x = e.clientX; p.y = e.clientY; return; }
  p.x = e.clientX; p.y = e.clientY;
  if (walk.on){ walk.auto = false; walk.yaw += dx*.0052; walk.pitch = clamp(walk.pitch + dy*.004, -.7, .8); return; }
  touched();
  if (P.size >= 2){
    const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x)/2, y = (a.y + b.y)/2;
    if (pin){ G2.r *= pin.d/Math.max(20, d); pan(x - pin.x, y - pin.y); } pin = {d, x, y};
  } else if (p.b === 2 || e.shiftKey) pan(dx, dy);
  else { G2.az -= dx*.0062; G2.pol -= dy*.0048; }
  mark(null);
});
const lift = e => {
  if (!P.delete(e.pointerId)) return; pin = null; if (!P.size) canvas.classList.remove('drag');
  if (tap && e.type === 'pointerup' && performance.now() - tap.t < 500) pick(e.clientX, e.clientY); tap = null;
};
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); if (walk.on) return; touched(); G2.r *= Math.exp(clamp(e.deltaY, -120, 120)*.0014); mark(null); }, {passive:false});
const keysDown = new Set();
canvas.addEventListener('keydown', e => {
  if (!/^(Arrow|\+|=|-$)/.test(e.key)) return; e.preventDefault(); if (walk.on){ walk.auto = false; keysDown.add(e.key); return; }
  touched(); const k = {ArrowLeft:[-.12, 0], ArrowRight:[.12, 0], ArrowUp:[0, -.08], ArrowDown:[0, .08]}[e.key]; if (k){ G2.az += k[0]; G2.pol += k[1]; } else G2.r *= e.key === '-' ? 1.15 : .87;
});
addEventListener('keyup', e => keysDown.delete(e.key)); addEventListener('blur', () => keysDown.clear());
addEventListener('keydown', e => { if (e.key === 'Escape' && !E('sheet').hidden) closeSheet(); });

/* ---------- اختيار خيمة بالضغط ---------- */
const toPx = (p, o) => { o.copy(p).project(camera); return {x:(o.x + 1)/2*W2(), y:(1 - o.y)/2*H2(), ok:o.z < 1 && o.z > -1}; };
const depth = p => -_c.copy(p).applyMatrix4(camera.matrixWorldInverse).z;
function pick(x, y){
  if (walk.on) walk.auto = false;
  for (const l of T.labels){ const u = l.userData; if (l.visible && u.a > .4 && u.box && x > u.box[0] - 4 && x < u.box[1] + 4 && y > u.box[2] - 6 && y < u.box[3] + 6) return openTent(u.it); }
  if (hook('pick', x, y).some(Boolean)) return;
  let best = null, bs = 1e9;
  for (const it of T.items){ _b.copy(it.p).y += .38; const z = depth(_b); if (z < .5) continue; const q = toPx(_b, _a), rad = Math.max(24, .62*H2()/(2*z*Math.tan(camera.fov*Math.PI/360))), d = Math.hypot(q.x - x, q.y - y); if (d > rad || !tentSeen(it.p)) continue; const s = d + z*.4; if (s < bs){ bs = s; best = it; } }
  if (best) return openTent(best);
  if (bottle.visible){ _b.copy(bottle.position).y += .4; const q = toPx(_b, _a); if (depth(_b) > .5 && Math.hypot(q.x - x, q.y - y) < 34) return say(data.messageBottleOpened ? `انفتحت الزجاجة، وجواها إنذار رسمي: العاصفة ${stormIn(data.daysLeft)}!` : 'زجاجة مختومة رماها الموج… شو فيها؟ بنفتحها بالحلقة الجاية', 5); }
  if (sel) closeSheet();
}

/* ---------- الخيمة المختارة: هالة ذهبية ---------- */
const halo = new THREE.Group(); halo.visible = false; scene.add(halo);
const spr = (c, s, o) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({map:GLOWW, color:c, transparent:true, opacity:o, blending:THREE.AdditiveBlending, depthWrite:false, fog:false})); q.scale.setScalar(s); q.position.y = .45; halo.add(q); return q; };
const hg = spr(0xffb52e, 4.2, .55), hc = spr(0xfff0b8, 1.9, .45);
const addMat = (c, o, map) => new THREE.MeshBasicMaterial({color:c, map:map || null, transparent:true, opacity:o, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide, fog:false});
const ring = new THREE.Mesh(new THREE.RingGeometry(.98, 1.1, 48).rotateX(-Math.PI/2), addMat(0xffd25a, .95)); ring.position.y = .1; halo.add(ring);
const ring2 = new THREE.Mesh(ring.geometry, addMat(0xffe9a8, .6)); ring2.position.y = .1; halo.add(ring2);
const fade = canTex(8, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, 7, 32, 1, true).translate(0, 3.5, 0), addMat(0xffc24a, .14, fade)); halo.add(beam);
function goldTex(name, w){
  const K = 3, c = document.createElement('canvas'); c.width = Math.ceil(w*K); c.height = SGH*K; const x = c.getContext('2d'), nat = signW(name) - SPAD*2, k = Math.min(1, (w - SPAD*2)/nat);
  rr(x, 3, 3, c.width - 6, c.height - 6, 8*K); const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#fff0b0'); g.addColorStop(1, '#ffbf3c'); x.fillStyle = g; x.fill(); x.lineWidth = 2*K; x.strokeStyle = '#111'; x.stroke();
  x.translate(c.width/2, c.height/2 + SFS*K*.05); x.scale(k, 1); x.font = signFont(SFS*K); x.direction = 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#111'; x.fillText('\u2066' + name + '\u2069', 0, 0);
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; return t;
}
const goldSign = new THREE.Sprite(new THREE.SpriteMaterial({transparent:true, depthWrite:false, depthTest:false, fog:false})); goldSign.renderOrder = 30; goldSign.visible = false; scene.add(goldSign);
function select(it){
  sel = it; halo.visible = goldSign.visible = !!it; if (!it) return; halo.position.copy(it.p);
  const w = signW(it.t.name); goldSign.material.map && goldSign.material.map.dispose(); goldSign.material.map = goldTex(it.t.name, w); goldSign.material.needsUpdate = true; goldSign.userData.asp = w/SGH;
}

/* ---------- اللافتات: الأقرب أول، وبدون أي تداخل ---------- */
let plan = 0; const box = (x, y, w, h) => [x - w/2, x + w/2, y - h/2, y + h/2], clash = (r, q) => r[0] < q[1] + 5 && r[1] > q[0] - 5 && r[2] < q[3] + 3 && r[3] > q[2] - 3;
WEB.sign = (name, w) => ({t:null, aspect:Math.ceil(w*2)/(SGH*2), w, k:1});      // صورة اللافتة بتنعمل أول ما تبيّن بس
WEB.labels = dt => {
  camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); leads.visible = false;
  _up.setFromMatrixColumn(camera.matrixWorld, 1); const ht = H2(), wt = W2(), f = 2*Math.tan(camera.fov*Math.PI/360)/ht;
  const top = E('find').getBoundingClientRect().bottom + 4, bot = (E('sheet').hidden ? (walk.on ? ht : E('dock').getBoundingClientRect().top) : E('sheet').getBoundingClientRect().top) - 4;
  const at = (u, it, size) => { _b.copy(it.p).y += topOf(it); u.z = depth(_b); if (u.z < .6) return null; const q = toPx(_b, _a), h = clamp(size/u.z, 21, 30), w = h*u.aspect; u.px = h; return u.box = box(q.x, q.y - 7 - h/2, w, h); };
  const put = (s, u, it) => { const h = u.px*u.z*f; s.position.copy(it.p).y += topOf(it); s.position.addScaledVector(_up, (7 + u.px/2)*u.z*f); s.scale.set(h*u.aspect, h, 1); };
  const BH = 27, ext = (r, it) => it.badge ? [Math.min(r[0], (r[0] + r[1])/2 - BH*it.badge.asp/2), Math.max(r[1], (r[0] + r[1])/2 + BH*it.badge.asp/2), r[2] - BH - 3, r[3]] : r;      // it.badge = شارة فوق الاسم (الإضافات بتحطها)
  let g = null; if (sel){ const u = goldSign.userData; u.aspect = u.asp; g = at(u, sel, 420); goldSign.visible = !!g; if (g){ u.px *= 1.22; g = u.box = box((g[0] + g[1])/2, (g[2] + g[3])/2 - 2, u.px*u.aspect, u.px); put(goldSign, u, sel); } }
  const W = data.finale && RU.win, lim = walk.on ? 17 : W ? 21 : 62, L = T.labels, due = plan-- <= 0; if (due) plan = 5;
  if (due){
    const C2 = []; for (const l of L){ const u = l.userData; u.tA = 0; const r = u.it !== sel && !API.focus && at(u, u.it, 330); if (r && (u.z < lim || u.it === W) && r[0] > 3 && r[1] < wt - 3 && r[2] > top && r[3] < bot){ u.box = ext(r, u.it); C2.push(l); } }
    const rank = u => u.z - (u.a > .5 ? 1.2 : 0) - (u.it.badge || u.it === W ? 99 : 0); C2.sort((a, b) => rank(a.userData) - rank(b.userData));
    const put2 = g ? [ext(g, sel)] : []; if (W){ _b.copy(W.p).y += .55; const z = depth(_b); if (z > .6){ const q = toPx(_b, _a), s = Math.min(170, 2.5/(z*f)); put2.push(box(q.x, q.y + s*.12, s, s)); } }      // ولا اسم بيغطي خيمة الناجي
 for (const e of API.keep){ const r = e.getBoundingClientRect(); if (r.width) put2.push([r.left, r.right, r.top, r.bottom]); } for (const l of C2){ const u = l.userData; if (put2.length > 44) break; if ((!isWin(u.it) && put2.some(q => clash(u.box, q))) || !tentSeen(u.it.p)) continue; put2.push(u.box); u.tA = 1; }
  }
  const k = Math.min(1, dt*10);
  for (const l of L){
    const u = l.userData; if (u.it === sel) u.a = u.tA = 0; u.a += ((u.tA || 0) - u.a)*k; if (u.a < .03){ l.visible = false; continue; }
    if (!u.tex){ u.tex = u.it === W ? goldTex(u.it.t.name, u.w) : signTex(u.it.t.name, u.w).t; l.material.map = u.tex; l.material.needsUpdate = true; }
    if (!at(u, u.it, 330)){ l.visible = false; continue; } l.visible = true; l.material.opacity = W && u.it !== W ? u.a*.8 : u.a; put(l, u, u.it);
  }
  for (const it of API.badged){ const b = it.badge.s, l = it === sel ? goldSign : L.find(l => l.userData.it === it), u = l && l.userData; b.visible = !!(l && l.visible); if (!b.visible) continue;
    b.position.copy(it.p).y += topOf(it); b.position.addScaledVector(_up, (7 + u.px + 3 + BH/2)*u.z*f); const q = toPx(b.position, _a).x, hw = BH*it.badge.asp/2 + 4; b.position.addScaledVector(_c.setFromMatrixColumn(camera.matrixWorld, 0), (clamp(q, hw, wt - hw) - q)*u.z*f); b.scale.set(BH*it.badge.asp*u.z*f, BH*u.z*f, 1); b.material.opacity = it === sel ? 1 : u.a; }
};

/* ---------- المشهد الثابت: بينحسب مرة وحدة ---------- */
let drawn = null, cntS = null;
WEB.travelers = (t, wall, storm) => {
  if (drawn !== T){ drawn = T; WEB.still = false; updateTravelers(t, 0, 0); WEB.still = true; if (data.finale) ruin(); cntS = counts(); renderer.shadowMap.needsUpdate = true; }
  T.glows.material.size = 2.3*(.9 + .1*Math.sin(wall*9)*Math.sin(wall*5.3)); if (!data.finale) updateDuel(story4(t), wall); for (const q of T.looks) q.tick(wall); return cntS;
};
let hawk = 0;
WEB.world = (t, wall, dt, gk) => {
  updateChest(t, wall); updateCave(t, wall); updateWind(dt, gk);
  updateBottle(GD ? BOT[1] - .05 : 33.6, wall); bottle.visible = !!data.messageBottleFound;
  // الصقر بيلف فوق القمة
  hawk += dt*.26; const ctr = (T.duel && T.duel.peak) || new V3(PC.x, 10, PC.z), at = (a, o) => o.set(ctr.x + Math.cos(a)*11, ctr.y + 6.4 + Math.sin(a*1.7)*1.1, ctr.z + Math.sin(a)*9);
  falcon.visible = true; at(hawk, falcon.position); falcon.lookAt(at(hawk + .03, _a)); falcon.rotateZ(.3); const fl = Math.sin(hawk*2.3) > .1 ? Math.sin(wall*13)*.5 : .1 + Math.sin(wall*4)*.06; for (const q of falcon.userData.wings){ q.w.rotation.z = q.s*(fl + .08); q.tip.rotation.z = q.s*(fl*.6 - .1); }
  if (halo.visible){ const p = .5 + .5*Math.sin(wall*3.2); hg.material.opacity = .4 + .22*p; hg.scale.setScalar(4 + .5*p); ring.scale.setScalar(1 + .05*p); const q = (wall*.6) % 1; ring2.scale.setScalar(1 + q*.9); ring2.material.opacity = .6*(1 - q); beam.material.opacity = .11 + .05*p; beam.rotation.y = wall; }
  if (data.finale) ruinMood(wall, dt);
  hook('tick', dt, wall);
};
let boltAt = 7; WEB.sky = ts => { const F = flashes(); if (!F || !F.length || still || data.finale) return ts; const e = U.uTime.value - boltAt; if (e > 1) boltAt = U.uTime.value + 8 + Math.random()*9; return e >= 0 && e <= 1 ? F[0][0] + e : ts; };

/* ---------- التجوّل بالشط ---------- */
const walk = {on:false, p:new V3(), yaw:0, pitch:0, auto:false, j:{x:0, y:0}, y:0, step:0}, EYE = 1.55, blocks = [];
const SHORE = .942, dry = (x, z) => Math.hypot(x, z)/islandR(Math.atan2(z, x)) < SHORE + .004;      // جوّا حاجز الموج
function startWalk(){
  closeSheet(true);      // بتبلّش من طرف الشط، وبتمشي بالممر اللي بين أول صفين خيام
  const u0 = -8.4, sOf = it => (it.p.x - PC.x)*caveD.x + (it.p.z - PC.z)*caveD.z, rows = {}; for (const it of side(true)) (rows[it.row || 0] = rows[it.row || 0] || []).push(sOf(it));
  const ms = Object.values(rows).map(a => a.reduce((x, y) => x + y)/a.length).sort((a, b) => b - a); let s0 = ms.length > 1 ? (ms[0] + ms[1])/2 : (ms[0] || 26) - 1.2; while (s0 > 8 && !dry(gAt(u0, s0).x, gAt(u0, s0).z)) s0 -= .1;
  walk.on = true; walk.auto = !still; mode = 'walk'; fly = null; idle = false; walk.p.copy(gAt(u0, s0)); walk.y = H(walk.p.x, walk.p.z); walk.yaw = Math.atan2(caveX.x + caveD.x*.06, caveX.z + caveD.z*.06); walk.pitch = -.1; walk.j.x = walk.j.y = 0;
  blocks.length = 0; for (const it of T.items) blocks.push([it.p.x, it.p.z, .5]); if (!data.finale) blocks.push([chestP.x, chestP.z, 1.15]); for (const q of palms) if (q.g.visible) blocks.push([q.g.position.x, q.g.position.z, .4]);
  document.body.classList.add('walking'); E('stick').hidden = false; lite('walk'); say('امشي بالدائرة الذهبية، واسحب الشاشة لتتطلّع حواليك', 5);
}
function stopWalk(){
  walk.on = false; document.body.classList.remove('walking'); E('stick').hidden = true; keysDown.clear();
  S.t.copy(walk.p).setY(walk.y + .8).addScaledVector(_a.set(Math.sin(walk.yaw), 0, Math.cos(walk.yaw)), 4); S.r = 4.2; S.az = walk.yaw + Math.PI; S.pol = 1.45; Object.assign(G2, {r:S.r, az:S.az, pol:S.pol}); G2.t.copy(S.t);
}
function walkCam(dt){
  let x = walk.j.x, y = walk.j.y; if (keysDown.has('ArrowUp')) y = 1; if (keysDown.has('ArrowDown')) y = -1; if (keysDown.has('ArrowLeft')) walk.yaw += dt*1.5; if (keysDown.has('ArrowRight')) walk.yaw -= dt*1.5;
  const fx = Math.sin(walk.yaw), fz = Math.cos(walk.yaw); let vx, vz;
  if (walk.auto){ vx = caveX.x*.85; vz = caveX.z*.85; const u = (walk.p.x - PC.x)*caveX.x + (walk.p.z - PC.z)*caveX.z; if (u > 8.4) walk.auto = false; }
  else { vx = (fx*y - fz*x)*2.7; vz = (fz*y + fx*x)*2.7; }
  const sp = Math.hypot(vx, vz);
  if (sp > .02){
    let nx = walk.p.x + vx*dt, nz2 = walk.p.z + vz*dt; for (const [bx, bz, r] of blocks){ const dx = nx - bx, dz = nz2 - bz, d = Math.hypot(dx, dz); if (d < r && d > 1e-4){ nx = bx + dx/d*r; nz2 = bz + dz/d*r; } }
    { const R = Math.hypot(nx, nz2), M = islandR(Math.atan2(nz2, nx))*SHORE; if (R > M){ nx *= M/R; nz2 *= M/R; } }
    const climb = H(nx, nz2) - H(walk.p.x, walk.p.z), run = Math.hypot(nx - walk.p.x, nz2 - walk.p.z) || 1;
    if (dry(nx, nz2) && climb/run < 2.4){ walk.p.x = nx; walk.p.z = nz2; } else if (dry(nx, walk.p.z)) walk.p.x = nx; else if (dry(walk.p.x, nz2)) walk.p.z = nz2;
    walk.step += dt*sp*3.4;
  }
  walk.y += (H(walk.p.x, walk.p.z) - walk.y)*Math.min(1, dt*9);
  camera.position.set(walk.p.x, walk.y + EYE + (still ? 0 : Math.sin(walk.step)*.022), walk.p.z); const c = Math.cos(walk.pitch);
  _a.set(camera.position.x + fx*c, camera.position.y + Math.sin(walk.pitch), camera.position.z + fz*c); camera.lookAt(_a); lens(62, dt);
}
{ const st = E('stick'), kn = st.firstElementChild; let id = null;
  const mv = e => { const b = st.getBoundingClientRect(), R = b.width/2; let x = (e.clientX - b.left - R)/R, y = (e.clientY - b.top - R)/R; const m = Math.hypot(x, y); if (m > 1){ x /= m; y /= m; } walk.j.x = x; walk.j.y = -y; kn.style.transform = `translate(${x*36}px,${y*36}px)`; };
  st.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { st.setPointerCapture(id); } catch(_){} walk.auto = false; say(''); mv(e); }); st.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
  const end = e => { if (e.pointerId !== id) return; id = null; walk.j.x = walk.j.y = 0; kn.style.transform = ''; }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end); }

/* ---------- الواجهة ---------- */
let sayT = 0; function say(s, sec = 4){ const el = E('toast'); clearTimeout(sayT); if (!s){ el.classList.remove('on'); return; } el.textContent = s; el.classList.add('on'); sayT = setTimeout(() => el.classList.remove('on'), sec*1000); }
function mark(k){ document.querySelectorAll('[data-go]').forEach(b => k && b.dataset.go === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }
const lite = k => mark(mode = k);
function jump(k){ if (k === 'walk') return walk.on ? jump('beach') : startWalk(); closeSheet(true); go(view(k)); lite(k); }
E('dock').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) jump(b.dataset.go); });

const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
const KIT = {mountain:['أوتاد وركايز', 'جذوع خشب', 'سياج', 'هيكل خشب', 'سياج مزدوج'], beach:['أوتاد وحبال', 'جذوع وحبال مضاعفة', 'حبال متصالبة', 'سياج', 'سياج مزدوج']};
const layersTxt = n => n === 0 ? 'خيمة جديدة' : n === 1 ? 'طبقة وحدة' : n === 2 ? 'طبقتين' : `${n} طبقات`;
function sheet(...kids){ const s = E('sheet'); s.replaceChildren(...kids); s.hidden = true; void s.offsetWidth; s.hidden = false; s.scrollTop = 0; document.body.classList.add('open'); shiftTo = innerWidth > 900 ? 0 : (s.offsetHeight + 60 - (E('find').getBoundingClientRect().bottom))/2; }
function closeSheet(keep){ if (E('sheet').hidden) return; E('sheet').hidden = true; document.body.classList.remove('open'); shiftTo = 0; hook('close'); select(null); if (keep !== true || location.search) history.replaceState(null, '', location.pathname); }
const closeBtn = () => { const b = el('button', 'x', '×'); b.type = 'button'; b.setAttribute('aria-label', 'إغلاق'); b.onclick = closeSheet; return b; };
const linkOf = it => `${location.origin}${location.pathname}?user=${encodeURIComponent(uniq(it.t.name))}`;
async function copy(s){ try { await navigator.clipboard.writeText(s); return true; } catch(_){ const a = el('textarea'); a.value = s; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch(_){} a.remove(); return ok; } }
function openTent(it, far){
  if (!walk.on || far){ go(nearTent(it)); mark(null); mode = 'tent'; } select(it);
  const h = el('header'), dl = el('dl', 'facts'), row = (k, v, w) => { const d = el('div', w ? 'w' : ''); d.append(el('dt', '', k), ...(Array.isArray(v) ? v : [el('dd', '', v)])); dl.append(d); };
  h.append(el('bdi', 'plate', it.t.name), closeBtn()); row('المنطقة', it.beach ? 'الشط' : 'الجبل'); row('يوم الانضمام', `اليوم ${ORD[it.t.joinedDay] || it.t.joinedDay}`);
  const bars = el('div', 'lv'); for (let i = 0; i < 5; i++) bars.append(el('i', i < it.lv ? 'on' : ''));
  const K = KIT[it.beach ? 'beach' : 'mountain'].slice(0, it.lv); if (it.lv > 0 && (it.beach ? data.beachSupplyBoost : data.mountainWoodBoost)) K.push('ألواح خشب'); if (it.beach && data.beachWaveBarrier) K.push('حاجز الموج');
  if (!data.finale || it === RU.win) row(data.finale ? 'الحماية اللي صمدت' : 'مستوى الحماية الحالي', [el('dd', '', layersTxt(it.lv)), bars, el('p', 'sm', K.length ? K.join(' + ') : data.finale ? 'وصل بآخر يوم' : 'أول طبقة حماية بتوصل الحلقة الجاية')], 1);
  const b = el('button', 'cta', 'نسخ رابط خيمتي'); b.type = 'button'; b.onclick = async () => { const u = linkOf(it), ok = await copy(u); b.textContent = ok ? 'انتسخ الرابط' : u; if (ok) setTimeout(() => { b.textContent = 'نسخ رابط خيمتي'; }, 2200); };
  sheet(h, dl, ...hook('card', it).flat().filter(Boolean), b); history.replaceState(null, '', '?user=' + encodeURIComponent(uniq(it.t.name)));
}
const clean = v => uniq(String(v).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\s]/g, '').replace(/^(https?:\/\/)?(www\.)?(instagram|youtube)\.com\//i, '').replace(/[/?#].*$/, ''));
const near2 = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; let p = Array.from({length:b.length + 1}, (_, i) => i); for (let i = 1; i <= a.length; i++){ const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j-1] + 1, p[j-1] + (a[i-1] === b[j-1] ? 0 : 1)); p = n; } return p[b.length]; };
const like = (s, n) => T.items.map(it => { const u = uniq(it.t.name); return [it, u.startsWith(s) ? 0 : s.length > 2 && u.includes(s) ? 1 : s.length > 3 && near2(s, u) <= 2 ? 2 : 9]; }).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]);
function missing(s){
  select(null); const h = el('header'), a = el('a', 'cta', 'افتح صفحتنا عإنستغرام'); h.append(el('h2', '', data.finale ? 'هالاسم مش من المسافرين' : 'خيمتك لسا مش مبنية!'), closeBtn()); a.href = 'https://www.instagram.com/lamma.world/'; a.target = '_blank'; a.rel = 'noopener';
  const L = like(s, 3), kids = [h, el('p', '', data.finale ? `الرحلة خلصت مع ${T.items.length} مسافر. تأكد من كتابة اليوزر.` : 'تابع الصفحة واكتب بالتعليق: تم + شط أو جبل')]; if (L.length){ const r = el('div', 'alt'); for (const it of L){ const b = el('button', '', it.t.name); b.type = 'button'; b.onclick = () => openTent(it, true); r.append(b); } kids.push(el('p', 'sm', 'أو يمكن قصدك:'), r); }
  if (!data.finale) kids.push(el('p', 'sm', 'كتبت تعليقك؟ خيمتك بتطلع هون مع الحلقة الجاية.')); kids.push(a); sheet(...kids);
}
function search(v){ const s = clean(v); E('hints').hidden = true; if (!s){ E('q').focus(); return say('اكتب يوزرك أول'); } E('q').blur(); const it = T.items.find(x => uniq(x.t.name) === s); it ? openTent(it, true) : missing(s); }
E('find').addEventListener('submit', e => { e.preventDefault(); search(E('q').value); });
E('q').addEventListener('input', () => {
  E('q').dir = E('q').value ? 'ltr' : 'rtl';
  const s = clean(E('q').value), ul = E('hints'); ul.replaceChildren(); const L = s.length > 1 ? like(s, 4) : []; ul.hidden = !L.length;
  for (const it of L){ const li = el('li'), b = el('button'); b.type = 'button'; b.append(el('bdi', '', it.t.name), el('span', '', it.beach ? 'الشط' : 'الجبل')); b.onclick = () => { E('q').value = it.t.name; search(it.t.name); }; li.append(b); ul.append(li); }
});

/* ---------- صوت البحر والريح (بيشتغل بس لما ينضغط الزر) ---------- */
let AC = null, vol = null;
E('snd').addEventListener('click', () => {
  if (!AC){ const X = window.AudioContext || window.webkitAudioContext; if (!X) return; AC = new X(); vol = AC.createGain(); vol.gain.value = 0; vol.connect(AC.destination);
    const n = AC.sampleRate*6, bf = AC.createBuffer(2, n, AC.sampleRate); for (let c = 0; c < 2; c++){ const d = bf.getChannelData(c); let b = 0; for (let i = 0; i < n; i++){ b = (b + .02*(Math.random()*2 - 1))/1.02; d[i] = b*3.2; } for (let i = 0; i < 4000; i++) d[i] = d[i]*i/4000 + d[n - 4000 + i]*(1 - i/4000); }
    const lay = (type, f, g, lf, dep) => { const s = AC.createBufferSource(), q = AC.createBiquadFilter(), a = AC.createGain(), o = AC.createOscillator(), m = AC.createGain(); s.buffer = bf; s.loop = true; s.loopEnd = (n - 4000)/AC.sampleRate; q.type = type; q.frequency.value = f; a.gain.value = g; o.frequency.value = lf; m.gain.value = dep; o.connect(m).connect(a.gain); s.connect(q).connect(a).connect(vol); s.start(0, Math.random()*3); o.start(); };
    lay('lowpass', 520, .55, .11, .3); lay('bandpass', 1500, .5, .17, .4); lay('bandpass', 420, .4, .06, .25); }
  const on = E('snd').getAttribute('aria-pressed') !== 'true'; E('snd').setAttribute('aria-pressed', on); if (on) AC.resume(); vol.gain.setTargetAtTime(on ? .5 : 0, AC.currentTime, .4);
});
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : E('snd').getAttribute('aria-pressed') === 'true' && AC.resume(); });

/* ---------- الجودة حسب الجهاز ---------- */
let fT = 0, fN = 0, warm = 0; WEB.perf = ms => { if (ms > 250 || ++warm < 25) return; fT += ms; if (++fN < 45) return; const a = fT/fN; WEB.ms = a; fT = fN = 0; if (a > 27 && WEB.dpr > .8){ WEB.dpr = Math.max(.8, WEB.dpr - (a > 45 ? .5 : .25)); warm = 10; resize(); lensKey = ''; } };

/* ---------- البدء ---------- */
function start(){
  data = sanitize(DEFAULT); t = +data.webAt || (duelDay() ? 28.4 : data.duration*.62); const c = counts();
  const stat = E('stat'), num = (n, s) => [el('b', '', n), s]; stat.append(...num(c.all, ' مسافر'), el('i', '', '|'), ...(data.finale ? ['الناجي: ', el('b', '', '1')] : data.daysLeft > 0 ? ['باقي ', el('b', '', daysTxt(data.daysLeft)), ' للعاصفة'] : ['العاصفة اليوم!']));
  const fonts = document.fonts ? Promise.all(['700 40px "Readex Pro"'].map(f => document.fonts.load(f))) : Promise.resolve();
  Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(() => {
    buildTravelers(); palms.forEach(q => { q.g.visible = true; }); plug(); resize(); const v = view('all'); Object.assign(S, {r:v.r*1.3, az:v.az + .7, pol:v.pol - .12}); S.t.copy(v.t); lensKey = '';
    requestAnimationFrame(n => { last = n; frame(n); E('loading').classList.add('off'); const q = new URLSearchParams(location.search).get('user'); idle = false; go(v, 2.6);
      if (q) setTimeout(() => search(q), still ? 0 : 900); else setTimeout(() => { if (mode === 'all' && !sel) { idle = !fly; say('اسحب لتلف، قرّب بإصبعين، واضغط على أي خيمة', 6); } }, 2900); });
  });
}
/* ---------- الإضافات ---------- */
const API = {keep:[], badged:[], focus:false, THREE, LOOT, CLOTHS, ADDS, DRAW, paintCloth, makeLook, scene, camera, renderer, canvas, sky, palms, H, islandR, PC, caveD, caveX, gAt, rng, clamp, sm, lerp, mergeGeo, rod, canTex, rr, GLOWW, TS, SAFE:E('find'),
  T:() => T, S, walk, hook:(k, f) => HOOK[k].push(f), E, el, say, sheet, closeSheet, closeBtn, openTent, select, go, mk, nearTent, copy, uniq, linkOf, resize:() => { resize(); lensKey = ''; }, halo, goldSign};
function plug(){ const Q = window.JAZIRA_FEATURES || [], run = f => { try { f(API); } catch(e){ console.error('إضافة', f.name, e); } }; Q.forEach(run); window.JAZIRA_FEATURES = {push:run}; }
window.jazira = {S, T:() => T, WEB, walk, renderer, search, jump, data:() => data};
start();

}
})();
