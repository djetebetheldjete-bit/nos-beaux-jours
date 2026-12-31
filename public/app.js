{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,PH=n=>'/photos/'+n+'.jpg',MAXM=20;
const offert=(/^\/c\/([\w-]{22})$/.exec(location.pathname)||[])[1];
/* musiques originales : nom, ambiance, battements par minute, mesures */
const M={afro:['Afro love','Guitare et percussions, ça balance doucement',103,16],amapiano:['Amapiano','Log drum et piano, pour danser à deux',112,16],zouk:['Zouk love','Chaloupé, tout contre toi',88,16],rnb:['Slow R&B','Tard le soir, basse profonde',70,12],piano:['Piano seul','Calme, idéal avec ta voix',76,12],non:['Sans musique','Seulement ta voix',0,0]};
const TT={photos:['Celles de vos photos','La lumière change à chaque souvenir'],lagune:['Lagune','Bleu et abricot'],mangue:['Mangue','Orange brûlé'],foret:['Forêt','Vert et or'],orchidee:['Orchidée','Violet et rose pâle'],nuit:['Nuit blanche','Gris et blanc']};
const vierge=()=>({to:'',from:'',tis:'photos',mus:'afro',own:'',deb:0,end:'',list:[]});
const EX={to:'Awa',from:'Yao',tis:'photos',mus:'afro',own:'',deb:0,end:'Et le plus beau reste à venir',list:[
{d:'Mars 2022',t:'Le pique-nique',x:'Tu avais apporté l\'ananas, moi j\'avais oublié les couteaux. On a ri tout l\'après-midi.',p:[PH('piquenique')],v:''},
{d:'Août 2023',t:'Le même pagne',x:'Tout le monde a compris.',p:[PH('pagne')],v:''},
{d:'Avril 2024',t:'Le mariage de ton cousin',x:'On devait rester une heure. On est partis les derniers.',p:[PH('costume'),PH('calin')],v:''},
{d:'',t:'Et là, j\'ai su',x:'',p:[],v:''},
{d:'Novembre 2025',t:'Nos familles réunies',x:'Ma mère t\'a appelée « ma fille ».',p:[PH('dot')],v:''},
{d:'Aujourd\'hui',t:'Toi et moi',x:'Je te choisirais encore, dès le premier jour.',p:[PH('soleil')],v:''}]};
let S=vierge(),F=S,undo,db,monde,ac,gain,ana,muted=false,own,piste,voice,stops=[],at=-1,wait,playing=false,gone=[],tours=0;
/* sauvegarde sur ce téléphone */
const store=()=>new Promise(r=>{try{const q=indexedDB.open('histoire',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
let late;const ecrit=()=>new Promise(r=>{try{const t=db.transaction('k','readwrite');t.oncomplete=t.onerror=t.onabort=r;t.objectStore('k').put(JSON.parse(JSON.stringify(S)),'s')}catch{r()}}),save=()=>{if(offert)return;clearTimeout(late);late=setTimeout(ecrit,250)};
const load=()=>new Promise(r=>{if(!db)return r();const q=db.transaction('k').objectStore('k').get('s');q.onsuccess=()=>r(q.result);q.onerror=()=>r()});
const small=f=>new Promise((ok,no)=>{const u=URL.createObjectURL(f),m=new Image();m.onerror=no;m.onload=()=>{const k=Math.min(1,1000/Math.max(m.width,m.height)),c=el('canvas');c.width=m.width*k;c.height=m.height*k;c.getContext('2d').drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82))};m.src=u});
const read=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
const LIM=90;
const wav=async(f,max)=>{audio();const b=await ac.decodeAudioData(await f.arrayBuffer()),n=Math.min(b.duration,max),o=new (self.OfflineAudioContext||webkitOfflineAudioContext)(1,Math.ceil(n*16000),16000),s=o.createBufferSource();s.buffer=b;s.connect(o.destination);s.start();const d=(await o.startRendering()).getChannelData(0),v=new DataView(new ArrayBuffer(44+d.length*2)),w=(p,x)=>[...x].forEach((c,i)=>v.setUint8(p+i,c.charCodeAt(0)));
 w(0,'RIFF');v.setUint32(4,36+d.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,d.length*2,true);d.forEach((x,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true));return new Blob([v],{type:'audio/wav'})};
const sur=async(f,poids,max)=>{const h=new Uint8Array(await f.slice(0,12).arrayBuffer()),t=String.fromCharCode(...h),ok=t.startsWith('ID3')||(h[0]===255&&(h[1]&0xe6)===0xe2)||t.slice(4,8)==='ftyp'||(t.startsWith('RIFF')&&t.slice(8)==='WAVE');return read(ok&&f.size<=poids?f:await wav(f,max))};
/* musique */
const audio=()=>{ac??=new (self.AudioContext||webkitAudioContext)();if(!gain){gain=ac.createGain();ana=ac.createAnalyser();ana.fftSize=512;ana.smoothingTimeConstant=.6;gain.connect(ana);ana.connect(ac.destination)}ac.resume()};
const bandes=new Uint8Array(256);let creux=.4;const pouls=()=>{if(!ana||muted||!(piste||own&&!own.paused))return 0;ana.getByteFrequencyData(bandes);let s=0;for(let i=0;i<4;i++)s+=bandes[i];s/=1020;creux+=(s-creux)*.03;return Math.max(0,Math.min(1,(s-creux)*5))};
const vEl=new Audio();vEl.preload='auto';const muet='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
const fichiers={},prends=k=>M[k]?.[2]?fichiers[k]??=fetch('/musiques/'+k+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).catch(()=>{delete fichiers[k];return null}):null;
const sonne=()=>{$('muet').setAttribute('aria-pressed',muted)};
const quiet=()=>{tours++;try{piste?.stop()}catch{}piste=null;own?.pause()};
const vol=()=>{const k=muted?0:voice&&!voice.paused?.2:.85;if(gain)gain.gain.setTargetAtTime(k,ac.currentTime,.25)};
const play=async D=>{quiet();const moi=tours;try{audio();if(D.mus==='own'){if(!D.own)return;const deb=Number(D.deb)||0;if(own?.u!==D.own){own=new Audio(D.own);own.u=D.own;ac.createMediaElementSource(own).connect(gain)}own.onended=()=>{own.currentTime=own.d;own.play().catch(()=>{})};own.d=deb;
  const cale=()=>{try{own.currentTime=deb}catch{}};if(own.readyState)cale();else own.addEventListener('loadedmetadata',cale,{once:true});own.play().catch(()=>{});vol();return}
 const m=M[D.mus];if(!m||!m[2])return;const f=await prends(D.mus);if(!f||moi!==tours)return;const b=await new Promise((ok,no)=>ac.decodeAudioData(f.slice(0),ok,no));if(moi!==tours)return;piste=ac.createBufferSource();piste.buffer=b;piste.loop=true;piste.loopStart=.06;piste.loopEnd=Math.min(b.duration,.06+m[3]*240/m[2]);piste.connect(gain);piste.start(0,.06);vol()}catch{}};
/* projection */
const photos=D=>D.list.flatMap(m=>m.p);
const coupe=D=>{const s=[];D.list.forEach(m=>{if(m.p.length)m.p.forEach((u,i)=>s.push({u,m,i,last:i===m.p.length-1}));else if(m.t||m.x||m.d)s.push({mots:m.t||m.d||m.x.split(/\s+/).slice(0,6).join(' '),m,i:0,last:true})});return s};
const hush=()=>{clearTimeout(wait);if(voice){voice.onended=null;voice.pause();voice=null}vol()};
const mots=(t,x)=>{const h=el('h3');h.setAttribute('aria-label',x);x.split(/\s+/).forEach((w,i)=>{const s=el('span','m',w);s.style.setProperty('--i',i);s.setAttribute('aria-hidden','true');h.append(s,' ')});t.append(h)};
const show=i=>{const old=stops[at],s=stops[i],same=old&&s&&old.m===s.m&&i>at,end=i>=stops.length,f=$('film'),c=$('mots');clearTimeout(wait);if(!same)hush();at=i;
 if(monde)monde.va(i+1);else{$('ecran').replaceChildren();const u=s?.u||photos(F)[0];if(u){const m=el('img');m.src=u;m.alt='';$('ecran').append(m)}}
 [...$('traits').children].forEach((d,k)=>d.classList.toggle('on',k<=i));$('avant').disabled=!i;$('apres').disabled=end;$('pause').textContent=end?'Revoir':playing?'Pause':'Reprendre';
 const paint=()=>{c.replaceChildren();f.classList.toggle('fin',end);if(end){mots(c,F.end||'Je t\'aime');if(F.from)c.append(el('p','',F.from));if(offert){const a=el('a','','Créer votre film à vous');a.href='/';c.append(a)}}else{if(s.m.d&&s.mots!==s.m.d)c.append(el('time','',s.m.d));if(s.m.t&&(s.u||!monde))mots(c,s.m.t);if(s.m.x)c.append(el('p','',s.m.x))}c.classList.remove('off')};
 if(!same||end){c.classList.add('off');gone.forEach(clearTimeout);gone=[setTimeout(paint,calm?0:end?2600:1100)]}
 if(end){playing=false;return}
 if(!same&&s.m.v)gone.push(setTimeout(()=>{if(at!==i||!$('film').open)return;voice=vEl;voice.src=s.m.v;voice.muted=muted;voice.onended=()=>{voice=null;vol();if(playing&&stops[at]?.last&&stops[at].m===s.m)show(at+1)};if(playing)voice.play().then(vol).catch(()=>{voice=null;arm()});vol()},calm?0:1500));
 arm()};
const arm=()=>{clearTimeout(wait);if(!playing)return;const s=stops[at];if(!s)return;wait=setTimeout(()=>{if(s.last&&s.m.v&&voice)return;show(at+1)},2300+(s.i?3000:s.u?Math.max(3600,1500+(s.m.x||'').length*60):Math.max(2600,1200+(s.m.x||'').length*60)))};
const open=D=>{F=D;stops=coupe(D);const f=$('film');gone.forEach(clearTimeout);f.classList.remove('fin');f.classList.add('ferme');$('mots').replaceChildren();$('porte').hidden=false;at=-1;prends(D.mus);
 $('traits').replaceChildren(...stops.map(()=>el('i')));quiet();if(!f.open)f.showModal();if(monde){monde.pose($('ecran'),'film');monde.voir(true);monde.charge([{mots:D.to||'Toi'},...stops,{coeur:1}],photos(D),D.tis);monde.va(0)}else{const p=$('porte').firstElementChild;p.textContent='Pour '+(D.to||'toi')+'. Touche pour ouvrir'}$('porte').focus()};
const debut=()=>{if($('porte').hidden)return;$('porte').hidden=true;$('film').classList.remove('ferme');vEl.src=muet;vEl.play().catch(()=>{});play(F);playing=true;show(0);$('film').focus({preventScroll:true})};
const leave=()=>{gone.forEach(clearTimeout);playing=false;hush();quiet();at=-1;montre()};
/* où vit le film quand on ne le regarde pas en grand */
const montre=()=>{if(!monde||offert||$('film').open)return;const a=!$('atelier').hidden,D=a&&photos(S).length?S:EX;monde.voir(!a||innerWidth>=960);if(a&&innerWidth<960)return;monde.pose($(a?'apercu':'vitrine'),a?'apercu':'accueil');const s=coupe(D).filter(x=>a||x.u);monde.charge(a?[...s,{coeur:1}]:[s[s.length-1],...s.slice(0,-1),{coeur:1}],photos(D),D.tis);monde.va(0)};
/* atelier */
const bad=(h,x)=>{h.querySelector('[role=alert]')?.remove();const p=el('p','petit',x);p.setAttribute('role','alert');h.append(p)};
const pick=(txt,acc,many,fn,c='')=>{const l=el('label','choix '+c),f=el('input');l.append(el('span','',txt),f);f.type='file';f.accept=acc;f.multiple=many;f.onchange=()=>fn([...f.files],l);return l};
const plus='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';
let stopRec,surFerme;
const micro=(m,redo,ou)=>{const b=el('button','rec','Enregistrer ma voix');b.onclick=async()=>{if(stopRec){stopRec();return}let st;try{st=await navigator.mediaDevices.getUserMedia({audio:true})}catch{bad(ou(),'Le micro est bloqué. Autorise-le dans ton navigateur, ou choisis un fichier son.');return}
 const type=['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t)),R=new MediaRecorder(st,type?{mimeType:type,audioBitsPerSecond:64000}:{}),c=[],t0=Date.now();quiet();
 const T=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);b.textContent='Arrêter ('+s+' s)';if(s>=LIM)stopRec?.()},250);b.classList.add('on');b.textContent='Arrêter (0 s)';
 R.ondataavailable=e=>e.data.size&&c.push(e.data);R.onstop=async()=>{clearInterval(T);stopRec=null;st.getTracks().forEach(t=>t.stop());b.disabled=true;b.textContent='Un instant…';try{m.v=await sur(new Blob(c,{type:R.mimeType}),3e6,LIM);redo()}catch{redo();bad(ou(),"L'enregistrement n'a pas marché. Réessaie.")}save()};stopRec=()=>{stopRec=null;if(R.state!=='inactive')R.stop()};R.start(1000)};return b};
const feuille=(titre,fait,fin)=>{const d=$('feuille');if(d.open&&surFerme){surFerme();surFerme=null}$('ftitre').textContent=titre;$('cmd').hidden=true;$('corps').replaceChildren();fait($('corps'));surFerme=fin;if(!d.open)d.showModal();d.scrollTop=0};
const vide=m=>!m.p.length&&!m.v&&!m.t.trim()&&!m.x.trim()&&!m.d.trim();
const souvenir=(m,neuf)=>{const ouverts=new Set();if(neuf)S.list.push(m);const ou=()=>$('corps').querySelector('.photos').parentNode;
 feuille(neuf?'Nouveau souvenir':'Ce souvenir',c=>{const redo=()=>{save();grille();const i=S.list.indexOf(m);c.replaceChildren();
  const h=el('div','photos');m.p.forEach((u,k)=>{const d=el('div'),im=el('img'),b=el('button');im.src=u;im.alt='Photo '+(k+1);b.setAttribute('aria-label','Retirer la photo '+(k+1));b.append(el('i','','×'));b.onclick=()=>{m.p.splice(k,1);redo()};d.append(im,b);h.append(d)});
  if(m.p.length<6)h.append(pick(m.p.length?'Encore des photos':'Choisir des photos','image/*',true,async fs=>{let ko=0;for(const f of fs.slice(0,6-m.p.length))try{m.p.push(await small(f))}catch{ko++}redo();if(ko)bad(c,"Une photo n'a pas pu être lue. Essaie une autre image.")},m.p.length?'':'seul'));
  const ch=(k,lab,tag,max,ex)=>{const l=el('label','f',lab),n=el(tag);if(tag==='input')n.type='text';n.maxLength=max;n.value=m[k];n.id='s-'+k;n.placeholder=ex;n.oninput=()=>{m[k]=n.value;save();grille()};l.append(n);return l};
  c.append(h,ch('t','Titre','input',50,'Notre premier voyage'));
  if(m.d||ouverts.has('d'))c.append(ch('d','Quand ?','input',30,'Mars 2024'));if(m.x||ouverts.has('x'))c.append(ch('x','Ce que tu veux lui dire','textarea',400,''));
  if(m.v){const a=el('audio'),b=el('button','sm','Retirer la voix');a.controls=true;a.src=m.v;b.onclick=()=>{m.v='';redo()};c.append(a,b)}
  else if(ouverts.has('v')){const r=el('div','liste');if(self.MediaRecorder&&navigator.mediaDevices)r.append(micro(m,redo,ou));r.append(pick('Choisir un fichier son','audio/*',false,async([f])=>{if(!f)return;try{m.v=await sur(f,3e6,LIM);redo()}catch{bad(c,'Ce son ne peut pas être lu. Essaie un fichier MP3.')}}),el('p','petit','1 min 30 au plus. La musique baisse quand tu parles.'));c.append(r)}
  const p=el('div','puces');[['d','Ajouter une date'],['x','Ajouter des mots'],['v','Ajouter ma voix']].forEach(([k,t])=>{if(m[k]||ouverts.has(k))return;const b=el('button','',t);b.onclick=()=>{stopRec?.();ouverts.add(k);redo();$('s-'+k)?.focus()};p.append(b)});if(p.children.length)c.append(p);
  const f=el('div','pied'),r=el('div','rang'),ok=el('button','feu','Terminé'),en=el('button','sm','Ajouter un autre souvenir');ok.onclick=()=>$('feuille').close();en.onclick=()=>{if(vide(m)){bad(c,'Mets une photo ou un titre dans celui-ci d\'abord.');return}if(S.list.length>=MAXM){bad(c,MAXM+' souvenirs au plus.');return}souvenir({d:'',t:'',x:'',p:[],v:''},true)};r.append(ok,en);f.append(r);
  if(!neuf||S.list.length>1){const z=el('div','deux'),mv=(t,j)=>{const b=el('button','lien',t);b.disabled=j<0||j>=S.list.length;b.onclick=()=>{[S.list[i],S.list[j]]=[S.list[j],S.list[i]];redo()};return b},x=el('button','lien','Supprimer');x.onclick=()=>{undo=JSON.stringify(S.list);S.list.splice(S.list.indexOf(m),1);surFerme=null;$('feuille').close();save();grille();montre()};z.append(mv('Avancer d\'une place',i-1),mv('Reculer d\'une place',i+1),x);f.append(z)}
  c.append(f)};redo()},()=>{stopRec?.();const i=S.list.indexOf(m);if(i>=0&&vide(m))S.list.splice(i,1);save();grille();montre()})};
const essai=()=>{muted=false;sonne();play(S)};
const musique=()=>feuille('La musique',c=>{const redo=()=>{save();regle();c.replaceChildren();const l=el('div','liste');
  l.append(pick(S.own?'Changer ma chanson':'Mettre notre chanson','audio/*',false,async([f],h)=>{if(!f)return;h.firstChild.textContent='Un instant…';try{S.own=await sur(f,7.9e6,240);S.mus='own';S.nom=f.name.replace(/\.\w+$/,'').slice(0,60);S.deb=0;redo();essai()}catch{redo();bad(c,'Cette chanson ne peut pas être lue. Essaie un fichier MP3 de ton téléphone.')}}));
  if(S.own){const b=el('button');b.append(el('span','',S.nom||'Notre chanson'));b.setAttribute('aria-pressed',S.mus==='own');b.onclick=()=>{S.mus='own';redo();essai()};l.append(b);if(S.mus==='own'){const f=el('label','f','Commencer la chanson à '),t=el('span'),r=el('input');r.type='range';r.min=0;r.step=1;r.max=180;r.value=S.deb||0;const dit=()=>{t.textContent=Math.floor(r.value/60)+' min '+String(r.value%60).padStart(2,'0')};dit();const a=new Audio(S.own);a.onloadedmetadata=()=>{if(a.duration>20&&isFinite(a.duration))r.max=Math.floor(a.duration-15);r.value=S.deb||0;dit()};r.oninput=dit;r.onchange=()=>{S.deb=Number(r.value);save();essai()};f.append(t,r);l.append(f)}}
  Object.entries(M).forEach(([k,[n,x]])=>{const b=el('button'),s=el('span','',n);s.append(el('small','',x));b.append(s);b.setAttribute('aria-pressed',S.mus===k);b.onclick=()=>{S.mus=k;redo();essai()};l.append(b)});
  c.append(el('p','','Pour un titre connu, mets le fichier MP3 que tu as sur ton téléphone. Sinon, choisis une de nos musiques.'),l)};redo()},quiet);
const couleurs=()=>feuille('Les couleurs',c=>{const redo=()=>{save();regle();c.replaceChildren();const l=el('div','liste');Object.entries(TT).forEach(([k,[n,x]])=>{const b=el('button'),s=el('span','',n),i=el('i'),t=monde?.TEINTES[k];i.style.background=t?`radial-gradient(circle at 50% 40%,${t[2]} 12%,${t[1]} 34%,${t[0]})`:'conic-gradient(#ff5c26,#ffd76b,#0e8a66,#1f3cff,#8a2be0,#ff5c26)';s.append(el('small','',x));b.append(i,s);b.setAttribute('aria-pressed',S.tis===k);b.onclick=()=>{S.tis=k;redo()};l.append(b)});c.append(l)};redo()},()=>montre());
const fin=()=>feuille('La dernière phrase',c=>{const l=el('label','f','Elle apparaît sous le cœur de lumière'),n=el('input'),ok=el('button','feu','Terminé');n.type='text';n.id='end';n.maxLength=70;n.placeholder='Je t\'aime';n.value=S.end;n.oninput=()=>{S.end=n.value;save();regle()};l.append(n);ok.onclick=()=>$('feuille').close();c.append(l,ok)});
const offrir=()=>{feuille('Offrir ce film',()=>{});$('cmd').hidden=false;suivre()};
const regle=()=>{$('reglages').replaceChildren(...[['Musique',S.mus==='own'?S.nom||'Notre chanson':M[S.mus][0],musique],['Couleurs',TT[S.tis][0],couleurs],['Dernière phrase',S.end||'Je t\'aime',fin]].map(([a,b,f])=>{const x=el('button','',a);x.append(el('span','',b));x.onclick=f;return x}))};
const grille=()=>{const L=S.list.map((m,i)=>{const li=el('li'),b=el('button');if(m.p[0]){const im=el('img');im.src=m.p[0];im.alt='';b.append(im)}b.append(el('span','',m.t||m.d||(m.p[0]?'':m.x.slice(0,40)||'Souvenir')));const n=[m.p.length>1?m.p.length+' photos':'',m.v?'voix':''].filter(Boolean).join(', ');if(n)b.append(el('em','',n));b.setAttribute('aria-label','Modifier le souvenir '+(i+1)+(m.t?' : '+m.t:''));b.onclick=()=>souvenir(m);li.append(b);return li});
 if(S.list.length<MAXM){const li=el('li',S.list.length?'':'seul'),b=el('button','plus');b.id='ajouter';b.innerHTML=plus;b.append(el('div','',S.list.length?'Ajouter':'Ajouter un souvenir'));b.onclick=()=>souvenir({d:'',t:'',x:'',p:[],v:''},true);li.append(b);L.push(li)}
 $('grille').replaceChildren(...L);$('aide').textContent=undo?'':S.list.length?'Touche un souvenir pour le modifier.':'Une photo suffit pour commencer.';if(undo){const b=el('button','lien','Annuler la suppression');b.onclick=()=>{S.list=JSON.parse(undo);undo=0;save();grille();montre()};$('aide').append(b)}$('vider').hidden=!S.list.length;$('regarder').disabled=!coupe(S).length};
const texte=()=>['to','from'].forEach(k=>{$(k).value=S[k]});
const va=(a,h=true)=>{$('accueil').hidden=a;$('atelier').hidden=!a;if(h)history.pushState(null,'',a?'#atelier':'/');scrollTo(0,0);quiet();montre()};
/* envoi, paiement, lien */
const api=async(u,o={})=>{let r;try{r=await fetch('/api/'+u,o)}catch{throw new Error('Pas de connexion. Vérifie ton internet, puis réessaie.')}const d=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(d.erreur||'Le site a un souci. Réessaie dans un moment.'),{code:r.status});return d};
const blob=async u=>{if(!u.startsWith('data:'))return(await fetch(u)).blob();const[h,b]=u.split(','),s=atob(b),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type:h.slice(5).split(';')[0]})};
const lien=()=>location.origin+'/c/'+S.cmd.id,cleH=()=>({'x-cle':S.cmd.cle});
const boite=(...x)=>$('suivi').replaceChildren(...x),bt=(c,t,f)=>{const b=el('button',c,t);b.onclick=f;return b},alerte=e=>{const p=el('p','',e.message);p.setAttribute('role','alert');return p};
let guet;const copie=async(b,t)=>{try{await navigator.clipboard.writeText(t);b.textContent='Copié'}catch{b.textContent='Sélectionne le texte pour le copier'}};
const envoyer=async()=>{const e=$('envoi');e.disabled=true;let neuf;try{
 const fs=[],med=[],add=(u,k)=>{fs.push(u);return med.push(k)-1},L=S.list.filter(m=>m.p.length||m.v||m.t||m.x).map(m=>({d:m.d,t:m.t,x:m.x,p:m.p.map(u=>add(u,'img')),v:m.v?add(m.v,'son'):null}));
 if(!L.some(m=>m.p.length))throw new Error('Ajoute au moins une photo.');
 const own=S.mus==='own'&&S.own?add(S.own,'son'):null,pr=el('progress');pr.max=fs.length;pr.value=0;pr.setAttribute('aria-label','Envoi en cours');boite(el('p','','Envoi de ton film. Garde cette page ouverte.'),pr);
 neuf=await api('cadeaux',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({to:S.to,from:S.from,end:S.end,tis:S.tis,mus:S.mus,deb:S.deb||0,own,medias:med,list:L})});
 let n=0;const un=async()=>{while(n<fs.length){const i=n++,b=await blob(fs[i]);for(let k=0;;k++)try{await api('cadeaux/'+neuf.id+'/media/'+i,{method:'PUT',headers:{'x-cle':neuf.cle},body:b});break}catch(x){if(k>2||(x.code&&x.code<500))throw x;await new Promise(r=>setTimeout(r,1500*(k+1)))}pr.value++}};await Promise.all([un(),un(),un()]);
 const vieux=S.cmd;S.cmd=neuf;await ecrit();if(vieux)api('cadeaux/'+vieux.id,{method:'DELETE',headers:{'x-cle':vieux.cle}}).catch(()=>{});await suivre()
 }catch(x){if(neuf&&S.cmd!==neuf)api('cadeaux/'+neuf.id,{method:'DELETE',headers:{'x-cle':neuf.cle}}).catch(()=>{});boite(alerte(x))}e.disabled=false};
const suivre=async()=>{clearTimeout(guet);const e=$('envoi');if(!S.cmd){e.hidden=false;boite();return}let o;try{o=await api('cadeaux/'+S.cmd.id+'/etat',{headers:cleH()})}catch(x){if(x.code===404||x.code===403){S.cmd=null;save();e.hidden=false;boite()}else boite(alerte(x),bt('sm','Réessayer',suivre));return}
 e.hidden=true;const garde=location.origin+'/#suivi='+S.cmd.id+'.'+S.cmd.cle,secours=()=>[el('p','petit','Garde ce lien de suivi pour toi seul. Il te ramène ici, même sur un autre téléphone.'),bt('sm','Copier mon lien de suivi',ev=>copie(ev.target,garde))];
 if(o.statut==='valide'){const t=(o.to?o.to+', ':'')+"j'ai préparé quelque chose pour toi : "+lien(),w=el('a','wave vert','Envoyer par WhatsApp');w.href='https://wa.me/?text='+encodeURIComponent(t);w.target='_blank';w.rel='noopener';const v=el('a','','Ouvrir le film');v.href=lien();v.target='_blank';const r=el('div','rang');r.append(w,bt('sm','Copier le lien',ev=>copie(ev.target,lien())));
  boite(el('h3','','Ton film est prêt'),el('p','adresse',lien()),r,v,...secours(),bt('sm','Faire un autre film',()=>{if(confirm('As-tu bien copié le lien de ce film ? Il ne sera plus affiché ici.')){S.cmd=null;save();suivre()}}));return}
 if(o.statut==='en_attente'){boite(el('h3','','Paiement en cours de vérification'),el('p','','Dès que ton paiement est confirmé, le lien du film apparaît ici.'),...secours(),bt('sm','Actualiser',suivre));guet=setTimeout(suivre,30000);return}
 const a=el('a','wave','Payer '+o.prix.toLocaleString('fr-FR')+' FCFA avec Wave');a.href=o.wave;a.target='_blank';a.rel='noopener';const l=el('label','f','Numéro Wave qui a payé'),n=el('input');n.type='text';n.inputMode='tel';n.autocomplete='tel';n.id='tel';l.append(n);
 const ok=bt('feu',"J'ai payé",async()=>{ok.disabled=true;$('suivi').querySelector('[role=alert]')?.remove();try{await api('cadeaux/'+S.cmd.id+'/paiement',{method:'POST',headers:{'Content-Type':'application/json',...cleH()},body:JSON.stringify({telephone:n.value})});await suivre()}catch(x){ok.disabled=false;ok.after(alerte(x))}});
 boite(...(o.statut==='refuse'?[el('p','',"Ce paiement n'a pas été retrouvé dans Wave. Vérifie le numéro, puis déclare-le à nouveau.")]:[]),el('h3','','Ton film est enregistré'),el('p','','Paie avec Wave, puis reviens ici et écris le numéro qui a payé.'),a,l,ok,...secours(),...(o.statut==='brouillon'?[bt('sm',"J'ai changé quelque chose, renvoyer",envoyer)]:[]))};
const recevoir=async()=>{document.body.classList.add('offert');const w=el('p');w.id='attente';w.textContent='Ton cadeau arrive…';document.body.append(w);let D;try{D={...vierge(),...await api('cadeaux/'+offert)}}catch(x){w.textContent=x.code===403?"Ce cadeau n'est pas encore prêt. Reviens un peu plus tard.":x.code===404?'Ce lien ne marche pas. Demande à la personne de te le renvoyer.':x.message;return}
 if(D.film){w.remove();return projette(D)}
 if(!TT[D.tis])D.tis='photos';if(!M[D.mus]&&D.mus!=='own')D.mus='afro';boutons();$('film').oncancel=e=>e.preventDefault();$('film').onclose=()=>location.reload();monde=self.Film?Film():null;monde?.son(pouls);w.remove();open(D)};
/* film déjà monté : le mot en lumière, on touche, la vidéo démarre avec le son */
const projette=D=>{const f=$('film'),v=el('video'),porte=$('porte'),pause=$('pause'),pas=n=>()=>{v.currentTime=Math.max(0,Math.min((v.duration||0)-.2,v.currentTime+n))};
 v.src=D.film;v.preload='auto';v.playsInline=true;v.setAttribute('playsinline','');v.disablePictureInPicture=true;$('ecran').after(v);f.classList.add('ferme','video');f.oncancel=e=>e.preventDefault();$('avant').setAttribute('aria-label','Reculer de 10 secondes');$('apres').setAttribute('aria-label','Avancer de 10 secondes');
 const trait=el('i','on');$('traits').replaceChildren(trait);f.showModal();monde=self.Film?Film():null;if(monde){monde.pose($('ecran'),'film');monde.voir(true);monde.charge([{mots:D.to},{coeur:1}],[],'photos');monde.va(0)}else porte.firstElementChild.textContent=D.to+'. Touche pour ouvrir';porte.focus();
 let cache;const reveille=()=>{f.classList.remove('calme');clearTimeout(cache);if(!v.paused)cache=setTimeout(()=>f.classList.add('calme'),2600)},etat=()=>{pause.textContent=v.ended?'Revoir':v.paused?'Reprendre':'Pause';reveille()};
 v.onplay=v.onpause=v.onended=etat;v.ontimeupdate=()=>{trait.style.transform='scaleX('+(v.duration?v.currentTime/v.duration:0)+')'};v.onwaiting=()=>f.classList.add('charge');v.onplaying=()=>{f.classList.remove('charge');f.classList.add('joue');setTimeout(()=>monde?.voir(false),1300)};
 v.onerror=()=>{const p=el('p','',"Le film n'arrive pas. Vérifie ta connexion, puis rouvre le lien.");f.classList.remove('ferme','charge','joue');$('mots').replaceChildren(p)};
 porte.onclick=()=>{porte.hidden=true;f.classList.remove('ferme');f.classList.add('charge');monde?.va(1);v.play().catch(etat);f.focus({preventScroll:true})};
 const bascule=()=>v.paused?v.play().catch(etat):v.pause();pause.onclick=bascule;$('avant').onclick=pas(-10);$('apres').onclick=pas(10);$('muet').onclick=()=>{muted=!muted;v.muted=muted;sonne()};
 f.onpointerdown=f.onpointermove=reveille;f.onfocusin=reveille;f.onkeydown=e=>{if(!porte.hidden)return;reveille();if(e.key==='ArrowRight')pas(10)();if(e.key==='ArrowLeft')pas(-10)();if(e.key===' '&&e.target===f){e.preventDefault();bascule()}}};
const boutons=()=>{$('porte').onclick=debut;$('avant').onclick=()=>show(Math.max(0,at-1));$('apres').onclick=()=>show(Math.min(stops.length,at+1));
 $('pause').onclick=()=>{if(at>=stops.length){playing=true;show(0);return}playing=!playing;$('pause').textContent=playing?'Pause':'Reprendre';if(playing){voice?.play().catch(()=>{});arm()}else{clearTimeout(wait);voice?.pause()}vol()};
 $('muet').onclick=()=>{muted=!muted;sonne();if(voice)voice.muted=muted;vol()};
 $('film').onkeydown=e=>{if(at<0)return;if(e.key==='ArrowRight'&&!$('apres').disabled)$('apres').click();if(e.key==='ArrowLeft'&&!$('avant').disabled)$('avant').click()}};
(async()=>{if(offert)return recevoir();db=await store();const o=await load();if(o?.list){S={...S,...o,list:o.list.map(m=>({...m,p:m.p.filter(u=>!u.startsWith('/photos/'))}))};if(o.list.some(m=>m.p.some(u=>u.startsWith('/photos/')))){S.list=S.list.filter(m=>m.p.length||m.v);if(!S.list.length)S={...vierge(),cmd:o.cmd}}}
 if(!TT[S.tis])S.tis='photos';if(!M[S.mus]&&!(S.mus==='own'&&S.own))S.mus='afro';
 ['to','from'].forEach(k=>{$(k).oninput=()=>{S[k]=$(k).value;save()}});
 $('creer').onclick=$('creer2').onclick=()=>va(true);$('retour').onclick=()=>va(false);self.onpopstate=()=>va(location.hash==='#atelier',false);
 $('vider').onclick=()=>{undo=JSON.stringify(S.list);S.list=[];save();grille();montre()};
 $('exemple').onclick=()=>open(EX);$('regarder').onclick=()=>open(S);$('offrir').onclick=offrir;$('envoi').onclick=envoyer;
 $('fermer').onclick=()=>$('feuille').close();$('feuille').onclose=()=>{clearTimeout(guet);const f=surFerme;surFerme=null;f?.()};$('feuille').onclick=e=>{if(e.target===$('feuille')){const b=$('feuille').getBoundingClientRect();if(e.clientY<b.top||e.clientX<b.left||e.clientX>b.right||e.clientY>b.bottom)$('feuille').close()}};
 $('quitter').onclick=()=>$('film').close();$('film').onclose=leave;boutons();addEventListener('pagehide',()=>{if(late)ecrit()});
 texte();regle();grille();monde=self.Film?Film():null;monde?.son(pouls);
 const sv=/^#suivi=([\w-]{22})\.([\w-]{32})$/.exec(location.hash);if(sv){S.cmd={id:sv[1],cle:sv[2]};save();history.replaceState(null,'','#atelier')}
 va(location.hash==='#atelier',false);if(sv)offrir();if(!monde){const i=el('img');i.src=PH('soleil');i.alt='';$('vitrine').append(i)}
 new IntersectionObserver(([x])=>{if(!$('film').open&&!$('accueil').hidden)monde?.voir(x.isIntersecting)}).observe($('une'));
 let large=innerWidth>=960;addEventListener('resize',()=>{const l=innerWidth>=960;if(l!==large){large=l;montre()}})
})();
}
