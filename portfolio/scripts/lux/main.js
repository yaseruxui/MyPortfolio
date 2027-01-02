import * as T from 'three';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const canvas = document.querySelector('canvas');
const sections = [...document.querySelectorAll('main > section')];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;

/* one light per scene: the room takes the colour of the product standing in it */
const ROOM = ['#3a2a20', '#0f2f9c', '#4a1f86', '#7d6a58', '#3a2a20'].map((c) => new T.Color().setStyle(c, T.LinearSRGBColorSpace));
const LAMP = ['#ffe0c6', '#9fc0ff', '#d9b4ff', '#ffe2c4', '#ffe0c6'].map((c) => new T.Color().setStyle(c, T.LinearSRGBColorSpace));

let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.documentElement.classList.add('ready', 'nogl'); throw e; } // the page stays readable without 3D
renderer.outputColorSpace = T.LinearSRGBColorSpace; // the shaders below work in display space
renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 800 ? 1.75 : 2));
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, 0.1, 60);
cam.position.z = 10;
const H = 2 * 10 * Math.tan(Math.PI / 12); // world height visible at z = 0

const loader = new T.TextureLoader();
const aniso = renderer.capabilities.getMaxAnisotropy();
const tex = (f) => loader.loadAsync(f).then((t) => { t.anisotropy = aniso; t.colorSpace = T.NoColorSpace; return t; });
const cells = `float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  /* when (0..1) this spot of the portrait lets go: fine grain, from the top down */
  float leave(vec2 u){return clamp(.16*vn(u*vec2(5.,7.))+.30*vn(u*vec2(150.,225.))+.54*(1.-u.y)*.9+.02,0.,1.);}`;
const noise = `float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;

/* ---------- studio for the metal: dark room, long softboxes ---------- */
function studio() {
  const s = new T.Scene();
  const box = (w, h, x, y, z, i) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  s.add(new T.Mesh(new T.SphereGeometry(20), new T.MeshBasicMaterial({ color: 0x16161a, side: T.BackSide })));
  box(1.6, 14, -7, 1, 4, 11); box(1, 12, 3.5, 0, 8, 5); box(1, 12, -2.5, 1, 9, 4); box(0.5, 14, 8, 0, 1, 7); box(10, 1, 0, 8, -2, 6); box(2.4, 9, 6, 2, -6, 3);
  const g = new T.PMREMGenerator(renderer);
  return g.fromScene(s, 0.015).texture;
}

/* ---------- pieces ---------- */
function roomMesh() {
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { c: { value: new T.Color() }, at: { value: new T.Vector2() }, asp: { value: 1 }, k: { value: 1 }, t: { value: 0 } },
    vertexShader: `varying vec2 v; void main(){v=position.xy; gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `varying vec2 v; uniform vec3 c; uniform vec2 at; uniform float asp,k,t; ${noise}
      void main(){ vec2 d=(v-at)*vec2(asp,1.); float r=dot(d,d); float g=.62*exp(-r*.85)+.22*exp(-r*.22);
      g*=mix(1.,smoothstep(-1.3,.2,v.y),.6);
      vec3 col=vec3(.017,.015,.016)+c*g*k; col+=(hash(gl_FragCoord.xy+t)-.5)*.014; gl_FragColor=vec4(col,1.);}`,
  }));
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

/* a word, lit by the same lamp as whatever stands in front of it */
function word(text, px = 900, weight = 400) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = `${weight} ${px}px "Thm Serif"`;
  x.font = font; x.direction = 'rtl';
  const lines = text.split('\n'), lead = px * 1.02, mt = { width: Math.max(...lines.map((l) => x.measureText(l).width)) }, pad = px * 0.12;
  const k = Math.min(1, 4000 / (mt.width + pad * 2));
  c.width = Math.ceil((mt.width + pad * 2) * k); c.height = Math.ceil((px * 1.75 + lead * (lines.length - 1)) * k);
  x.setTransform(k, 0, 0, k, 0, 0); x.font = font; x.direction = 'rtl'; x.textAlign = lines.length > 1 ? 'right' : 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
  lines.forEach((l, i) => x.fillText(l, lines.length > 1 ? mt.width + pad : (mt.width + pad * 2) / 2, px * 1.12 + lead * i));
  const t = new T.CanvasTexture(c); t.anisotropy = aniso; t.colorSpace = T.NoColorSpace;
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { m: { value: t }, lp: { value: new T.Vector3() }, lc: { value: new T.Color() }, k: { value: 1 }, o: { value: 1 } },
    vertexShader: `varying vec2 u; varying vec3 w; void main(){u=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec2 u; varying vec3 w; uniform sampler2D m; uniform vec3 lp,lc; uniform float k,o;
      void main(){ float a=texture2D(m,u).a; float d=distance(w.xy,lp.xy); float l=.3+.9*exp(-d*d*.16);
      vec3 c=mix(vec3(.93,.89,.85),lc,.35)*l*k; gl_FragColor=vec4(c,a*o);}`,
  }));
  m.userData.asp = c.width / c.height; m.userData.ink = (mt.width) / (mt.width + pad * 2);
  m.renderOrder = -5;
  return m;
}
/* width is that of the ink, not of the texture */
const fit = (m, w) => { const W = w / m.userData.ink; m.scale.set(W, W / m.userData.asp, 1); };

async function portrait() {
  const [map, nor, dep] = await Promise.all([tex('yaser.webp'), tex('normal.webp'), tex('depth.webp')]);
  return new T.Mesh(new T.PlaneGeometry(1024 / 1536, 1), new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { map: { value: map }, nor: { value: nor }, dep: { value: dep }, lp: { value: new T.Vector3() }, lc: { value: new T.Color() }, rc: { value: new T.Color() }, k: { value: 0 }, dis: { value: 0 }, look: { value: new T.Vector2() } },
    vertexShader: `varying vec2 u; varying vec3 w; void main(){u=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec2 u; varying vec3 w; uniform sampler2D map,nor,dep; uniform vec3 lp,lc,rc; uniform float k,dis; uniform vec2 look; ${cells}
      void main(){
        float z=texture2D(dep,u).r; vec2 q=u-look*(z-.55)*.022;
        vec4 a=texture2D(map,q); vec3 n=normalize(texture2D(nor,q).xyz*2.-1.);
        vec3 P=vec3(w.xy,w.z+z*.9); vec3 L=lp-P; float d2=dot(L,L); L=normalize(L);
        float lit=clamp(dot(normalize(n*vec3(.62,.62,1.)),L)*.72+.28,0.,1.)/(1.+d2*.16);
        float rim=pow(1.-clamp(n.z,0.,1.),1.6)*smoothstep(-.2,.7,-n.x*.8+n.y*.6);
        vec3 al=pow(a.rgb,vec3(1.22));
        vec3 c=al*(.045+lc*lit*2.05*k)+rc*rim*.55*(.25+.75*k);
        float f=smoothstep(.0,.3,q.y); float gone=smoothstep(0.,.07,dis*1.08-leave(u)); c+=lc*.12*gone*(1.-gone)*4.*a.a;
        gl_FragColor=vec4(c*mix(.15,1.,f),(1.-gone)*a.a*smoothstep(0.,.12,q.y)*smoothstep(1.,.8,q.x)*smoothstep(0.,.03,q.x));
      }`,
  }));
}

/* the portrait as points of light; they gather into the face, later stream into the first phone's screen */
function dust(face, shot, small) {
  const rows = small ? 165 : 230, cols = Math.round(rows * 2 / 3), n = rows * cols;
  const A = new Float32Array(n * 3), B = new Float32Array(n * 3), R4 = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    A.set([((i % cols) + Math.random()) / cols, (Math.floor(i / cols) + Math.random()) / rows, 0], i * 3);
    B.set([Math.random(), Math.random(), 0], i * 3);
    R4.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(A, 3)); g.setAttribute('to', new T.BufferAttribute(B, 3)); g.setAttribute('r', new T.BufferAttribute(R4, 4));
  const fu = face.material.uniforms;
  const m = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { map: fu.map, dep: fu.dep, lc: fu.lc, lp: fu.lp, shot: { value: shot }, mA: { value: new T.Matrix4() }, mB: { value: new T.Matrix4() }, dis: fu.dis, go: { value: 0 }, intro: { value: 0 }, end: { value: 0 }, px: { value: 3 }, t: { value: 0 }, scr: { value: new T.Vector3(PW - 0.125, PH - 0.125, D / 2 + 0.01) } },
    vertexShader: `attribute vec3 to; attribute vec4 r; uniform sampler2D map,dep,shot; uniform mat4 mA,mB; uniform vec3 lc,lp,scr; uniform float dis,go,intro,end,px,t; varying vec4 vc; ${cells}
      void main(){
        vec2 u=position.xy; vec4 a=texture2D(map,u); float z=texture2D(dep,u).r;
        vec3 pa=(mA*vec4((u.x-.5)*.66667,u.y-.5,z*.05,1.)).xyz, pb=(mB*vec4((to.xy-.5)*scr.xy,scr.z,1.)).xyz;
        float lv=leave(u), out1=smoothstep(0.,.07,dis*1.08-lv);
        float e=clamp((go*1.5-lv*.3-r.x*.2),0.,1.); e=e*e*(3.-2.*e);
        vec3 p=mix(pa,pb,e); float mid=sin(3.14159*e);
        float an=r.y*6.283+t*.5+e*4.;
        p+=mid*vec3(cos(an)*(.25+r.z*1.1),.5+sin(an)*(.2+r.w*.9),.6+r.x*1.6);
        float far=1.-intro; p+=far*far*vec3((r.x-.5)*9.,(r.y-.5)*6.,(r.z-.3)*5.);
        p.xy+=vec2(sin(t*1.3+r.x*40.),cos(t*1.1+r.y*40.))*.012*out1;
        float d=distance(pa,lp); vec3 lit=pow(a.rgb,vec3(1.1))*(.2+lc*1.9/(1.+d*d*.16));
        vec3 s=texture2D(shot,to.xy).rgb;
        vc=vec4(mix(lit,s,smoothstep(.35,.95,e))+lc*mid*.22,step(.55,a.a)*out1*smoothstep(.02,.2,u.y)*smoothstep(1.,.88,u.x)*(1.-end)*mix(.0,1.,smoothstep(0.,.35,intro)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=vc.a<.01?0.:px*mix(.8+r.w*.5,1.15,e)*10./gl_Position.w;
      }`,
    fragmentShader: `varying vec4 vc; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vc.rgb,vc.a*smoothstep(.5,.34,d)); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 5;
  return m;
}

function rrect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
const PW = 1.56, PH = 3.3, R = 0.25, D = 0.15;
const bodyGeo = new T.ExtrudeGeometry(rrect(PW - 0.07, PH - 0.07, R - 0.03), { depth: D - 0.07, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 6, curveSegments: 20 }).center();
const flat = (w, h, r) => { const g = new T.ShapeGeometry(rrect(w, h, r), 20), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
const bezelGeo = flat(PW - 0.045, PH - 0.045, R - 0.022), screenGeo = flat(PW - 0.125, PH - 0.125, R - 0.06);

function phone(map, metal) {
  const g = new T.Group();
  const steel = new T.MeshPhysicalMaterial({ color: metal, metalness: 1, roughness: 0.24, envMapIntensity: 1.5 });
  g.add(new T.Mesh(bodyGeo, steel));
  const bez = new T.Mesh(bezelGeo, new T.MeshBasicMaterial({ color: 0x020203 })); bez.position.z = D / 2 + 0.001;
  const scr = new T.Mesh(screenGeo, new T.MeshBasicMaterial({ map })); scr.position.z = D / 2 + 0.003;
  const glass = new T.Mesh(bezelGeo, new T.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.04, envMapIntensity: 1.1, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false })); glass.position.z = D / 2 + 0.006;
  g.add(bez, scr, glass);
  const btn = (x, y, h) => { const b = new T.Mesh(new T.BoxGeometry(0.03, h, 0.05), steel); b.position.set(x, y, 0); g.add(b); };
  btn(PW / 2, 0.45, 0.44); btn(-PW / 2, 0.55, 0.27); btn(-PW / 2, 0.2, 0.27); btn(-PW / 2, 0.95, 0.14);
  g.userData.scr = scr.material; g.userData.steel = steel; g.userData.glass = glass.material;
  return g;
}

/* ---------- build ---------- */
async function start() {
  await Promise.all([document.fonts.load('400 100px "Thm Serif"', 'ياسر'), document.fonts.load('300 20px "Thm Sans"', 'ياسر')]);
  const P = [['sekaa', 0x8d98ad], ['dhofar', 0x6d6478], ['silana', 0xb5a491]];
  const [face, ...shots] = await Promise.all([portrait(), ...P.flatMap(([n]) => ['', 1, 2].map((i) => tex(`${n}${i}.webp`)))]);
  const env = studio(); scene.environment = env;
  const room = roomMesh(); scene.add(room);

  const first = word('ياسر'), last = word('أحمد'), full = word('ياسر أحمد');
  const end = word('لنبدأ.');
  const names = ['سكة', innerWidth < innerHeight * 0.9 ? 'مواسم ظفار' : 'مواسم\nظفار', 'سلعنا'].map((n) => word(n));
  first.position.z = last.position.z = full.position.z = -1.2; end.position.z = -1.2;
  names.forEach((n) => (n.position.z = -2.4));
  face.renderOrder = 2;
  scene.add(first, last, full, end, face, ...names);

  const sets = P.map(([, metal], i) => {
    const g = new T.Group(), ph = [0, 1, 2].map((k) => phone(shots[i * 3 + k], metal));
    ph.forEach((p) => g.add(p)); g.userData.ph = ph; scene.add(g);
    return g;
  });

  const pts = dust(face, shots[0], innerWidth < 800); scene.add(pts);
  const day = document.querySelector('.day'), lines = [...document.querySelectorAll('.say')], reel = document.querySelector('.reel'), track = reel.querySelector('.track');
  lines.forEach((p) => { p.innerHTML = p.textContent.trim().split(/\s+/).map((w) => `<span>${w}</span>`).join(' '); });

  /* ---------- layout ---------- */
  let asp = 1, tall = false, centres = [];
  const size = () => {
    const w = innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false); asp = w / h; cam.aspect = asp; cam.updateProjectionMatrix(); tall = asp < 0.9;
    room.material.uniforms.asp.value = asp;
    pts.material.uniforms.px.value = (h / (innerWidth < 800 ? 165 : 230)) * 0.98 * renderer.getPixelRatio();
    // the gallery scrolls sideways: the section is as tall as the way the track has to travel
    const way = track.scrollWidth - reel.clientWidth; reel.style.height = still || tall ? '' : `${h + way}px`; reel.dataset.way = way;
    centres = sections.map((s) => s.offsetTop + s.offsetHeight / 2);
    const V = H * asp;
    first.visible = last.visible = !tall; full.visible = tall;
    const z = (10 + 1.2) / 10;
    // both words share one type size, so the shorter one is not blown up
    const unit = Math.min(V * 0.275, 3.1) * z;
    fit(first, unit); last.scale.copy(first.scale); last.scale.x = (first.scale.y) * last.userData.asp;
    fit(full, V * 0.9 * z);
    fit(end, (tall ? V * 0.72 : Math.min(V * 0.37, 3.7)) * z);
    const zn = 1.24;
    names.forEach((n, i) => fit(n, (tall ? V * [0.56, 0.86, 0.66][i] : Math.min(V * [0.34, 0.33, 0.37][i], [3.3, 3.2, 3.6][i])) * zn));
  };
  addEventListener('resize', size); size(); document.fonts.ready.then(size);

  /* ---------- input ---------- */
  const ptr = new T.Vector2(0.35, 0.25), look = new T.Vector2(), lamp = new T.Vector3(3, 2, 2.4);
  let moved = false;
  if (fine) addEventListener('pointermove', (e) => { moved = true; ptr.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); }, { passive: true });
  const LAST = centres.length - 1;
  const index = () => {
    // the daylight chapter slides over the stage; the scene changes behind it
    const b = day.getBoundingClientRect();
    if (b.top < innerHeight) return b.bottom > innerHeight ? LAST - 1 + 0.12 * (b.top < 0 ? 1 : 1 - b.top / innerHeight) : mix(LAST - 0.45, LAST, clamp(1 - b.bottom / innerHeight));
    const y = scrollY + innerHeight / 2;
    if (y <= centres[0]) return 0;
    for (let i = 1; i < centres.length; i++) if (y < centres[i]) return i - 1 + (y - centres[i - 1]) / (centres[i] - centres[i - 1]);
    return centres.length - 1;
  };

  let s = index(), t0 = performance.now(), prev = t0;
  const lc = new T.Color(), rc = new T.Color();
  /* -1 below the frame, 0 on stage, 1 above it; holds still around the middle */
  const stage = (i) => { const d = s - i, a = Math.abs(d); return Math.sign(d) * Math.pow(ss(0.1, 1, a), 1.1); };

  const daylight = (b, vh) => {
    lines.forEach((p) => {
      const q = p.getBoundingClientRect(), on = still ? 1 : clamp((vh * 0.86 - q.top) / (vh * 0.5 + q.height * 0.4)), ws = p.children;
      for (let n = 0; n < ws.length; n++) ws[n].style.opacity = (0.14 + 0.86 * clamp(on * (ws.length + 2) - n)).toFixed(2);
    });
    if (!still && !tall) { const q = reel.getBoundingClientRect(), way = +reel.dataset.way; track.style.transform = `translate3d(${(clamp(-q.top / Math.max(1, q.height - vh)) * way).toFixed(1)}px,0,0)`; }
  };

  let slow = 0;
  function frame(now) {
    const raw = now - prev, dt = Math.min(0.05, raw / 1000); prev = now;
    // weaker graphics card: trade sharpness for a steady frame rate
    slow = raw > 26 && raw < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 45 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() * 0.8)); slow = 0; size(); }
    const t = (now - t0) / 1000;
    const b = day.getBoundingClientRect(), vh = innerHeight;
    document.documentElement.classList.toggle('on-day', b.top < 44 && b.bottom > 44);
    if (b.top < vh && b.bottom > 0) daylight(b, vh);
    if (b.top <= 0 && b.bottom >= vh) { s = index(); return; } // nothing of the stage shows
    s = still ? index() : mix(s, index(), 1 - Math.exp(-dt * 7));
    const i = clamp(Math.floor(s), 0, ROOM.length - 2), f = ss(0.25, 0.75, s - i);
    const on = still ? 1 : ss(0.35, 2.6, t); // the lamp comes up once

    // the lamp: follows the pointer, or drifts slowly on its own
    const auto = !moved && !still;
    const px = auto ? 0.45 + Math.sin(t * 0.45) * 0.5 : ptr.x, py = auto ? 0.3 + Math.cos(t * 0.37) * 0.25 : ptr.y;
    look.lerp(new T.Vector2(still ? 0 : px, still ? 0 : py), 1 - Math.exp(-dt * 4));
    lamp.lerp(new T.Vector3(look.x * H * asp * 0.5 * (tall ? 1.1 : 0.62), look.y * H * 0.5 + 0.25, 2.5), 1 - Math.exp(-dt * 6));
    lc.copy(LAMP[i]).lerp(LAMP[i + 1], f); rc.copy(ROOM[i]).lerp(ROOM[i + 1], f);

    const ru = room.material.uniforms;
    ru.c.value.copy(rc); ru.k.value = mix(0.15, 1, on); ru.t.value = (t * 7) % 1;
    const inWork = ss(0.4, 1, s) * (1 - ss(3, 3.6, s));
    ru.at.value.set(mix(0.12, tall ? 0 : -0.42, inWork) + look.x * 0.08, mix(0.12, tall ? 0.25 : 0.05, inWork) + look.y * 0.06);

    // portrait: opens the page and comes back at the end
    const a0 = stage(0), a4 = stage(4), go = still ? 0 : ss(0.06, 0.94, s), out = s < 2 ? (still ? a0 : a0 * 0.16) : a4;
    const ph = tall ? H * 0.9 : H * 1.06;
    face.visible = s < 0.98 || s > 3.02;
    face.scale.setScalar(ph * (1 + Math.abs(out) * 0.12));
    const fx = s < 2 ? 0.14 : tall ? 0 : -H * asp * 0.24;
    face.position.set(fx * (tall ? 0.6 : 1), (tall ? -H * 0.045 : -H / 2 + ph / 2 - H * 0.02) + out * (out > 0 ? 1.6 : 2.4), 0);
    const fu = face.material.uniforms;
    const gather = still ? 1 : ss(0.1, 2.5, t); fu.dis.value = Math.max(still ? 0 : 1 - ss(1.5, 3, t), s < 2 && !still ? ss(0.04, 0.5, s) : 0);
    fu.k.value = on * (1 - Math.abs(out)) ** 2; fu.lc.value.copy(lc); fu.rc.value.copy(rc).multiplyScalar(2.2 * (1 - Math.abs(out))); fu.lp.value.copy(lamp); fu.look.value.copy(look);
    fu.lp.value.x = Math.max(lamp.x, -0.7); // the photo is lit from the right, so the lamp never crosses far over

    const wordUp = (m, o, x, y, k = 1) => {
      m.position.x = x + look.x * -0.07; m.position.y = y + o * 5.4 + look.y * -0.04;
      const u = m.material.uniforms; u.lp.value.copy(lamp); u.lc.value.copy(lc); u.k.value = k; u.o.value = 1 - ss(0.25, 0.7, Math.abs(o));
    };
    const V = H * asp, zf = 1.12, head = H * 0.19, xr = (head + 0.06) * zf + first.scale.x * first.userData.ink / 2, xl = -(head - 0.2) * zf - last.scale.x * last.userData.ink / 2, ny = tall ? H * 0.275 : H * 0.05;
    wordUp(first, a0, xr, ny, on); wordUp(last, a0, xl, ny, on); wordUp(full, a0, 0, ny, on);
    first.visible = last.visible = !tall && s < 1; full.visible = tall && s < 1;
    end.visible = s > 3; wordUp(end, a4, tall ? 0 : V * 0.2, tall ? H * 0.31 : H * 0.12);

    const pu = pts.material.uniforms; pts.visible = !still && s < 1 && fu.dis.value > 0;
    if (pts.visible) { face.updateMatrixWorld(); pu.mA.value.copy(face.matrixWorld); pu.go.value = go; pu.intro.value = gather; pu.end.value = ss(0.9, 1, s); pu.t.value = t; }

    sets.forEach((g, n) => {
      const o = stage(n + 1), vis = Math.abs(o) < 0.995; g.visible = names[n].visible = vis;
      if (!vis) return;
      const dim = 1 - ss(0.35, 1, Math.abs(o));
      const sc = tall ? Math.min(1, (V / 2.68) * 0.92) * 0.78 : Math.min(1.16, asp / 1.5);
      g.scale.setScalar(sc);
      g.position.set(tall ? 0 : -V * 0.2, (tall ? H * 0.035 : 0) + o * 6.2 + (still ? 0 : Math.sin(t * 0.7 + n) * 0.035), 0);
      g.rotation.set(-look.y * 0.07 - o * 0.25, look.x * 0.16, 0);
      const spread = 1 - Math.abs(o);
      const turn = [[0.42, 0, 0.5, 0], [0.62, -1.34, -0.95, -0.16], [0.16, 1.3, -1.25, 0.12]];
      g.userData.ph.forEach((p, k) => {
        const [ry, x, z, y] = turn[k];
        p.position.set(x * mix(0.2, 1, spread) * (tall ? 0.74 : 1), y, z * mix(0.4, 1, spread));
        p.rotation.set(0, ry - o * 1.5 * (k ? 0.8 : 1), 0);
        const b = (k ? 0.34 : 0.97) * mix(0.12, 1, dim); const lit = n || k || still ? b : b * ss(0.6, 0.9, s); p.userData.scr.color.setRGB(lit, lit, lit);
        p.userData.steel.envMapIntensity = (k ? 0.9 : 1.7); p.userData.glass.envMapIntensity = k ? 0.3 : 0.7;
      });
      wordUp(names[n], o * 0.8, tall ? 0 : V * 0.27, tall ? H * 0.375 : H * [0.14, 0.13, 0.14][n], 0.95);
    });

    if (pts.visible) { const p = sets[0].userData.ph[0]; sets[0].updateMatrixWorld(true); pu.mB.value.copy(p.matrixWorld); }
    sections.forEach((el, n) => { const d = Math.abs(s - n); el.style.setProperty('--on', ((1 - (n ? ss(0.16, 0.5, d) : ss(0.03, 0.16, d))) * (n === LAST - 1 ? 1 - ss(0.1, 0.45, 1 - b.top / vh) : 1)).toFixed(3)); el.classList.toggle('live', d < 0.45); });
    document.documentElement.classList.toggle('at-top', s < 0.5);
    renderer.render(scene, cam);
  }
  // tabbing to a card brings it into view
  track.addEventListener('focusin', (e) => {
    if (still || tall || !e.target.matches(':focus-visible')) return;
    reel.querySelector('.pin').scrollLeft = 0;
    const c = e.target.parentElement, from = track.getBoundingClientRect().right - c.getBoundingClientRect().right;
    scrollTo({ top: day.offsetTop + reel.offsetTop + Math.min(+reel.dataset.way, Math.max(0, from - innerWidth * 0.2)) });
  });
  renderer.setAnimationLoop(frame);
  document.documentElement.classList.add('ready');
  document.addEventListener('visibilitychange', () => { renderer.setAnimationLoop(document.hidden ? null : frame); prev = performance.now(); });
  // keyboard and menu jumps land on the middle of a scene
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const el = document.querySelector(a.hash), y = el === day ? el.offsetTop : el.offsetTop + el.offsetHeight / 2 - innerHeight / 2; scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' }); }));
}
start().catch((e) => { console.error(e); document.documentElement.classList.add('ready', 'nogl'); });
