/* Le film : des grains de lumière forment chaque photo, se défont, et forment la suivante. */
self.Film = (() => {
const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const N = innerWidth < 800 ? 22000 : 34000, FOV = 42, V = 10, D = V / 2 / Math.tan(FOV * Math.PI / 360);
const POLICE = '"Bricolage Grotesque",Arial,sans-serif';
/* [fond, lueur, grains] ; « photos » suit les couleurs de chaque photo */
const TEINTES = { photos: null, lagune: ['#050d3d', '#1f3cff', '#ffb27a'], mangue: ['#3a0d02', '#ff6a1f', '#ffe08a'], foret: ['#03211c', '#0e8a66', '#ffd76b'], orchidee: ['#1c0733', '#8a2be0', '#ffc2f0'], nuit: ['#07080c', '#3b4252', '#ffffff'] };
const image = (u) => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = u; });
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

return () => {
  const X = self.THREE; if (!X) return null;
  let R; try { R = new X.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch { return null; }
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.autoClear = false;
  const sc = new X.Scene(), cam = new X.PerspectiveCamera(FOV, 1, .1, 200), C = (x) => new X.Color(x); cam.position.z = D;
  const BRUIT = 'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}';

  /* fond */
  const uf = { a: { value: C(TEINTES.lagune[0]) }, b: { value: C(TEINTES.lagune[1]) }, t: { value: 0 }, k: { value: 0 }, c: { value: new X.Vector2(.5, .6) }, q: { value: 1 } };
  const fond = new X.Mesh(new X.PlaneGeometry(2, 2), new X.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: uf, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 a,b;uniform vec2 c;uniform float t,k,q;' + BRUIT + 'void main(){vec2 p=(u-c)*vec2(q,1.);float g=exp(-dot(p,p)*3.6)*(.62+k*.3);float v=n(u*vec2(3.*q,3.)+vec2(t*.05,-t*.09))*n(u*5.-t*.04);vec3 o=mix(a,b,g+v*.22);o=mix(o,a*.6,smoothstep(.35,0.,u.y)*.75);gl_FragColor=vec4(o+(h(u*917.+t)-.5)*.022,1.);}' })); fond.frustumCulled = false; fond.renderOrder = -10; sc.add(fond);

  /* photo sans cadre : ses bords s'effritent en grains */
  const VS = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const matPhoto = (doux) => new X.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { m: { value: null }, o: { value: 0 }, s: { value: new X.Vector2(1, 1) }, g: { value: C('#fff') }, d: { value: doux } }, vertexShader: VS, fragmentShader: 'varying vec2 u;uniform sampler2D m;uniform float o,d;uniform vec2 s;uniform vec3 g;' + BRUIT + 'void main(){vec2 e=min(u,1.-u)*s;float r=min(e.x,e.y);float k=smoothstep(0.,.5,r*1.5+(n(u*s*9.)-.62)*.55);vec3 c=texture2D(m,u).rgb;c=mix(c,c*g*1.5,d);gl_FragColor=vec4(c,k*o);}' });
  const G = new X.Group(), photo = new X.Mesh(new X.PlaneGeometry(1, 1), matPhoto(0)); photo.renderOrder = 1; photo.visible = false; sc.add(G); G.add(photo);

  /* défilé de petites photos au loin */
  const defile = new X.Group(); defile.renderOrder = -5; sc.add(defile); let mini = [];
  const plan = new X.PlaneGeometry(1, 1);

  /* grains */
  const geo = new X.BufferGeometry(), at = (n, k) => { const a = new X.BufferAttribute(new Float32Array(N * k), k); geo.setAttribute(n, a); return a; };
  const pos = at('position', 3), but = at('but', 3), ca = at('ca', 3), cb = at('cb', 3), ea = at('ea', 1), eb = at('eb', 1), al = at('al', 4);
  for (let i = 0; i < N * 4; i++) al.array[i] = Math.random();
  const nuage = (p, c, e) => { for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, r = 3 + Math.random() * 16; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = Math.sin(a) * r * .9; p[i * 3 + 2] = -14 + Math.random() * 18; c[i * 3] = .55; c[i * 3 + 1] = .65; c[i * 3 + 2] = 1; e[i] = 1; } };
  nuage(pos.array, ca.array, ea.array); but.array.set(pos.array); cb.array.set(ca.array); eb.array.fill(1);
  const u = { t: { value: 1 }, T: { value: 0 }, sa: { value: .06 }, sb: { value: .06 }, px: { value: 800 }, f: { value: 0 }, k: { value: 0 }, bat: { value: 0 }, flux: { value: new X.Vector3() }, doigt: { value: new X.Vector3(99, 99, 0) }, rot: { value: 0 } };
  const grains = new X.Points(geo, new X.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: u,
    vertexShader: 'attribute vec3 but,ca,cb;attribute float ea,eb;attribute vec4 al;uniform float t,T,sa,sb,px,f,k,bat,rot;uniform vec3 flux,doigt;varying vec3 c;varying float o;void main(){float q=clamp(t*1.7-al.x*.7,0.,1.);q=q*q*(3.-2.*q);float m=sin(q*3.14159);vec3 p=mix(position,but,q);vec3 z=al.yzw-.5;p+=m*(z*vec3(9.,9.,7.)+flux*(.3+al.y));float a=m*rot*(.4+al.z);p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;float e=mix(ea,eb,q);p.xy+=e*vec2(sin(T*.7+al.y*40.),cos(T*.6+al.z*40.))*.16*(.3+al.w);p*=1.+bat*k*.07;vec2 d=p.xy-doigt.xy;float w=exp(-dot(d,d)*.9)*doigt.z;p.xy+=normalize(d+.0001)*w*(.6+al.y);p.z+=w*2.2*al.w;c=mix(ca,cb,q);c+=(c*.6+.12)*(m+w*.5)+c*e*k*.35;o=mix(1.,max(e*(.35+.65*al.w),min(1.,w*1.6)),f);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(40.,mix(sa,sb,q)*(1.+m*al.w*.8+e*al.w*.5)*px/max(.5,-v.z));}',
    fragmentShader: 'varying vec3 c;varying float o;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.34,d)*o;if(a<.02)discard;gl_FragColor=vec4(c,a);}' }));
  grains.frustumCulled = false; grains.renderOrder = 2; G.add(grains);

  let hote, vu = true, mode = 'film', S = [], idx = -1, duree = 2.6, net = false, netO = 0, tenue = 0, jeton = 0, teinte = 'photos', texture = null, coeurs = [], vise = null, sens = 1, son = () => 0, energie = 0, dernier = 0, boucle = 0;
  const cache = new Map(), charge = (x) => { if (!cache.has(x)) { const p = image(x); p.catch(() => cache.delete(x)); cache.set(x, p); } if (cache.size > 14) cache.delete(cache.keys().next().value); return cache.get(x); };

  /* place de l'image selon l'écran : [largeur max, hauteur max, x, y] */
  const cadre = () => { const H = hote ? hote.clientHeight : 800, as = cam.aspect, W = V * as, un = V / H;
    if (mode === 'accueil') return as > 1 ? [W * .44, V * .86, W * .23, 0] : [W * .98, V * .6, 0, V * .17];
    if (mode === 'apercu') return [W * .96, V * .72, 0, V * .08];
    if (as > 1.15) return [W * .46, V - 130 * un, W * .2, 0];
    const haut = 62 * un, bas = 268 * un; return [W * .97, V - haut - bas, 0, (bas - haut) / 2]; };
  const hsl = (r, g, b) => { const c = new X.Color(r, g, b), o = {}; c.getHSL(o); return o; };
  const palette = (d) => { let x = 0, y = 0, p = 0; for (let i = 0; i < d.length; i += 28) { const o = hsl(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255), w = o.s * (1 - Math.abs(o.l * 2 - 1)); x += Math.cos(o.h * 6.283) * w; y += Math.sin(o.h * 6.283) * w; p += w; }
    if (p / (d.length / 28) < .05) return null; const h = (Math.atan2(y, x) / 6.283 + 1) % 1; return [new X.Color().setHSL(h, .62, .075), new X.Color().setHSL(h, .72, .36)]; };
  const versTeinte = (auto) => { const t = TEINTES[teinte]; vise = t ? [C(t[0]), C(t[1])] : auto || [C(TEINTES.lagune[0]), C(TEINTES.lagune[1])]; };
  const encre = () => (TEINTES[teinte] || TEINTES.lagune)[2];

  /* formes : chacune remplit but, cb, eb et rend la taille d'un grain */
  const formePhoto = (m) => { const [W, H, x0, y0] = cadre(), r = m.width / m.height, w = Math.min(W, H * r), h = w / r, co = Math.floor(Math.sqrt(N * r)), li = Math.floor(N / co), c = toile(co, li), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(m, 0, 0, co, li); const d = g.getImageData(0, 0, co, li).data;
    for (let i = 0; i < N; i++) { const j = i < co * li ? i : Math.floor(Math.random() * co * li), a = j % co, b = Math.floor(j / co), k = Math.min(a / co, 1 - a / co) * w, l = Math.min(b / li, 1 - b / li) * h, e = Math.max(0, 1 - Math.min(k, l) / .42);
      const s = e * e * (al.array[i * 4] ** 3) * 1.5; but.array[i * 3] = x0 + ((a + .5) / co - .5) * w * (1 + s * .22); but.array[i * 3 + 1] = y0 + (.5 - (b + .5) / li) * h * (1 + s * .16); but.array[i * 3 + 2] = e * (al.array[i * 4 + 1] - .3) * .7;
      for (let q = 0; q < 3; q++) cb.array[i * 3 + q] = d[j * 4 + q] / 255; eb.array[i] = Math.min(1, e); }
    photo.position.set(x0, y0, 0); photo.scale.set(w, h, 1); photo.material.uniforms.s.value.set(w, h); return { taille: w / co * 1.75, auto: palette(d), centre: [x0, y0] }; };
  const formeMots = (t) => { const [W, H, x0, y0] = cadre(), cw = 900, ch = Math.round(cw * H / W), c = toile(cw, ch), g = c.getContext('2d', { willReadFrequently: true }), mots = String(t).split(/\s+/); let corps = 260, L;
    for (; corps > 40; corps -= 8) { g.font = `800 ${corps}px ${POLICE}`; L = ['']; mots.forEach((m) => { const e = (L[L.length - 1] + ' ' + m).trim(); if (g.measureText(e).width > cw * .92 && L[L.length - 1]) L.push(m); else L[L.length - 1] = e; }); if (L.every((l) => g.measureText(l).width <= cw * .92) && L.length * corps * .98 < ch * .9) break; }
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((l, i) => g.fillText(l, cw / 2, ch / 2 + (i - (L.length - 1) / 2) * corps * .98));
    const d = g.getImageData(0, 0, cw, ch).data, P = []; for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) if (d[(y * cw + x) * 4 + 3] > 128) P.push(x, y); const k = C(encre()), bl = C('#fff'), n = P.length / 2;
    for (let i = 0; i < N; i++) { const j = n ? Math.floor(Math.random() * n) : 0, libre = !n || al.array[i * 4 + 2] > .93; but.array[i * 3] = libre ? (al.array[i * 4] - .5) * W * 1.6 : x0 + (P[j * 2] / cw - .5) * W; but.array[i * 3 + 1] = libre ? (al.array[i * 4 + 1] - .5) * V * 1.3 : y0 + (.5 - P[j * 2 + 1] / ch) * H; but.array[i * 3 + 2] = (al.array[i * 4 + 3] - .5) * (libre ? 6 : .35); const q = k.clone().lerp(bl, al.array[i * 4 + 1] ** 2); cb.array[i * 3] = q.r; cb.array[i * 3 + 1] = q.g; cb.array[i * 3 + 2] = q.b; eb.array[i] = libre ? 1 : .12; }
    return { taille: W * Math.sqrt(Math.max(1, n) * 4 / (cw * cw) / N) * 1.9 + .012, auto: null, centre: [x0, y0] }; };
  const formeCoeur = () => { const [W, H, x0, y0] = cadre(), k = Math.min(W * .8 / 33, H * .95 / 30), P = coeurs.length ? coeurs : [[1, .5, .3]];
    for (let i = 0; i < N; i++) { const a = Math.random() * 6.2832, bord = al.array[i * 4 + 2] < .3, r = bord ? 1 : Math.sqrt(Math.random()), z = Math.sqrt(1 - r * r * .96) * (Math.random() < .5 ? -1 : 1); but.array[i * 3] = x0 + 16 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 2.3 * r * k; but.array[i * 3 + 1] = y0 + ((13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * r + 2) * k; but.array[i * 3 + 2] = z * 5 * k; const q = P[Math.floor(Math.random() * P.length)]; for (let j = 0; j < 3; j++) cb.array[i * 3 + j] = Math.min(1, q[j] * 1.15 + .06); eb.array[i] = bord ? .22 : .12; }
    return { taille: k * .44, auto: null, centre: [x0, y0] }; };

  /* fige l'état présent comme point de départ */
  const fige = () => { const t = u.t.value; for (let i = 0; i < N; i++) { let q = Math.max(0, Math.min(1, t * 1.7 - al.array[i * 4] * .7)); q = q * q * (3 - 2 * q); for (let j = i * 3; j < i * 3 + 3; j++) { pos.array[j] += (but.array[j] - pos.array[j]) * q; ca.array[j] += (cb.array[j] - ca.array[j]) * q; } ea.array[i] += (eb.array[i] - ea.array[i]) * q; } u.sa.value += (u.sb.value - u.sa.value) * t; };
  const FLUX = [[7, 2, 3], [0, 9, 4], [-7, 1, 5], [0, -8, 6], [4, 5, 9]];
  const forme = async (s, i, vite) => { const j = ++jeton; let m = null; if (s.u) { try { m = await charge(s.u); } catch { s = { mots: '♥' }; } } else if (s.mots) { try { await document.fonts.load(`800 100px ${POLICE}`); } catch { /* police de secours */ } } if (j !== jeton) return;
    fige(); const r = m ? formePhoto(m) : s.coeur ? formeCoeur() : formeMots(s.mots || ''); u.sb.value = r.taille; versTeinte(r.auto); uf.c.value.set(.5 + r.centre[0] / (V * cam.aspect), .5 + r.centre[1] / V); [pos, but, ca, cb, ea, eb].forEach((a) => { a.needsUpdate = true; });
    const f = FLUX[i % FLUX.length]; u.flux.value.set(...f); sens = i % 2 ? -1 : 1; u.rot.value = sens * (s.coeur ? 2.4 : 1.1); G.userData.coeur = !!s.coeur; net = false; photo.visible = false; photo.material.uniforms.o.value = netO = 0; u.f.value = 0; tenue = 0; u.t.value = vite || calme ? 1 : 0; duree = s.coeur ? 3.4 : 2.5;
    texture?.dispose(); texture = null; if (m) { texture = new X.Texture(m); texture.minFilter = X.LinearFilter; texture.generateMipmaps = false; texture.needsUpdate = true; photo.material.uniforms.m.value = texture; } const p = S[i + 1]; if (p?.u) charge(p.u).catch(() => {}); };
  const prepare = async (urls) => { mini.forEach((o) => { defile.remove(o); o.material.uniforms.m.value?.dispose(); o.material.dispose(); }); mini = []; coeurs = []; const j = prepare.j = (prepare.j || 0) + 1, U = urls.slice(0, 12);
    const T = (await Promise.all(U.map(async (x) => { try { const m = await image(x), k = 180 / Math.max(m.width, m.height), c = toile(m.width * k, m.height * k), g = c.getContext('2d'); g.drawImage(m, 0, 0, c.width, c.height); return c; } catch { return null; } }))).filter(Boolean); if (j !== prepare.j || !T.length) return;
    T.forEach((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < 260; i++) { const q = Math.floor(Math.random() * d.length / 4) * 4, p = [d[q] / 255, d[q + 1] / 255, d[q + 2] / 255]; if (Math.max(...p) > .28) coeurs.push(p); } });
    if (calme) return; for (let i = 0; i < 16; i++) { const c = T[i % T.length], m = matPhoto(1), t = new X.CanvasTexture(c); t.minFilter = X.LinearFilter; t.generateMipmaps = false; m.uniforms.m.value = t; const o = new X.Mesh(plan, m), h = 2.6 + Math.random() * 1.6; o.scale.set(h * c.width / c.height, h, 1); m.uniforms.s.value.set(o.scale.x, h); o.position.set((i % 2 ? 1 : -1) * (1.5 + Math.random() * 7), -13 + i * 1.75, -7 - Math.random() * 7); o.rotation.z = (Math.random() - .5) * .5; o.vit = .5 + Math.random() * .5; o.renderOrder = -5; mini.push(o); defile.add(o); } };

  const taille = () => { if (!hote) return; const w = hote.clientWidth, h = hote.clientHeight; if (!w || !h) return; const avant = cam.aspect; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); uf.q.value = w / h; u.px.value = R.domElement.height / (2 * Math.tan(FOV * Math.PI / 360)); if (Math.abs(avant - cam.aspect) > .01 && idx >= 0 && S[idx]) forme(S[idx], idx, true); };
  const ro = new ResizeObserver(taille), vers = new X.Vector2(), but2 = { x: 99, y: 99, z: 0 };
  const touche = (e) => { const b = hote.getBoundingClientRect(); but2.x = ((e.clientX - b.left) / b.width - .5) * V * cam.aspect; but2.y = (.5 - (e.clientY - b.top) / b.height) * V; but2.z = e.type === 'pointermove' && e.pointerType === 'mouse' ? .55 : 1; vers.set(but2.x / (V * cam.aspect), but2.y / V); };
  const lache = () => { but2.z = 0; };
  const va = (i) => { idx = i; if (S[i]) forme(S[i], i); };
  const image1 = (now) => { requestAnimationFrame(image1); const dt = Math.min(.05, (now - dernier) / 1000); dernier = now; if (!hote || !vu || document.hidden) return; const T = now / 1000, a = 1 - Math.exp(-dt * 2.2);
    u.T.value = calme ? 0 : T; uf.t.value = T; energie += (Math.min(1, son() || 0) - energie) * Math.min(1, dt * 14); const k = calme ? 0 : energie || .35 * Math.max(0, Math.sin(T * 5.6)) ** 6; u.k.value = k; uf.k.value = k; u.bat.value = G.userData.coeur ? 1 : 0;
    u.t.value = Math.min(1, u.t.value + dt / duree); if (vise) { uf.a.value.lerp(vise[0], a); uf.b.value.lerp(vise[1], a); }
    if (texture && u.t.value >= .97 && !net) { net = true; photo.visible = true; } if (net) { netO = Math.min(1, netO + dt / .8); photo.material.uniforms.o.value = netO; u.f.value = netO; } tenue += dt;
    const z = calme ? 1 : 1 + Math.min(.05, tenue * .006); G.scale.set(z, z, 1); G.rotation.y += ((G.userData.coeur ? Math.sin(T * .6) * .45 : Math.sin(T * .35) * .05 + vers.x * .1) * (calme ? 0 : 1) - G.rotation.y) * a; G.rotation.x += ((calme ? 0 : -vers.y * .07) - G.rotation.x) * a;
    const d = u.doigt.value; if (d.x > 90 || (d.z < .02 && but2.z)) { d.x = but2.x; d.y = but2.y; } d.x += (but2.x - d.x) * Math.min(1, dt * 12); d.y += (but2.y - d.y) * Math.min(1, dt * 12); d.z += ((calme ? 0 : but2.z) - d.z) * Math.min(1, dt * 5);
    mini.forEach((o) => { o.position.y += dt * o.vit * (1.1 + k); if (o.position.y > 15) o.position.y = -13; o.material.uniforms.o.value = .34 * Math.min(1, (15 - Math.abs(o.position.y)) / 5); o.material.uniforms.g.value.copy(uf.b.value); });
    if (mode !== 'film' && S.length > 1 && tenue > (calme ? 6 : 6.4) && u.t.value >= 1) { boucle = (idx + 1) % S.length; tenue = 0; va(boucle); }
    R.clear(); R.render(sc, cam); };
  requestAnimationFrame(image1);
  return { TEINTES, va, voir: (v) => { vu = v; }, son: (f) => { son = f; },
    pose: (h, m) => { if (hote) { ro.unobserve(hote); hote.removeEventListener('pointermove', touche); hote.removeEventListener('pointerdown', touche); ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => hote.removeEventListener(e, lache)); } hote = h; mode = m; h.prepend(R.domElement); h.addEventListener('pointermove', touche); h.addEventListener('pointerdown', touche); ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => h.addEventListener(e, lache)); ro.observe(h); taille(); },
    charge: (scenes, urls, t) => { S = scenes; teinte = t in TEINTES ? t : 'photos'; idx = -1; tenue = 0; versTeinte(); return prepare(urls); }, etat: () => ({ idx, t: u.t.value, net, netO }) };
}; })();
