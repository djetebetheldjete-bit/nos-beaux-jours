{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const svg=(w,h,s)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${s}</svg>`)}")`;
const R=(x,y,w,h,f)=>`<rect x='${x}' y='${y}' width='${w}' height='${h}' fill='${f}'/>`,O=(x,y,r,f)=>`<circle cx='${x}' cy='${y}' r='${r}' fill='${f}'/>`;
const kita=(a,b,c,d)=>R(0,0,56,56,a)+[0,1,2,3].map(i=>R(0,i*7,28,3.5,i%2?b:c)+R(28+i*7,28,3.5,28,i%2?b:d)).join('')+R(39,7,7,14,b)+R(35,10,15,7,b)+R(11,35,7,14,c)+R(7,39,15,7,c);
const T={
kita:['Kita',svg(56,56,kita('#7d0f33','#ffc531','#1d6b4f','#fff1d6'))],
cible:['Disques',svg(64,64,R(0,0,64,64,'#ffc531')+[[32,32],[0,0],[64,0],[0,64],[64,64]].map(p=>O(...p,21,'#c4213f')+O(...p,15,'#fff1d6')+O(...p,10,'#17355c')+O(...p,4,'#ffc531')).join(''))],
fleur:['Hibiscus',svg(72,72,R(0,0,72,72,'#17355c')+[[18,18],[54,54]].map(([x,y])=>[0,72,144,216,288].map(a=>`<ellipse cx='${x}' cy='${y-9}' rx='6.5' ry='10' fill='#f2546b' transform='rotate(${a} ${x} ${y})'/>`).join('')+O(x,y,4,'#ffc531')).join('')+O(54,18,4,'#ffd9df')+O(18,54,4,'#ffd9df'))],
coeur:['Cœurs',svg(48,48,R(0,0,48,48,'#ff8fa0')+[[12,8],[36,32]].map(([x,y])=>`<path transform='translate(${x-10} ${y-3})' d='M10 17C-6 5 4-3 10 4 16-3 26 5 10 17Z' fill='#7d0f33'/>`).join(''))]};
const M={kora:['Cordes douces',.3,[0,4,7,9,12,9,7,4,2,5,9,12,14,12,9,5]],nuit:['Nuit calme',.52,[0,7,12,16,12,7,-3,4,9,12,9,4]],fete:['Joyeuse',.2,[0,7,4,7,12,7,9,7,5,9,12,9,14,12,9,7]],non:['Sans musique',0,[]]};
const seal=`<svg viewBox="0 0 100 100" style="width:100%;display:block"><path d="M50 3c14-2 21 7 31 12s15 17 14 29 3 22-7 33-22 18-36 18-28-3-37-15S3 57 5 43 13 19 25 12 40 4 50 3Z" fill="#560820"/><path d="M50 1c14-2 21 7 31 12s14 16 13 28 3 22-7 33-22 17-36 17-27-3-36-15S4 55 6 41 14 17 26 10 40 2 50 1Z" fill="#b3173f"/><circle cx="50" cy="46" r="31" fill="#99102f"/><path d="M50 66C18 44 36 24 50 38 64 24 82 44 50 66Z" fill="#d63a5e"/><path d="M21 32c5-9 13-14 22-16" stroke="#f0809a" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;

const ph=n=>'/photos/'+n+'.jpg';
const offert=(/^\/c\/([\w-]{22})$/.exec(location.pathname)||[])[1];
const base=()=>({to:'Awa',from:'Yao',tis:'kita',mus:'kora',own:'',end:'Et le plus beau reste à venir',list:[
{d:'Mars 2022',t:'Notre premier pique-nique',x:'Tu avais apporté l\'ananas, moi j\'avais oublié les couteaux. On a ri tout l\'après-midi.',p:[ph('piquenique')],v:''},
{d:'Août 2023',t:'Le même pagne',x:'La première fois qu\'on s\'est habillés pareil. Tout le monde a compris.',p:[ph('pagne')],v:''},
{d:'Avril 2024',t:'Le mariage de ton cousin',x:'On devait rester une heure. On est partis les derniers.',p:[ph('costume'),ph('calin')],v:''},
{d:'Décembre 2024',t:'Nos pas sur le sable',x:'On n\'a presque pas parlé ce soir-là. Je n\'ai rien oublié.',p:[ph('plage')],v:''},
{d:'Novembre 2025',t:'Nos familles réunies',x:'Quand ma mère t\'a appelée « ma fille », j\'ai su que tout était à sa place.',p:[ph('dot')],v:''},
{d:'Aujourd\'hui',t:'Toi et moi',x:'Je te choisirais encore, dès le premier jour.',p:[ph('soleil')],v:''}]});
let S=base(),undo,db,world,ac,gain,timer,muted=false,own,voice,stops=[],at=-1,wait,playing=false,gone=[];
/* sauvegarde sur ce téléphone */
const store=()=>new Promise(r=>{try{const q=indexedDB.open('histoire',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
let late;const save=()=>{if(offert)return;clearTimeout(late);late=setTimeout(()=>{try{db?.transaction('k','readwrite').objectStore('k').put(JSON.parse(JSON.stringify(S)),'s')}catch{}},250)};
const load=()=>new Promise(r=>{if(!db)return r();const q=db.transaction('k').objectStore('k').get('s');q.onsuccess=()=>r(q.result);q.onerror=()=>r()});
const small=f=>new Promise((ok,no)=>{const u=URL.createObjectURL(f),m=new Image();m.onerror=no;m.onload=()=>{const k=Math.min(1,1000/Math.max(m.width,m.height)),c=el('canvas');c.width=m.width*k;c.height=m.height*k;c.getContext('2d').drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82))};m.src=u});
const read=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
const LIM=90;
const wav=async(f,max)=>{audio();const b=await ac.decodeAudioData(await f.arrayBuffer()),n=Math.min(b.duration,max),o=new (self.OfflineAudioContext||webkitOfflineAudioContext)(1,Math.ceil(n*16000),16000),s=o.createBufferSource();s.buffer=b;s.connect(o.destination);s.start();const d=(await o.startRendering()).getChannelData(0),v=new DataView(new ArrayBuffer(44+d.length*2)),w=(p,x)=>[...x].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)));
 w(0,'RIFF');v.setUint32(4,36+d.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,d.length*2,true);d.forEach((x,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true));return new Blob([v],{type:'audio/wav'})};
const sur=async(f,poids,max)=>{const h=new Uint8Array(await f.slice(0,12).arrayBuffer()),t=String.fromCharCode(...h),ok=t.startsWith('ID3')||(h[0]===255&&(h[1]&0xe6)===0xe2)||t.slice(4,8)==='ftyp'||(t.startsWith('RIFF')&&t.slice(8)==='WAVE');return read(ok&&f.size<=poids?f:await wav(f,max))};
/* musique */
const audio=()=>{ac??=new (self.AudioContext||webkitAudioContext)();if(!gain){gain=ac.createGain();gain.connect(ac.destination)}ac.resume()};
const vEl=new Audio();vEl.preload='auto';const muet='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
const quiet=()=>{clearInterval(timer);timer=0;own?.pause()};
const vol=()=>{const k=muted?0:voice&&!voice.paused?.22:1;if(gain)gain.gain.setTargetAtTime(k,ac.currentTime,.25);};
const play=()=>{quiet();try{audio();if(S.mus==='own'){if(S.own){if(own?.u!==S.own){own=new Audio(S.own);own.u=S.own;own.loop=true;ac.createMediaElementSource(own).connect(gain)}own.play().catch(()=>{});vol()}return}
 const [,step,notes]=M[S.mus];if(!notes.length)return;let i=0;const hit=()=>{const t=ac.currentTime+.03,f=261.6*2**(notes[i%notes.length]/12);[[f,.13],[f*2,.035],[i%4?0:f/2,.09]].forEach(([q,v])=>{if(!q)return;const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=q;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+1.4);o.connect(g).connect(gain);o.start(t);o.stop(t+1.5)});i++};hit();timer=setInterval(hit,step*1000);vol()}catch{}};
/* monde 3D */
const make=()=>{const X=self.THREE;if(!X)return null;let R;try{R=new X.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch{return null}
 R.setPixelRatio(Math.min(devicePixelRatio,1.75));const sc=new X.Scene(),cam=new X.PerspectiveCamera(50,1,.1,400),C=x=>new X.Color(x);
 const top=['#6f9fd0','#c65a6a','#2a0f45'].map(C),hor=['#ffe0b8','#ffb45c','#b3244f'].map(C),sea=['#5f93a8','#9c4556','#25103a'].map(C);
 const u={a:{value:C('#fff')},b:{value:C('#fff')},c:{value:C('#fff')},t:{value:0},cam:{value:new X.Vector3()}};
 sc.fog=new X.Fog('#fff',22,75);
 const sky=new X.Mesh(new X.SphereGeometry(180,24,16),new X.ShaderMaterial({side:X.BackSide,depthWrite:false,uniforms:u,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,.5,p.y)),1.);}'}));
 const water=new X.Mesh(new X.PlaneGeometry(320,320),new X.ShaderMaterial({transparent:true,uniforms:u,vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:'varying vec3 w;uniform vec3 b,c,cam;uniform float t;void main(){float d=length(w-cam);float r=sin(w.z*2.1+sin(w.x*.7+t)*1.3+t*1.2)*sin(w.x*1.1-w.z*.6+t*.7);float k=smoothstep(.72,1.,r)*exp(-d*.035)*smoothstep(4.,16.,d);float glade=exp(-pow((w.x-cam.x)*.12,2.))*.35;gl_FragColor=vec4(mix(c,b,clamp(d/75.,0.,1.)+glade*.5)+b*k*.55,.8+.2*clamp(d/40.,0.,1.));}'}));water.rotation.x=-Math.PI/2;
 const tex=(w,h,f)=>{const c=el('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return new X.CanvasTexture(c)};
 const glow=tex(128,128,g=>{const q=g.createRadialGradient(64,64,2,64,64,64);q.addColorStop(0,'#fff8d8');q.addColorStop(.18,'#ffd87ad0');q.addColorStop(1,'#ff9a3000');g.fillStyle=q;g.fillRect(0,0,128,128)});
 const palm=tex(256,384,g=>{g.fillStyle=g.strokeStyle='#fff';g.lineWidth=11;g.beginPath();g.moveTo(120,384);g.quadraticCurveTo(112,250,146,118);g.stroke();for(let i=0;i<9;i++){const a=-3.5+i*.48,x=146+Math.cos(a)*112,y=112+Math.sin(a)*62+38;g.beginPath();g.moveTo(146,112);g.quadraticCurveTo(146+Math.cos(a)*70,70+Math.sin(a)*48,x,y);g.quadraticCurveTo(146+Math.cos(a)*56,100+Math.sin(a)*40,146,124);g.fill()}});
 const sun=new X.Sprite(new X.SpriteMaterial({map:glow,fog:false,depthWrite:false,transparent:true}));sun.scale.set(70,70,1);sc.add(sky,sun,water);
 const pts=new X.BufferGeometry(),sp=[];for(let i=0;i<420;i++){const a=Math.random()*6.28,y=.08+Math.random()*.9,r=Math.sqrt(1-Math.min(.98,y*y));sp.push(Math.cos(a)*r*160,y*160,Math.sin(a)*r*160)}pts.setAttribute('position',new X.Float32BufferAttribute(sp,3));
 const stars=new X.Points(pts,new X.PointsMaterial({color:'#fff1d6',size:1.7,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));sc.add(stars);
 let G=new X.Group(),goals=[],heart=[],lamps=[],n=0,from,to,p0=0,p1=0,tk=1,dur=3,prog=0,ended=false,host,seen=true,live=false,look=new X.Vector3();sc.add(G);
 const L=new X.TextureLoader(),GAP=11;
 const card=(url,W=3)=>{const g=new X.Group(),f=new X.Mesh(new X.PlaneGeometry(1,1),new X.MeshBasicMaterial({color:'#fffaf5',side:X.DoubleSide})),m=new X.Mesh(new X.PlaneGeometry(1,1),new X.MeshBasicMaterial({color:'#e9b9c0'}));m.position.z=.02;g.add(f,m);g.size=[W*.8,W];
  const fit=r=>{const h=r>1?W/r*1.1:W,w=h*r;g.size=[w,h];m.scale.set(w,h,1);f.scale.set(w+.24,h+.24,1);g.fit?.()};fit(.8);
  L.load(url,t=>{t.anisotropy=4;m.material.map=t;m.material.color.set('#fff');m.material.needsUpdate=true;fit(t.image.width/t.image.height);aim()});return g};
 const build=urls=>{sc.remove(G);G.traverse(o=>{o.geometry?.dispose();if(o.material&&o.material.map!==glow&&o.material.map!==palm)o.material.map?.dispose();o.material?.dispose()});G=new X.Group();goals=[];heart=[];lamps=[];n=urls.length;
  urls.forEach((s,i)=>{const side=i%2?-1:1,g=card(s,3.4);g.position.set(side*2.6,2.35,-i*GAP);g.rotation.y=-side*.42;G.add(g);goals.push(g);
   const r=g.clone();r.scale.y=-1;r.position.y=-2.35;r.children.forEach((c,k)=>{c.material=g.children[k].material;c.material.side=X.DoubleSide});g.fit=()=>{r.children[0].scale.copy(g.children[0].scale);r.children[1].scale.copy(g.children[1].scale)};G.add(r)});
  const far=n*GAP+40;for(let i=0;i<n*5+14;i++){const s=new X.Sprite(new X.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:X.AdditiveBlending}));const k=.55+Math.random()*.6;s.scale.set(k,k,1);s.position.set((i%2?1:-1)*(1.1+Math.random()*5.5),.18,8-i*2.3);s.k=Math.random()*6;s.y0=.18;G.add(s);lamps.push(s)}
  for(let i=0;i*9<far+30;i++)for(const q of[-1,1]){const h=9+Math.random()*7,s=new X.Sprite(new X.SpriteMaterial({map:palm,color:'#2a1226',transparent:true,depthWrite:false}));s.scale.set(h*.67,h,1);s.position.set(q*(15+Math.random()*13),h/2-.3,6-i*9-Math.random()*5);G.add(s)}
  const cz=-n*GAP-14,hp=a=>[16*Math.sin(a)**3*.34,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*.34+6.9],arc=[0];for(let k=1;k<=400;k++){const p=hp((k-1)/400*6.2832),q=hp(k/400*6.2832);arc.push(arc[k-1]+Math.hypot(p[0]-q[0],p[1]-q[1]))}for(let i=0;i<18;i++){const k=arc.findIndex(x=>x>=i/18*arc[400]),q=hp(k/400*6.2832),g=card(urls[i%n]||ph('soleil'),1.3);g.goal=new X.Vector3(q[0],q[1],cz+i%2*.3);g.start=new X.Vector3((Math.random()-.5)*60,14+Math.random()*24,cz-30+Math.random()*50);g.position.copy(g.start);g.visible=false;G.add(g);heart.push(g)}
  sc.add(G);snap(0)};
 const view=i=>{const v=Math.tan(25*Math.PI/180),as=cam.aspect;if(i>=n){const c=new X.Vector3(0,5.9,-n*GAP-14),d=Math.max(7.9/v,6.5/(v*as));return[new X.Vector3(0,6.4,c.z+d),c]}
  const g=goals[i];if(!g)return[new X.Vector3(0,3,10),new X.Vector3(0,2,0)];const H=host.clientHeight,A=live?66:84,B=live?232:as<1?330:60,wide=!live&&as>=1,d=Math.max((g.size[1]+.3)/(2*v*Math.max(.3,(H-A-B)/H)),(g.size[0]+.4)/(2*v*as*(wide?.42:.98))),a=g.rotation.y,c=g.position.clone(),V=2*v*d,dy=(B-A)/2/H*V,dx=wide?V*as*.24:0;c.x-=Math.cos(a)*dx;c.z+=Math.sin(a)*dx;return[new X.Vector3(c.x+Math.sin(a)*d,c.y-dy*.55,c.z+Math.cos(a)*d),c.setY(c.y-dy)]};
 const cur=()=>{const e=tk<.5?4*tk**3:1-((-2*tk+2)**3)/2;return[from[0].clone().lerp(to[0],e),from[1].clone().lerp(to[1],e),e]};
 const snap=i=>{from=to=view(i);tk=1;p0=p1=prog=n?i/n:0;ended=i>=n;heart.forEach(h=>{h.visible=ended})};
 const aim=()=>{if(to&&idx!=null){to=view(idx);if(tk>=1)from=to}};let idx=0;
 const go=i=>{const c=cur();from=[c[0],c[1]];idx=i;to=view(i);p0=prog;p1=i/n;tk=calm?1:0;dur=i>=n?5:3.4;ended=i>=n;heart.forEach(h=>h.visible=ended||h.visible)};
 const size=()=>{if(!host)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();aim()};
 const ro=new ResizeObserver(size);const mix=(o,q,k)=>{const z=k*2;z<1?o.copy(q[0]).lerp(q[1],z):o.copy(q[1]).lerp(q[2],Math.min(1,z-1))};
 let last=0;const tick=now=>{requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;if(!host||!seen||document.hidden||!to)return;
  const T=now/1000;tk=Math.min(1,tk+dt/dur);const[c,l,e]=cur();prog=p0+(p1-p0)*e;const s=calm?0:1;
  cam.position.copy(c);cam.position.x+=Math.sin(T*.5)*.16*s;cam.position.y+=Math.sin(T*.7)*.08*s;if(!live)cam.position.z+=.5+Math.sin(T*.25)*.4*s;look.copy(l);cam.lookAt(look);
  mix(u.a.value,top,prog);mix(u.b.value,hor,prog);mix(u.c.value,sea,prog);sc.fog.color.copy(u.b.value);u.t.value=T*s;u.cam.value.copy(cam.position);
  sky.position.copy(cam.position);stars.position.copy(cam.position);stars.material.opacity=Math.max(0,(prog-.55)*2.2);water.position.set(0,0,cam.position.z-60);sun.position.set(cam.position.x-26,30-prog*38,cam.position.z-120);sun.material.opacity=1-Math.max(0,prog-.7)*2.6;
  lamps.forEach(q=>{q.position.y=q.y0+Math.sin(T+q.k)*.06*s+(ended?Math.max(0,e-.3)*(3+q.k*1.6):0);q.material.opacity=.35+prog*.65});
  heart.forEach((h,i)=>{if(!h.visible)return;const k=ended?Math.max(0,Math.min(1,(tk*dur-1.2-i*.1)/1.7)):0,z=1-(1-k)**3;h.position.lerpVectors(h.start,h.goal,calm?1:z);h.rotation.z=(1-z)*3+Math.sin(T*.8+i)*.05*s;if(!ended)h.visible=false});
  R.render(sc,cam)};requestAnimationFrame(tick);
 return{build,go,snap:i=>{idx=i;snap(i)},put:(h,l)=>{if(host)ro.unobserve(host);host=h;live=l;h.prepend(R.domElement);ro.observe(h);size()},see:v=>seen=v,shot:()=>({idx,prog,tk})}};
/* visite */
const urls=()=>stops.map(s=>s.u);
const plan=()=>{stops=[];S.list.forEach(m=>{const p=m.p.length?m.p:[];p.forEach((u,i)=>stops.push({u,m,i,last:i===p.length-1}))})};
const hush=()=>{clearTimeout(wait);if(voice){voice.onended=null;voice.pause();voice=null}vol()};
const show=(i,keep)=>{const old=stops[at],s=stops[i],same=old&&s&&old.m===s.m&&i>at;clearTimeout(wait);if(!same)hush();at=i;const f=$('full'),c=$('cap'),end=i>=stops.length;f.classList.toggle('end',end);
 if(world)world.go(i);else{$('stage').replaceChildren();const m=el('img');m.src=(s||stops[stops.length-1]).u;m.alt='';$('stage').append(m)}
 [...$('dots').children].forEach((d,k)=>d.classList.toggle('on',k<=i));$('prev').disabled=!i;$('next').disabled=end;$('pause').textContent=end?'Revoir':playing?'Pause':'Reprendre';
 const paint=()=>{c.replaceChildren();if(end){c.append(el('h3','',S.end||'Je t\'aime'),el('p','',S.from));if(offert){const a=el('a','faire','Créer votre histoire à vous');a.href='/';c.append(a)}}else{if(s.m.d)c.append(el('b','',s.m.d));c.append(el('h3','',s.m.t));if(s.m.x)c.append(el('p','',s.m.x))}$('say').classList.remove('hide')};
 if(!same||end){$('say').classList.add('hide');gone.forEach(clearTimeout);gone=[setTimeout(paint,calm?0:end?3600:1900)]}
 if(end){playing=false;return}
 if(!same&&s.m.v)gone.push(setTimeout(()=>{if(at!==i||!$('full').open)return;voice=vEl;voice.src=s.m.v;voice.muted=muted;voice.onended=()=>{voice=null;vol();if(playing&&stops[at]?.last&&stops[at].m===s.m)show(at+1)};if(playing)voice.play().then(vol).catch(()=>{voice=null;arm()});vol()},calm?0:2300));
 arm()};
const arm=()=>{clearTimeout(wait);if(!playing)return;const s=stops[at];if(!s)return;wait=setTimeout(()=>{if(s.last&&s.m.v&&voice)return;show(at+1)},3400+(s.i?3200:Math.max(4200,(s.m.x||'').length*62)))};
const open=()=>{plan();const f=$('full'),g=$('gate');f.classList.remove('end');$('say').classList.add('hide');$('cap').replaceChildren();g.className='gate';if(!stops.length){g.replaceChildren(el('p','','Ajoute au moins une photo pour voir le cadeau.'));f.showModal();return}
 const e=el('button','env');e.setAttribute('aria-label',"Ouvrir l'enveloppe");e.innerHTML=`<i class="sh"></i><i class="back"></i><i class="card"></i><i class="front"></i><i class="fold"></i><i class="flap"></i><i class="seal">${seal}</i>`;e.append(el('b','','Pour '+(S.to||'toi')));g.replaceChildren(e,el('p','','Touche le cachet pour ouvrir'));
 $('dots').replaceChildren(...stops.map(()=>el('i')));at=-1;f.showModal();if(world){world.put($('stage'),true);world.see(true);world.build(urls())}
 e.onclick=()=>{if(e.classList.contains('open'))return;e.classList.add('open');vEl.src=muet;vEl.play().catch(()=>{});play();playing=true;$('pause').textContent='Pause';g.classList.add('off');gone=[setTimeout(()=>show(0),900)]}};
const leave=()=>{gone.forEach(clearTimeout);playing=false;hush();quiet();at=-1;home()};
const home=()=>{if(!world||offert)return;plan();world.put($('top'),false);world.build(urls().length?urls():[ph('soleil')]);world.snap(0)};
/* création */
const bad=(h,x)=>{h.querySelector('[role=alert]')?.remove();const p=el('p','hint',x);p.setAttribute('role','alert');h.append(p)};
const pick=(txt,acc,many,fn)=>{const l=el('label','up',txt),f=el('input');f.type='file';f.accept=acc;f.multiple=many;f.onchange=()=>fn([...f.files],l.parentNode);l.append(f);return l};
let stopRec;const micro=(m,at)=>{const b=el('button','rec','Enregistrer ma voix');b.onclick=async()=>{if(stopRec){stopRec();return}let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch{bad(at,'Le micro est bloqué. Autorise-le dans ton navigateur, ou choisis un fichier son.');return}
 const type=['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t)),R=new MediaRecorder(st,type?{mimeType:type,audioBitsPerSecond:64000}:{}),c=[],t0=Date.now();quiet();
 const T=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);b.textContent='Arrêter ('+s+' s)';if(s>=LIM)stopRec?.()},250);b.classList.add('on');b.textContent='Arrêter (0 s)';
 R.ondataavailable=e=>e.data.size&&c.push(e.data);R.onstop=async()=>{clearInterval(T);stopRec=null;st.getTracks().forEach(t=>t.stop());b.disabled=true;b.textContent='Un instant…';try{m.v=await sur(new Blob(c,{type:R.mimeType}),3e6,LIM);redo()}catch{redo();bad($('list').children[S.list.indexOf(m)]||at,"L'enregistrement n'a pas marché. Réessaie.")}};stopRec=()=>{stopRec=null;if(R.state!=='inactive')R.stop()};R.start(1000)};return b};
const list=()=>{stopRec?.();$('list').replaceChildren(...S.list.map((m,i)=>{const li=el('li'),two=el('div','two');
 const fld=(k,lab,tag,max)=>{const l=el('label','f',lab),n=el(tag);if(tag==='input')n.type='text';n.maxLength=max;n.value=m[k];n.id=k+i;n.oninput=()=>{m[k]=n.value;save()};l.append(n);return l};
 two.append(fld('d','Quand ?','input',30),fld('t','Titre','input',50));
 const h=el('div','ph');m.p.forEach((u,k)=>{const d=el('div'),im=el('img'),b=el('button');im.src=u;im.alt='Photo '+(k+1);b.setAttribute('aria-label','Retirer la photo '+(k+1));b.append(el('span','','×'));b.onclick=()=>{m.p.splice(k,1);redo()};d.append(im,b);h.append(d)});
 if(m.p.length<6)h.append(pick('Ajouter des photos','image/*',true,async(fs,at)=>{let ko=0;for(const f of fs.slice(0,6-m.p.length))try{m.p.push(await small(f))}catch{ko++}redo();if(ko)bad($('list').children[i],'Une photo n\'a pas pu être lue. Essaie une autre image.')}));
 const v=el('div','row');v.style.alignItems='center';if(m.v){const a=el('audio');a.controls=true;a.src=m.v;const b=el('button','sm','Retirer la voix');b.onclick=()=>{m.v='';redo()};v.append(a,b)}else v.append(pick('Choisir un fichier son','audio/*',false,async([f],at)=>{if(!f)return;try{m.v=await sur(f,3e6,LIM);redo()}catch{bad(at,'Ce son ne peut pas être lu. Essaie un fichier MP3.')}}),el('span','hint','Facultatif, 1 min 30 au plus. Sans voix, la musique accompagne les photos.'));if(!m.v&&self.MediaRecorder&&navigator.mediaDevices)v.prepend(micro(m,v));
 const r=el('div','row'),mv=(x,j)=>{const b=el('button','sm',x);b.disabled=j<0||j>=S.list.length;b.onclick=()=>{[S.list[i],S.list[j]]=[S.list[j],S.list[i]];redo()};return b},del=el('button','sm','Supprimer');del.onclick=()=>{keep();S.list.splice(i,1);redo()};r.append(mv('Monter',i-1),mv('Descendre',i+1),del);
 li.append(two,fld('x','Ce que tu veux raconter','textarea',400),h,v,r);return li}));$('clear').textContent=undo?'Annuler la suppression':'Tout vider'};
/* envoi, paiement, lien */
const api=async(u,o={})=>{let r;try{r=await fetch('/api/'+u,o)}catch{throw new Error('Pas de connexion. Vérifie ton internet, puis réessaie.')}const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.erreur||'Le site a un souci. Réessaie dans un moment.'),{code:r.status});return d};
const blob=async u=>{if(!u.startsWith('data:'))return(await fetch(u)).blob();const[h,b]=u.split(','),s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type:h.slice(5).split(';')[0]})};
const lien=()=>location.origin+'/c/'+S.cmd.id,cleH=()=>({'x-cle':S.cmd.cle});
const boite=(...x)=>$('suivi').replaceChildren(...x),bt=(c,t,f)=>{const b=el('button',c,t);b.onclick=f;return b},alerte=e=>{const p=el('p','',e.message);p.setAttribute('role','alert');return p};
let guet;const copie=async(b,t)=>{try{await navigator.clipboard.writeText(t);b.textContent='Copié'}catch{b.textContent='Sélectionne le texte pour le copier'}};
const envoyer=async()=>{const e=$('envoi');e.disabled=true;let neuf;try{
 if(JSON.stringify(S.list)===JSON.stringify(base().list))throw new Error("C'est encore l'exemple. Mets d'abord tes photos et tes mots.");
 const fs=[],med=[],add=(u,k)=>{fs.push(u);return med.push(k)-1},L=S.list.filter(m=>m.p.length||m.v||m.t||m.x).map(m=>({d:m.d,t:m.t,x:m.x,p:m.p.map(u=>add(u,'img')),v:m.v&&m.p.length?add(m.v,'son'):null}));
 if(!L.some(m=>m.p.length))throw new Error('Ajoute au moins une photo.');
 const own=S.mus==='own'&&S.own?add(S.own,'son'):null,pr=el('progress');pr.max=fs.length;pr.value=0;pr.setAttribute('aria-label','Envoi en cours');boite(el('p','','Envoi de ton cadeau. Garde cette page ouverte.'),pr);
 neuf=await api('cadeaux',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({to:S.to,from:S.from,end:S.end,tis:S.tis,mus:S.mus,own,medias:med,list:L})});
 let n=0;const un=async()=>{while(n<fs.length){const i=n++,b=await blob(fs[i]);for(let k=0;;k++)try{await api('cadeaux/'+neuf.id+'/media/'+i,{method:'PUT',headers:{'x-cle':neuf.cle},body:b});break}catch(x){if(k>2||(x.code&&x.code<500))throw x;await new Promise(r=>setTimeout(r,1500*(k+1)))}pr.value++}};await Promise.all([un(),un(),un()]);
 const vieux=S.cmd;S.cmd=neuf;save();if(vieux)api('cadeaux/'+vieux.id,{method:'DELETE',headers:{'x-cle':vieux.cle}}).catch(()=>{});await suivre()
 }catch(x){if(neuf&&S.cmd!==neuf)api('cadeaux/'+neuf.id,{method:'DELETE',headers:{'x-cle':neuf.cle}}).catch(()=>{});boite(alerte(x))}e.disabled=false};
const suivre=async()=>{clearTimeout(guet);const e=$('envoi');if(!S.cmd){e.hidden=false;boite();return}let o;try{o=await api('cadeaux/'+S.cmd.id+'/etat',{headers:cleH()})}catch(x){if(x.code===404||x.code===403){S.cmd=null;save();e.hidden=false;boite()}else boite(alerte(x),bt('sm','Réessayer',suivre));return}
 e.hidden=true;const garde=location.origin+'/#suivi='+S.cmd.id+'.'+S.cmd.cle,secours=()=>[el('p','hint','Garde ce lien de suivi pour toi seul. Il te ramène ici, même sur un autre téléphone.'),bt('sm','Copier mon lien de suivi',ev=>copie(ev.target,garde))];
 if(o.statut==='valide'){const t=(o.to?o.to+', ':'')+"j'ai préparé quelque chose pour toi : "+lien(),w=el('a','wave vert','Envoyer par WhatsApp');w.href='https://wa.me/?text='+encodeURIComponent(t);w.target='_blank';w.rel='noopener';const v=el('a','','Ouvrir le cadeau');v.href=lien();v.target='_blank';const r=el('div','row');r.append(w,bt('sm','Copier le lien',ev=>copie(ev.target,lien())));
  boite(el('h3','','Ton cadeau est prêt'),el('p','lien',lien()),r,v,...secours(),bt('sm','Faire un autre cadeau',()=>{if(confirm('As-tu bien copié le lien de ce cadeau ? Il ne sera plus affiché ici.')){S.cmd=null;save();suivre()}}));return}
 if(o.statut==='en_attente'){boite(el('h3','','Paiement en cours de vérification'),el('p','','Dès que ton paiement est confirmé, le lien du cadeau apparaît ici.'),...secours(),bt('sm','Actualiser',suivre));guet=setTimeout(suivre,30000);return}
 const a=el('a','wave','Payer '+o.prix.toLocaleString('fr-FR')+' FCFA avec Wave');a.href=o.wave;a.target='_blank';a.rel='noopener';const l=el('label','f','Numéro Wave qui a payé'),n=el('input');n.type='text';n.inputMode='tel';n.autocomplete='tel';n.id='tel';l.append(n);
 const ok=bt('red',"J'ai payé",async()=>{ok.disabled=true;$('suivi').querySelector('[role=alert]')?.remove();try{await api('cadeaux/'+S.cmd.id+'/paiement',{method:'POST',headers:{'Content-Type':'application/json',...cleH()},body:JSON.stringify({telephone:n.value})});await suivre()}catch(x){ok.disabled=false;ok.after(alerte(x))}});
 boite(...(o.statut==='refuse'?[el('p','',"Ce paiement n'a pas été retrouvé dans Wave. Vérifie le numéro, puis déclare-le à nouveau.")]:[]),el('h3','','Ton cadeau est enregistré'),el('p','','Paie avec Wave, puis reviens ici et écris le numéro qui a payé.'),a,l,ok,...secours(),...(o.statut==='brouillon'?[bt('sm',"J'ai changé quelque chose, renvoyer",envoyer)]:[]))};
const keep=()=>{undo=JSON.stringify(S)},redo=()=>{list();save();home()};
const opts=()=>{document.documentElement.style.setProperty('--tis',T[S.tis][1]);document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===S.tis));document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===S.mus))};
const text=()=>['to','from','end'].forEach(k=>$(k).value=S[k]);
const recevoir=async()=>{document.body.classList.add('offert');const w=el('p');w.id='mot';w.textContent='Ton cadeau arrive…';document.body.append(w);try{S={...base(),...await api('cadeaux/'+offert)}}catch(x){w.textContent=x.code===403?"Ce cadeau n'est pas encore prêt. Reviens un peu plus tard.":x.code===404?'Ce lien ne marche pas. Demande à la personne de te le renvoyer.':x.message;return}
 if(!T[S.tis])S.tis='kita';if(!M[S.mus]&&S.mus!=='own')S.mus='kora';document.documentElement.style.setProperty('--tis',T[S.tis][1]);boutons();$('full').oncancel=e=>e.preventDefault();$('full').onclose=()=>location.reload();world=make();w.remove();open()};
const boutons=()=>{$('prev').onclick=()=>show(Math.max(0,at-1));$('next').onclick=()=>show(Math.min(stops.length,at+1));
 $('pause').onclick=()=>{if(at>=stops.length){playing=true;show(0);return}playing=!playing;$('pause').textContent=playing?'Pause':'Reprendre';if(playing){voice?.play().catch(()=>{});arm()}else{clearTimeout(wait);voice?.pause()}vol()};
 $('snd').onclick=()=>{muted=!muted;$('snd').textContent=muted?'Remettre le son':'Couper le son';if(voice)voice.muted=muted;vol()};
 $('full').onkeydown=e=>{if(at<0||at>stops.length)return;if(e.key==='ArrowRight'&&!$('next').disabled)$('next').click();if(e.key==='ArrowLeft'&&!$('prev').disabled)$('prev').click()}};
(async()=>{if(offert)return recevoir();db=await store();const o=await load();if(o?.list)S={...S,...o};if(!T[S.tis])S.tis='kita';if(!M[S.mus]&&!(S.mus==='own'&&S.own))S.mus='kora';
 ['to','from','end'].forEach(k=>$(k).oninput=()=>{S[k]=$(k).value;save()});
 Object.entries(T).forEach(([k,[n,u]])=>{const b=el('button');b.dataset.t=k;b.style.background=u;b.append(el('span','',n));b.onclick=()=>{S.tis=k;opts();save()};$('tis').append(b)});
 const taste=()=>{muted=false;$('snd').textContent='Couper le son';play();clearTimeout(taste.t);taste.t=setTimeout(()=>{if(!$('full').open)quiet()},5000)};
 Object.entries(M).forEach(([k,[n]])=>{const b=el('button','',n);b.dataset.m=k;b.onclick=()=>{S.mus=k;opts();save();taste()};$('mus').append(b)});
 $('mus').append(pick('Ma musique','audio/*',false,async([f],h)=>{if(!f)return;try{S.own=await sur(f,7.9e6,240);S.mus='own';opts();save();taste();bad(h,'Musique choisie : '+f.name)}catch{bad(h,'Cette musique ne peut pas être lue. Essaie un fichier MP3.')}}));
 $('add').onclick=()=>{undo=0;S.list.push({d:'',t:'',x:'',p:[],v:''});redo();$('d'+(S.list.length-1)).focus()};
 $('clear').onclick=()=>{if(undo){const c=S.cmd;S=JSON.parse(undo);S.cmd=c;undo=0}else{keep();S.to=S.from='';S.list=[{d:'',t:'Le premier jour',x:'',p:[],v:''}]}text();redo()};
 $('start').onclick=()=>$('creer').scrollIntoView();$('see').onclick=open;$('demo').onclick=open;$('shut').onclick=()=>$('full').close();$('full').onclose=leave;
 boutons();$('envoi').onclick=envoyer;const sv=/^#suivi=([\w-]{22})\.([\w-]{32})$/.exec(location.hash);if(sv){S.cmd={id:sv[1],cle:sv[2]};save();history.replaceState(null,'','/')}suivre();if(sv)$('prix').scrollIntoView();
 text();opts();list();world=make();if(world){$('top').classList.add('gl');home();const io=new IntersectionObserver(([x])=>{if(!$('full').open)world.see(x.isIntersecting)});io.observe($('top'))}
})();
}
