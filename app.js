{
const {CATS,BOX,YEARS,FX,both,toCur}=Tax,$=i=>document.getElementById(i),app=$('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nf=(n,d)=>new Intl.NumberFormat('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d}).format(Math.abs(n));
const money=(n,c='GBP',d)=>(n<-.004?'−':'')+(c==='GBP'?'£':'€')+nf(n,d??(Math.abs(n%1)>.004?2:0));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const dt=s=>new Date(s+'T12:00'),day=s=>dt(s).toLocaleDateString('en-GB',{day:'numeric',month:'short'}),long=s=>dt(s).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
const num=v=>{v=String(v).trim().replace(/[£€\s]/g,'');if(/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(v)||/^\d+,\d{1,2}$/.test(v))v=v.replace(/\./g,'').replace(',','.');else v=v.replace(/,/g,'');return v===''?0:/^\d*\.?\d*$/.test(v)&&v!=='.'?+v:NaN};
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let tx=new Map(),set={},ui=ls.get('tp-ui')||{},Y=YEARS[ui.y]?ui.y:2025,mode='load',col=null,setDoc=null,filt='all',q='',draft=null,view='home',P=null,imp=null,rep={t:'in'},cap=null,acct={user:null,busy:false,msg:''};
const inClaude=!!window.claude?.use,canSync=!inClaude&&!!window.TP_SYNC;
// on its own website the browser saves the export file itself
let dl=inClaude?null:{save:async({filename,data})=>{const a=document.createElement('a'),u=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:'text/csv;charset=utf-8'}));a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}};
// light, dark or whatever the device (or Claude) is using
let host=document.documentElement.dataset.theme;if(host===ui.theme)host=undefined;const look=()=>{const d=document.documentElement,t=ui.theme||host;if(t){if(d.dataset.theme!==t)d.dataset.theme=t}else delete d.dataset.theme};
new MutationObserver(()=>{const t=document.documentElement.dataset.theme;if(ui.theme){if(t!==ui.theme){host=t;look()}}else host=t}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});look();
if(ui.startY==='now')Y=YEARS[Tax.ukYear(today())]?Tax.ukYear(today()):Y;else if(YEARS[ui.startY])Y=+ui.startY;
const ready=()=>mode!=='load',raw=()=>[...tx.values()],list=()=>Tax.withMiles(raw()),calc=()=>both(list(),set,Y);
const IC={wage:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',lesson:'<path d="M12 7v14M3 18V5c4-1 7 0 9 2 2-2 5-3 9-2v13c-4-1-7 0-9 2-2-2-5-3-9-2z"/>',gig:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',sale:'<path d="M3 12V3h9l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>',rent:'<path d="M3 11l9-8 9 8v10H3zM9 21v-7h6v7"/>',interest:'<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',dividend:'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
travel:'<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4M9 14h.01M15 14h.01"/>',miles:'<path d="M4 14l2-6h12l2 6v5H4zM4 14h16M7.5 19v2M16.5 19v2"/><path d="M7.5 16.5h.01M16.5 16.5h.01"/>',gear:'<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="14" r="4"/><path d="M8 7h.01M12 7h.01M16 7h.01"/>',repairs:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-8 8l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 8-8z"/>',studio:'<path d="M5 21V4h14v17M3 21h18M9 8h.01M15 8h.01M9 12h.01M15 12h.01M10 21v-4h4v4"/>',office:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',goods:'<path d="M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/>',staff:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M18 15c3 1 4 3 4 6"/>',fees:'<path d="M6 2h9l4 4v16H6zM9 12h7M9 16h7M9 8h3"/>',bank:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',other:'<rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 20h20"/>',rentcost:'<path d="M3 11l9-8 9 8v10H3zM9 21v-7h6v7"/>',rentfin:'<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',si:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>'};
const svg=d=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`,icon=k=>IC[k]||IC[CATS[k]?.base]||IC.other,tile=k=>`<span class="ic ${CATS[k].t}">${svg(icon(k))}</span>`;
// built-in categories can be renamed or hidden; your own ones count as a built-in one for tax
const ORIG=Object.fromEntries(Object.entries(CATS).map(([k,c])=>[k,c.n])),BUILT=Object.keys(CATS),BASES=BUILT.filter(k=>!['wage','miles','si'].includes(k));
function applyCats(){for(const k in CATS)if(CATS[k].base)delete CATS[k];for(const k of BUILT)CATS[k].n=set.names?.[k]||ORIG[k];const own=(k,b,n,gone)=>{if(BASES.includes(b))CATS[k]={...CATS[b],n:n||CATS[b].n,base:b,gone}};
 for(const c of set.cats||[])own(c.id,c.base,c.n);for(const e of tx.values())if(!CATS[e.cat])own(e.cat,e.base,'',true)}
const shown=(t,keep)=>Object.keys(CATS).filter(k=>CATS[k].t===t&&(k===keep||(!CATS[k].gone&&!(set.hide||[]).includes(k))));
const usual=t=>{const a=shown(t),w=[set.def?.[t],ui['cat_'+t],t==='in'?'lesson':'travel'];return w.find(k=>a.includes(k))||a[0]},usualCur=()=>set.def?.cur||ui.cur||'GBP',usualSrc=()=>set.def?.src||ui.src||'UK';
const RATE={0:[0,0],20:[20,0],25:[30,0],30:[44,0],35:0,40:0,45:0};
const FLAG={UK:'<i class="fl gb" aria-hidden="true"></i>',CY:'<i class="fl cy" aria-hidden="true"></i>'};
const CTRY={UK:'UK',CY:'Cyprus',OT:'Another country'};

// ---------- saving: private to each signed-in person; this browser only when that is unavailable
const stash=()=>{if(mode==='local')ls.set('tp-local',{tx:raw(),set})};
function bar(m,link){$('bar').hidden=!m;$('bartext').textContent=m||'';if(link){const a=document.createElement('a');a.href='#setup-sync';a.textContent=link;$('bartext').append(a)}}
const idle=()=>{if(mode==='local')bar(inClaude?'Not signed in: entries are kept in this browser only.':'Entries are saved in this browser only.',canSync?'Sign in to sync your devices':'');else bar('')};
let chain={};const queue=(k,f)=>chain[k]=(chain[k]||Promise.resolve()).catch(()=>{}).then(f);
const retry=async f=>{try{return await f()}catch(e){if(e?.code!=='unavailable')throw e;await new Promise(r=>setTimeout(r,700+Math.random()*600));return f()}};
const bad=e=>{bar(e?.code==='quota_exceeded'?'Storage is full, so your last change was not saved.':'Your last change could not be saved. Check your connection and try it again.')};
function put(e){tx.set(e.id,e);render();stash();if(col){const{id,...b}=e;queue(id,()=>retry(()=>col.doc(id).set(b))).then(idle,bad)}}
function del(id){tx.delete(id);render();stash();if(col)queue(id,()=>retry(()=>col.doc(id).delete())).catch(bad)}
// many entries at once, a few at a time so the store isn't flooded
async function putMany(es){es.forEach(e=>tx.set(e.id,e));render();stash();if(!col)return true;const q=[...es];let n=0;const w=async()=>{for(let e;(e=q.shift());){const{id,...b}=e;await queue(id,()=>retry(()=>col.doc(id).set(b)));if(es.length>20&&++n%5===0&&q.length)bar(`Saving ${n} of ${es.length}…`)}};try{await Promise.all([w(),w(),w(),w()]);idle();return true}catch(e){bad(e);return false}}
// receipt photos: beside the entries when signed in, in this browser's own database otherwise
const idb=(m,f)=>new Promise((ok,no)=>{const o=indexedDB.open('taxpilot',1);o.onupgradeneeded=()=>o.result.createObjectStore('rc');o.onerror=()=>no(o.error);o.onsuccess=()=>{const t=o.result.transaction('rc',m),q=f(t.objectStore('rc'));t.oncomplete=()=>{o.result.close();ok(q.result)};t.onerror=t.onabort=()=>no(t.error)}});
const RC={put:(id,data)=>P?retry(()=>P.rc.doc(id).set({data})):idb('readwrite',s=>s.put(data,id)),get:async id=>P?(await P.rc.doc(id).get()).data()?.data:idb('readonly',s=>s.get(id)),del:id=>(P?P.rc.doc(id).delete():idb('readwrite',s=>s.delete(id))).catch(()=>{})};
// photos are shrunk until they fit the store's size limit for one document
async function shrink(file){const u=URL.createObjectURL(file);try{const im=new Image();im.src=u;await im.decode();let w=1500,q=.72,out;for(let i=0;i<9;i++){const k=Math.min(1,w/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);if(out.length<230000)return out;q>.5?q-=.1:w*=.8}throw 0}finally{URL.revokeObjectURL(u)}}
async function showRc(id){try{const d=await RC.get(id);if(!/^data:image\//.test(d||''))throw 0;$('vimg').src=d;$('view').showModal()}catch{toast('That receipt couldn’t be loaded.')}}
// after typing in a box the page isn't redrawn, or the next box you tap would lose its focus
function saveSet(quiet){quiet?applyCats():render();stash();if(setDoc){const b=JSON.parse(JSON.stringify(set));queue('set',()=>retry(()=>setDoc.set(b))).then(idle,bad)}}
function goLocal(){if(mode!=='load')return;const l=ls.get('tp-local');mode='local';if(l){tx=new Map(l.tx.map(e=>[e.id,e]));set=l.set||{}}idle();render()}
function attach(db,paths,onDead){
 const t=setTimeout(()=>{if(mode==='load')bar('Still connecting to your saved entries…')},10000);let a=false,b=false;
 const c=db.collection(paths.tx),d=db.doc(paths.set);
 const done=()=>{if(!a||!b||mode==='db')return;clearTimeout(t);mode='db';col=c;setDoc=d;P={rc:db.collection(paths.rc)};bar('');
  // entries made in this browser before signing in move into the account, with their receipts
  const l=ls.get('tp-local');if(l){const fresh=l.tx.filter(e=>!tx.has(e.id));putMany(fresh).then(async ok=>{for(const e of l.tx)if(e.rc){const x=await idb('readonly',s=>s.get(e.rc)).catch(()=>0);if(x)await RC.put(e.rc,x)}if(ok)ls.set('tp-local',null)}).catch(bad);
   if(l.set&&Object.keys(l.set).length){const reps=[...(set.repeats||[]),...(l.set.repeats||[]).filter(x=>!(set.repeats||[]).some(y=>y.id===x.id))];set=Object.keys(set).length?{...set,repeats:reps}:l.set;saveSet()}}
  render()};
 const dead=()=>{clearTimeout(t);if(mode==='load')return onDead();bar('The connection to your saved entries was lost. Reload the page before adding more.')};
 c.onSnapshot(s=>{if(s.metadata.fromCache&&!a)return;a=true;const m=new Map(s.docs.map(x=>[x.id,{...x.data(),id:x.id}]).filter(([,e])=>(ORIG[e.cat]||BASES.includes(e.base))&&typeof e.amount==='number'&&/^\d{4}-\d\d-\d\d$/.test(e.date)));tx=m;done();if(mode==='db')render()},dead);
 d.onSnapshot(s=>{if(s.metadata.fromCache&&!b)return;b=true;set=s.exists?JSON.parse(JSON.stringify(s.data())):{};done();if(mode==='db'&&!app.contains(document.activeElement))render()},dead);
}
async function connect(){
 if(inClaude){let db,u,id;const t=setTimeout(()=>bar('Still connecting to your saved entries…'),10000);try{[db,u]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);id=u&&await u.id()}catch{}clearTimeout(t);if(!db||!id)return goLocal();const b='data/users/'+id;return attach(db,{tx:b+'/ledger/entries',set:b+'/setup',rc:b+'/ledger/receipts'},goLocal)}
 if(!canSync)return goLocal();
 try{await new Promise((ok,no)=>{const e=document.createElement('script');e.src='lib/cloud.js';e.onload=ok;e.onerror=no;document.head.append(e)});
  Cloud.init(window.TP_SYNC,u=>{acct.busy=false;acct.user=u;if(u){const b='users/'+u.id;attach(Cloud.db,{tx:b+'/entries',set:b+'/meta/setup',rc:b+'/receipts'},goLocal)}else if(mode==='load')goLocal();else if(inSetup())render()},bad)}catch{goLocal()}
}
const AUTH={'auth/invalid-credential':'That email and password don’t match an account.','auth/wrong-password':'That email and password don’t match an account.','auth/user-not-found':'That email and password don’t match an account.','auth/email-already-in-use':'There’s already an account with that email. Sign in instead.','auth/weak-password':'Choose a longer password, at least 6 characters.','auth/invalid-email':'That doesn’t look like an email address.','auth/too-many-requests':'Too many tries. Wait a few minutes, then try again.','auth/network-request-failed':'No connection. Check your internet and try again.'};
async function auth(how){const e=$('acmail').value.trim(),p=$('acpass')?.value||'';if(!e||(how!=='reset'&&!p)){$('acmsg').textContent=how==='reset'?'Enter your email first.':'Enter your email and password.';return}
 $('acmsg').textContent='One moment…';try{await Cloud[how](e,p);if(how==='reset')$('acmsg').textContent='If that email has an account, a reset link is on its way.'}catch(x){if($('acmsg'))$('acmsg').textContent=AUTH[x?.code]||'That didn’t work. Try again in a moment.'}}

// ---------- add and edit
function chips(){$('cats').innerHTML=shown(draft.type,draft.cat).map(k=>[k,CATS[k]]).map(([k,c])=>`<label><input type="radio" name="cat" id="c-${k}" value="${k}" ${draft.cat===k?'checked':''}><span>${svg(icon(k))}${esc(c.n)}</span></label>`).join('')}
function shape(){
 const k=CATS[draft.cat]?.k,inn=draft.type==='in',mi=draft.cat==='miles';
 for(const b of $('ty').children)b.setAttribute('aria-pressed',b.dataset.t===draft.type);
 for(const b of $('cu').children)b.setAttribute('aria-pressed',b.dataset.c===draft.cur);
 $('dlg').classList.toggle('out',!inn);
 $('dt').textContent=(draft.id?'Edit ':'Add ')+(inn?'income':'expense');
 $('dl').textContent=k==='wage'?'Employer':inn?'From':'What for';
 $('sl').textContent=k==='rent'||k==='rentcost'||k==='rentfin'?'Where the property is':k==='interest'||k==='dividend'?'Where it was paid from':inn?'Where you did the work':'Which country’s work it was for';
 $('srcs').innerHTML=Object.entries(CTRY).map(([s,n])=>`<label><input type="radio" name="src" id="s-${s}" value="${s}" ${draft.src===s?'checked':''}><span>${FLAG[s]||''}${n}</span></label>`).join('');
 $('srcf').hidden=k==='si';$('taxes').hidden=!inn;$('sif').hidden=k!=='wage';$('shf').hidden=inn||k!=='exp';
 $('cu').hidden=mi;$('amount').placeholder=mi?'0 miles':'0.00';$('amount').setAttribute('aria-label',mi?'Miles':'Amount');$('vehf').hidden=!mi;$('mcalc').hidden=!mi;if(mi){$('shf').hidden=true;$('dl').textContent='Trip';milesNow()}
 $('rcf').hidden=inn||mi;$('repf').hidden=!!draft.id||mi;$('rctxt').textContent=draft.rc||draft.rcNew?'Change photo':'Add photo';$('rcdel').hidden=!(draft.rc||draft.rcNew);$('rcimg').hidden=!draft.rcSrc;if(draft.rcSrc)$('rcimg').src=draft.rcSrc;
 $('again').textContent=draft.id?'Delete':'Save, add another';
}
function milesNow(){const m=num($('amount').value),d=$('date').value||today();if(!(m>0)){$('mcalc').textContent=`${Math.round(Tax.mileRate(Tax.ukYear(d))[0]*100)}p a mile for a car or van on this date.`;return}
 const id='~',a=Tax.withMiles([...raw().filter(e=>e.id!==draft.id),{id,cat:'miles',type:'out',miles:m,veh:$('veh').value,date:d,made:draft.made||Date.now()}]).find(e=>e.id===id).amount;$('mcalc').textContent=`= ${money(a,'GBP',2)} claim`}
function open(type,e){
 if(!ready())return toast('Still loading your entries');
 draft=e?{share:100,...e,...(e.cat==='miles'?{amount:e.miles}:{})}:{type,cat:usual(type),cur:usualCur(),src:usualSrc(),date:today(),share:100};
 fill();if(draft.rc){const d0=draft;RC.get(draft.rc).then(x=>{if(draft===d0&&/^data:image\//.test(x||'')&&!d0.rcNew){d0.rcSrc=x;shape()}},()=>{})}if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0;$('amount').focus({preventScroll:true})
}
function fill(){chips();$('err').textContent='';for(const f of['amount','tax','si','share','desc','date'])$(f).value=draft[f]||'';$('veh').value=draft.veh||'car';$('rep').value=draft.rep||'';$('rcfile').value='';shape()}
function read(){for(const f of['amount','tax','si','share','desc','date'])draft[f]=$(f).value;draft.veh=$('veh').value;draft.rep=$('rep').value}
let saving=false;async function save(more){
 if(saving)return;read();const a=num(draft.amount),t=num(draft.tax),si=num(draft.si),sh=num(draft.share),k=CATS[draft.cat]?.k;
 const m=!(a>0)?[draft.cat==='miles'?'Enter how many miles.':'Enter an amount above zero.','amount']:!draft.date?['Choose a date.','date']:draft.type==='in'&&!(t>=0&&t<=a)?['Tax taken off can’t be more than the amount.','tax']:k==='wage'&&!(si>=0&&si<=a)?['Social insurance can’t be more than the amount.','si']:k==='exp'&&draft.cat!=='miles'&&!(sh>0&&sh<=100)?['Business share must be between 1 and 100.','share']:null;
 if(m){$('err').textContent=m[0];$(m[1]).focus({preventScroll:m[1]==='amount'});$('dlg').scrollTo(0,m[1]==='amount'?0:$('dlg').scrollTop);return}
 const e={id:draft.id||crypto.randomUUID(),type:draft.type,cat:draft.cat,amount:a,cur:draft.cur,date:draft.date,src:k==='si'?'CY':draft.src,desc:draft.desc.trim(),made:draft.made||Date.now()};
 if(CATS[e.cat].base)e.base=CATS[e.cat].base;if(e.type==='in'&&t)e.tax=t;if(k==='wage'&&si)e.si=si;if(k==='exp')e.share=sh||100;if(e.cat==='miles'){e.miles=a;e.veh=draft.veh;e.cur='GBP';e.share=100;e.amount=Tax.withMiles([...raw().filter(x=>x.id!==e.id),e]).find(x=>x.id===e.id).amount}
 const d1=draft,old=d1.id&&tx.get(d1.id)?.rc;if(draft.rc)e.rc=draft.rc;if(draft.imp)e.imp=draft.imp;
 if(draft.rcNew&&e.type==='out'){saving=true;$('save').textContent='Saving…';const id=crypto.randomUUID();try{await RC.put(id,draft.rcNew);e.rc=id}catch{$('err').textContent='The photo couldn’t be saved. Try again, or remove it and save without.';$('dlg').scrollTo(0,0);return}finally{saving=false;$('save').textContent='Save'}}
 if(old&&old!==e.rc)RC.del(old);
 if(!draft.id&&draft.rep&&e.cat!=='miles'){const{id,made,rc,date,...tpl}=e;set={...set,repeats:[...(set.repeats||[]),{id:crypto.randomUUID(),tpl,every:draft.rep,day:+date.slice(8),next:step(date,draft.rep,+date.slice(8))}]};saveSet()}
 Object.assign(ui,{['cat_'+e.type]:e.cat,cur:e.cur,src:draft.src});ls.set('tp-ui',ui);
 put(e);toast('Saved. '+counts(e.date)+(!d1.id&&d1.rep&&e.cat!=='miles'?' It will repeat.':''));
 if(more){draft={type:e.type,cat:e.cat,cur:e.cur,src:draft.src,date:e.date,share:100};fill();$('dlg').scrollTop=0;$('amount').focus({preventScroll:true})}else $('dlg').close()
}
function counts(d){const a=[];for(const y of Object.values(YEARS)){if(d>=y.uk[0]&&d<=y.uk[1])a.push('UK '+y.ukn);if(d>=y.cy[0]&&d<=y.cy[1])a.push('Cyprus '+y.cyn)}return a.length?'Counts in '+a.join(' and ')+'.':'This date is outside the tax years TaxPilot covers.'}
// ---------- repeating entries: nothing is added until you press Add
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function step(date,every,dayOf){const d=dt(date);if(every!=='month'){d.setDate(d.getDate()+(every==='week'?7:14));return iso(d)}const y=d.getFullYear(),m=d.getMonth()+1;return iso(new Date(y,m,Math.min(dayOf,new Date(y,m+1,0).getDate()),12))}
const EVERY={week:'every week','2week':'every 2 weeks',month:'every month'};
const dates=x=>{const a=[];for(let d=x.next;d<=today()&&a.length<260;d=step(d,x.every,x.day))a.push(d);return a};
const dueNow=()=>(set.repeats||[]).map(x=>({x,d:dates(x)})).filter(q=>q.d.length);
const tplName=t=>(t.desc||CATS[t.cat].n)+' '+money(t.amount,t.cur);
// the id comes from the rule and the date, so two devices can't add the same one twice
const fromRule=(x,date)=>({...x.tpl,id:'r-'+x.id+'-'+date,date,made:Date.now()});
const move=(id,n)=>{set={...set,repeats:set.repeats.map(x=>x.id===id?{...x,next:dates(x).slice(0,n).reduce(d=>step(d,x.every,x.day),x.next)}:x)}};
function dueCard(){const q=dueNow();if(!q.length)return'';const n=q.reduce((t,a)=>t+a.d.length,0);return`<section class="due"><div class="top"><h2>${n} repeating ${n===1?'entry is':'entries are'} ready</h2>${n>1?'<button class="ghost" data-rall="1">Add all '+n+'</button>':''}</div>${q.map(({x,d})=>`<div class="li"><span>${esc(tplName(x.tpl))}<small>${day(d[0])}${d.length>1?`, then ${d.length-1} more`:''}</small></span><button class="ghost" data-radd="${esc(x.id)}">Add</button><button data-rskip="${esc(x.id)}">Skip</button></div>`).join('')}</section>`}
let tt;function toast(m,act,fn){const b=$('toast');b.textContent=m;if(act){const x=document.createElement('button');x.textContent=act;x.onclick=()=>{b.hidden=true;fn()};b.append(x)}b.hidden=false;if($('dlg').open)$('dlg').append(b);else document.body.append(b);clearTimeout(tt);tt=setTimeout(()=>b.hidden=true,act?8000:4000)}

// ---------- home
const days=d=>Math.round((dt(d)-dt(today()))/864e5),due=d=>{const n=days(d);return long(d)+(n>0?`, ${n} day${n===1?'':'s'} left`:n===0?', today':', passed')};
function scale(r){
 const cy=r.s.res==='cy',y=YEARS[Y],inc=cy?r.cy.gross+r.cy.interest+r.cy.dividends:r.uk.total,c=cy?'EUR':'GBP';
 const pa=r.uk.it.pa,b=cy?y.bands.map(x=>[x[0],x[1]]):[[pa,0],[pa+37700,.2],[125140,.4],[1e12,.45]],max=Math.max(cy?75000:62000,inc*1.12);
 let lo=0,segs='',ticks='';for(const[hi,rt]of b){const w=(Math.min(hi,max)-lo)/max*100;if(w<=0)break;segs+=`<span style="width:${w}%;background:${(q=>q?`color-mix(in srgb,var(--tone) ${q[0]}%,var(--card))`:'var(--clayf);color:#fff;box-shadow:none')(RATE[Math.round(rt*100)])}">${w>5?Math.round(rt*100)+'%':''}</span>`;if(hi<max&&w>5)ticks+=`<span style="left:${hi/max*100}%">${cy?hi/1000+'k':money(hi,c,0)}</span>`;lo=hi}
 const p=Math.min(inc/max*100,98.5);
 return`<div class="scale" role="img" aria-label="Taxable income ${money(inc,c)} on the ${cy?'Cyprus':'UK'} tax bands"><div class="ptr"><i style="left:max(10px,${p}%)"></i><em style="${p>50?`right:calc(${100-p}% + 16px)`:`left:calc(${p}% + 24px)`}">${money(inc,c,0)} income<span> after costs</span></em></div><div class="track">${segs}</div><div class="tick">${ticks}</div></div>`}
function status(r,d){const v=r.balance;return!r.count?'No entries in this year yet':r.mustFile===false&&v<=0?'No return needed on these entries':v===0?'Nothing to pay so far':v<0?'Claim it on your return':'Due '+due(d)}
const total=(n,r,c,d,f)=>`<div class="read"><p>${f?FLAG[f]:''}${n?n+(r.balance<0?' refund':' tax to pay'):r.balance<0?'Refund':'Tax to pay'}</p><b>${money(Math.abs(r.balance),c,0)}</b><span class="pill">${status(r,d)}</span></div>`;
const other=(k,n,r,c,d)=>`<button class="other" data-go="${k==='uk'?'uk':'cyprus'}">${FLAG[k.toUpperCase()]}<span><strong>${n} ${r.balance<0?'refund':'tax to pay'}</strong><small class="mut">${status(r,d)}</small></span><b>${money(Math.abs(r.balance),c,0)}</b></button>`;
function late(r){return Y===2025&&r.s.res==='cy'&&r.cy.mustFile&&days('2026-11-30')<0}
function row(e){const c=CATS[e.cat];return`<button class="row" data-id="${esc(e.id)}">${tile(e.cat)}<b>${esc(e.desc||c.n)}</b><span class="n ${e.type==='out'?'out':''}">${e.type==='out'?'−':'+'}${money(e.amount,e.cur,2)}</span><small>${e.desc?esc(c.n):''}${e.src!=='UK'?(e.desc?', ':'')+CTRY[e.src]:''}${e.share<100?`, ${e.share}% business`:''}${e.cat==='miles'?`, ${nf(e.miles,e.miles%1?1:0)} miles`:''}${e.rc?', receipt':''}</small><small>${day(e.date)}</small></button>`}
function home(){
 const r=calc(),y=YEARS[Y],cyMain=r.s.res==='cy',c=cyMain?'EUR':'GBP',w=cyMain?y.cy:y.uk,L=Tax.within(list(),w).filter(e=>e.cat!=='si');
 const v=e=>toCur(e.amount,e.cur,c,e.date,r.s)*(e.type==='out'?(e.share??100)/100:1),inn=L.filter(e=>e.type==='in').reduce((t,e)=>t+v(e),0),out=L.filter(e=>e.type==='out').reduce((t,e)=>t+v(e),0);
 const A=['uk','UK '+y.ukn,r.uk,'GBP',y.ukDue],B=['cy','Cyprus '+y.cyn,r.cy,'EUR',y.cyDue],M=cyMain?B:A,O=cyMain?A:B;
 const ms=[];for(let d=dt(w[0].slice(0,7)+'-01'),i=0;i<12;i++,d.setMonth(d.getMonth()+1)){const f=x=>L.filter(e=>e.type===x&&(dt(e.date).getFullYear()*12+dt(e.date).getMonth()===d.getFullYear()*12+d.getMonth()||(i===0&&e.date.slice(0,7)<w[0].slice(0,7))||(i===11&&dt(e.date)>d&&e.date.slice(0,7)!==d.toISOString().slice(0,7)))).reduce((t,e)=>t+v(e),0);ms.push([d.toLocaleDateString('en-GB',{month:'narrow'}),f('in'),f('out'),d.toLocaleDateString('en-GB',{month:'long'})])}
 const top=Math.max(1,...ms.flatMap(m=>[m[1],m[2]])),rec=list().sort((a,b)=>(b.made||0)-(a.made||0)).slice(0,6);
 return`<div class="hero"><div class="w">${late(r)?`<div class="warn"><b>Your Cyprus 2025 return looks overdue.</b> It was due 31 October 2026, and filing without penalties ended 30 November. Late filing costs €150, plus 5% of any unpaid tax. Another 5% is added if it is still unpaid on 1 January 2027.</div>`:''}
 ${total(...M.slice(1),cyMain?'CY':'UK')}${r.uk.poaDue&&!cyMain?`<p style="margin-top:10px">Plus a ${money(r.uk.poaDue)} payment on account the same day, and again on 31 July.</p>`:''}${scale(r)}</div></div>
 <div class="w"><div class="adds"><button data-add="in">${svg('<path d="M12 5v14M5 12h14"/>')}Add income</button><button data-add="out">${svg('<path d="M5 12h14"/>')}Add expense</button></div>${dueCard()}${other(...O)}
 <div class="trio"><div><span>Money in</span><b>${money(inn,c,0)}</b></div><div><span>Money out</span><b>${money(out,c,0)}</b></div><div><span>Left over</span><b>${money(inn-out,c,0)}</b></div></div>
 <div class="two"><section><h2>Month by month</h2><div class="bars" role="img" aria-label="Money in and out each month">${ms.map(m=>`<div title="${m[3]}: in ${money(m[1],c,0)}, out ${money(m[2],c,0)}"><i style="height:${m[1]/top*100}%"></i><i style="height:${m[2]/top*100}%"></i></div>`).join('')}</div><div class="mon">${ms.map(m=>`<span>${m[0]}</span>`).join('')}</div><div class="keyl"><span><i></i>In</span><span><i></i>Out</span></div></section>
 <section><h2>Last added</h2><div style="margin-top:8px">${rec.length?rec.map(row).join(''):`<div class="trioic">${tile('wage')+tile('lesson')+tile('gig')}</div><p class="empty mut">Nothing yet. Add a payslip, a lesson or a gig and your tax works itself out from there.</p>`}</div></section></div></div>`}

// ---------- entries
function rows(){
 const s=q.toLowerCase(),L=list().filter(e=>(filt==='all'||e.type===filt)&&(!s||(e.desc+' '+CATS[e.cat].n+' '+CTRY[e.src]+' '+e.amount).toLowerCase().includes(s))).sort((a,b)=>b.date.localeCompare(a.date)||(b.made||0)-(a.made||0));
 if(!L.length)return`<p class="empty mut">${tx.size?'No entries match.':'No entries yet. Press + to add your first one.'}</p>`;
 const by={};L.forEach(e=>(by[e.date.slice(0,7)]||=[]).push(e));
 const m=(a,t)=>['GBP','EUR'].map(c=>[c,a.filter(e=>e.type===t&&e.cur===c).reduce((x,e)=>x+e.amount,0)]).filter(x=>x[1]).map(x=>`<i class="${t}">${t==='in'?'+':'−'}${money(x[1],x[0],0)}</i>`);
 return Object.entries(by).map(([k,a])=>`<div class="mh"><span>${dt(k+'-01').toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</span><span>${[...m(a,'in'),...m(a,'out')].join('')}</span></div>${a.map(row).join('')}`).join('')}
function entries(){return`<div class="hero" style="padding-bottom:24px"><div class="w"><div class="top"><h1>Entries</h1><div class="seg" id="fl" role="group" aria-label="Show">${[['all','All'],['in','Income'],['out','Expenses']].map(([k,n])=>`<button data-f="${k}" aria-pressed="${filt===k}">${n}</button>`).join('')}</div></div></div></div><div class="w body"><div class="tools"><input id="q" type="search" placeholder="Search" aria-label="Search entries" value="${esc(q)}"><div><a class="btn ghost" href="#import" style="text-decoration:none">Import from your bank</a></div></div><div id="list">${rows()}</div><p style="margin-top:24px;display:flex;gap:10px;flex-wrap:wrap"><button class="ghost" id="csv" ${dl&&tx.size?'':'hidden'}>Export CSV</button></p></div>`}

// ---------- returns
const plain=t=>String(t).replace(/<[^>]+>/g,'').replace(/&ensp;/g,' ');
const steps=a=>{if(cap){const x=a.filter(Boolean);cap.push({rows:x.map(([l,v])=>[plain(l),plain(v)]),strong:x.map((q,i)=>q[2]==='tot'?i:-1).filter(i=>i>=0)})}return`<dl class="steps">${a.filter(Boolean).map(([l,v,c])=>`<div class="${c||''}"><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`};
const form=(t,s,b,cur)=>{b=b.filter(x=>x&&x[2]!==0&&x[2]!=null);if(cap&&b.length)cap.push({h2:t,note:s},{rows:b.map(([n,l,v,dec])=>[n,l,typeof v==='number'?money(v,cur,dec?2:0):String(v)]),small:1,w:{0:22}});return b.length?`<section class="form"><div class="fh"><h3>${esc(t)}</h3><p class="mut">${s}</p></div>${b.map(([n,l,v,dec])=>{const tn=typeof v==='number',raw=tn?(dec?(cur==='EUR'?v.toFixed(2).replace('.',','):v.toFixed(2)):String(Math.round(v))):v;return`<div class="bx${n?'':' nn'}"><div class="no">${n}</div><span>${esc(l)}</span><button data-copy="${esc(raw)}" aria-label="Copy ${esc(l)}">${tn?money(v,cur,dec?2:0):esc(v)}</button></div>`}).join('')}</section>`:''};
const notes=a=>(cap&&cap.push({h2:'Assumptions and things to check'},{list:a.filter(Boolean).map(plain)}),a).filter(Boolean).map(n=>`<li>${n}</li>`).join('');
const tabs=v=>`<div class="seg" role="group" aria-label="Country"><button data-go="uk" aria-pressed="${v==='uk'}">${FLAG.UK}UK</button><button data-go="cyprus" aria-pressed="${v==='cyprus'}">${FLAG.CY}Cyprus</button></div>`;
function ukv(){
 const{uk:r,s}=calc(),y=YEARS[Y],m=n=>money(n),neg=n=>'−'+money(n),f=r.ftc,big=r.turnover>=90000,small=r.turnover>0&&r.turnover<=1000&&!r.costs;
 const intFr=r.intF>2000||r.intFTax>0,divFr=r.divF>500||r.divFTax>0,foreign=intFr||divFr||r.pf.gross&&!r.rentExempt||f.length;
 const sa=(n,l)=>big?['',l]:[n,l];
 return`<div class="hero" style="padding-bottom:26px"><div class="w"><div class="top"><h1>UK ${y.ukn}</h1>${tabs('uk')}</div><div style="margin-top:16px">${total('',r,'GBP',y.ukDue)}</div></div></div><div class="w body">
 <div class="two" style="margin-bottom:34px;align-items:start"><section class="panel"><h2 style="margin-bottom:8px">How it adds up</h2>${steps([r.wages&&['Employment',m(r.wages)],(r.turnover||r.costs)&&['Self-employed profit',m(r.profit)],r.lossUsed&&['Losses from earlier years',neg(r.lossUsed),'sub'],(r.pu.gross||r.pf.gross)&&['Property profit',m(r.rentP)],r.sv&&['Interest',m(r.sv)],r.dv&&['Dividends',m(r.dv)],['Total income',m(r.total)],['Tax-free personal allowance',neg(Math.min(r.it.pa,r.total)),'sub'],['Income Tax',m(r.it.total)],(r.penGross||r.giftGross)&&r.saved>0&&['(saves '+m(r.saved)+' through pension and Gift Aid relief)','','sub'],r.finRel&&['Relief for rental mortgage interest',neg(r.finRel)],r.credit&&['Relief for foreign tax',neg(r.credit)],['Class 4 National Insurance',m(r.c4)],r.atSource&&['Tax already taken off',neg(r.atSource)],r.sl&&['Student loan',m(r.sl)],r.pg&&['Postgraduate loan',m(r.pg)],r.paid&&['Payments on account already made',neg(r.paid)],[r.balance<0?'Refund due':'To pay by '+long(y.ukDue),m(Math.abs(r.balance)),'tot'],r.poaDue&&['First payment on account, same day',m(r.poaDue)],r.poaDue&&['Second payment on account, 31 July '+(Y+2),m(r.poaDue)]])}</section>
 <section class="panel notes"><h2>Check before you file</h2><ul>${notes([
  r.res?'Worked out as a <b>UK resident</b>, so income from everywhere is included. Change this in Setup.':'Worked out as <b>not UK resident</b>: only UK work and property is included. You also need the Residence pages (SA109), including the claim for a personal allowance.',
  Y===2026&&'This year runs to 5 April 2027, so these are running figures. The box numbers are from the 2025/26 form.',
  Y===2025&&r.count&&'Filing for the first time? You need a Unique Taxpayer Reference before you can send this, and it can take weeks to arrive.',
  r.useAllow&&!small&&`Your costs are lower than the £1,000 trading allowance, so it uses the allowance in their place.`,
  small&&'Self-employed income of £1,000 or less is tax-free and usually needs no self-employment page.',
  r.rentExempt&&'Rent of £1,000 or less in total is tax-free, so it is left out.',
  r.penOver&&'Your pension payments are more than you can normally get tax relief on (your UK earnings, or £3,600 if higher). Check this before claiming.',
  r.penPaid&&'Pension relief assumes a personal pension where the provider adds the 20%. Don’t enter workplace pension payments taken from your pay.',
  r.giftGross*.2>r.it.total&&'You have given more through Gift Aid than your tax covers, so you may owe the difference.',
  r.plans.length&&`Student loan worked out above £${nf(r.slTh,0)}. It isn’t included in payments on account.`,
  (r.boxes[12]||0)>0&&Tax.within(list(),y.uk).some(e=>e.cat==='miles')&&'Mileage uses HMRC’s flat rates and is in “Car, van and travel”. Once you use them for a vehicle, you keep using them for that vehicle.',
  r.loss&&`Self-employed loss of ${m(r.loss)}: shown as carried forward. Setting it against this year’s other income may save tax sooner (box 33).`,
  big&&'Takings are £90,000 or more, so you need the full self-employment pages (SA103F). Box numbers are left off.',
  (r.boxes[19]||0)>0&&'Instruments and equipment are counted in full under the cash basis, in “Other allowable expenses”. Cars don’t qualify.',
  f.some(x=>x.where==='Cyprus')&&'Relief for Cyprus tax is an estimate from your Cyprus '+y.cyn+' figures, because the two tax years don’t line up.',
  r.intFTax+r.divFTax>0&&'Under the UK–Cyprus treaty, interest and ordinary dividends paid to a UK resident aren’t taxed in Cyprus. Claim back any Cyprus tax from Cyprus: the UK gives no relief for it.',
  r.skipped&&'Lessons in the UK are left out because you said you have no fixed base there.',
  r.turnover+r.pu.gross+r.pf.gross>30000&&Y===2025&&'Self-employed and rental takings over £30,000: you are likely to need Making Tax Digital software from 6 April 2027. TaxPilot can’t send those quarterly updates.',
  'It doesn’t cover: Scottish rates, the Child Benefit charge, Marriage Allowance, benefits in kind, capital gains, or losses on property.'])}</ul></section></div>
 <div class="top"><h2>Figures to copy across</h2><a href="https://www.gov.uk/log-in-file-self-assessment-tax-return">Open HMRC sign-in</a></div><p class="mut" style="margin:-8px 0 14px">Press a figure to copy it. Income is rounded down and costs rounded up to whole pounds.</p>
 <div class="forms">${form('SA100: which pages you need','Page TR 2. Answer yes to these.',[r.jobs.length&&['1','Employment','Yes'],(r.turnover||r.costs)&&!small&&['2','Self-employment','Yes'],r.pu.gross&&!r.rentExempt&&['4','UK property','Yes'],foreign&&['5','Foreign','Yes'],!r.res&&r.count&&['8','Residence','Yes']])}
 ${r.jobs.map(j=>form('Employment: '+j.name,'SA102, one page per employer',[['Box 1','Pay before tax',j.pay],['Box 2','UK tax taken off',j.tax],['Box 5','Employer’s name',j.name]],'GBP')).join('')}
 ${small?'':form(big?'Self-employment (full)':'Self-employment (short)',big?'SA103F':'SA103S',[[...sa('Box 9','Turnover'),r.turnover],r.useAllow?[...sa('Box 10.1','Trading income allowance'),r.allow]:0,...(r.useAllow?[]:Object.keys(BOX).map(b=>[...sa('Box '+b,BOX[b]),r.boxes[b]||0])),!r.useAllow&&[...sa('Box 20','Total allowable expenses'),r.costs],[...sa('Box 21','Net profit'),r.useAllow?r.turnover:r.profit],[...sa('Box 22','Net loss'),r.loss],[...sa('Box 28','Net business profit for tax'),r.profit],[...sa('Box 29','Loss brought forward, used this year'),r.lossUsed],[...sa('Box 31','Total taxable profits'),r.taxProfit],[...sa('Box 32','Net business loss for tax'),r.loss],[...sa('Box 35','Loss to carry forward'),r.lossCf]],'GBP')}
 ${r.rentExempt?'':form('UK property','SA105. I couldn’t check these box numbers against the 2026 form, so match them by name.',[['Box 20','Total rents',r.pu.gross],['Box 20.1','Property income allowance',r.pu.allow],['Box 21','Tax taken off',r.pu.tax],!r.pu.allow&&['Box 29','Total costs',r.pu.costs],['Box 38','Adjusted profit',r.pu.profit],['Box 40','Taxable profit',r.pu.profit],['Box 44','Residential finance costs',r.pu.fin]],'GBP')}
 ${form('Interest and dividends','SA100, page TR 3',[r.intTax?['Box 1','Taxed UK interest, after tax',r.intUK-r.intTax]:['Box 2','Untaxed UK interest',r.intUK],!intFr&&['Box 3','Untaxed foreign interest',r.intF],['Box 4','Dividends from UK companies',r.divUK],!divFr&&['Box 6','Foreign dividends',r.divF]],'GBP')}
 ${form('Pension and Gift Aid','SA100, page TR 4',[['Box 1','Pension payments, with the 20% added',r.penGross],['Box 5','Gift Aid payments',r.giftPaid]],'GBP')}
 ${form('Student loans','SA100, page TR 5',[r.hasLoan&&['Box 1','Repayments are due','X'],['Box 2','Student loan taken by your employer',r.plans.length?r.slPaid:0],['Box 3','Postgraduate loan taken by your employer',r.pgAll||r.pgPaid?r.pgPaid:0]],'GBP')}
 ${form('Foreign','SA106. Use one line per country. The code for Cyprus is CYP.',[intFr&&['F 2, B','Foreign interest before tax',r.intF],intFr&&['F 2, C','Foreign tax on that interest',r.intFTax,1],divFr&&['F 2, B','Foreign dividends before tax',r.divF],divFr&&['F 2, C','Foreign tax on those dividends',r.divFTax,1],!r.rentExempt&&['F 4','Rents from property abroad',r.pf.gross],!r.rentExempt&&['F 4','Costs of property abroad',r.pf.allow||r.pf.costs],!r.rentExempt&&['F 4, B','Profit from property abroad',r.pf.profit],...f.flatMap(x=>[[x.label==='Property'?'F 4, C':x.label==='Interest'||x.label==='Dividends'?0:'F 7, C',`${x.label}, ${x.where}: foreign tax`,x.label==='Interest'||x.label==='Dividends'?0:x.tax,1],[x.label==='Employment'||x.label==='Self-employment'?'F 7, F':'',`${x.label}, ${x.where}: taxable amount`,x.label==='Employment'||x.label==='Self-employment'?x.amt:0]]),['Box 2','Total Foreign Tax Credit Relief',r.credit,1]],'GBP')}</div>
 <p class="mut">TaxPilot isn’t connected to HMRC and doesn’t send anything. HMRC works out your final bill when you file.</p></div>`}
function cyv(){
 const{cy:r,s}=calc(),y=YEARS[Y],m=n=>money(n,'EUR'),neg=n=>'−'+money(n,'EUR'),p=n=>Math.round(n*1e4)/100+'%';
 return`<div class="hero" style="padding-bottom:26px"><div class="w"><div class="top"><h1>Cyprus ${y.cyn}</h1>${tabs('cyprus')}</div><div style="margin-top:16px">${total('',r,'EUR',y.cyDue)}</div>${late(calc())?'<div class="warn" style="margin:16px 0 0"><b>Overdue.</b> File as soon as you can: another 5% is added to tax still unpaid on 1 January 2027.</div>':r.count&&!r.mustFile?`<p style="margin-top:12px">${r.res?'Your income for 2025 is €19,500 or less, so a return isn’t required on these entries.':'Nothing here is taxable in Cyprus on these entries, so a return doesn’t look necessary.'}</p>`:''}</div></div><div class="w body">
 <div class="two" style="margin-bottom:34px;align-items:start"><section class="panel"><h2 style="margin-bottom:8px">How it adds up</h2>${steps([r.wages&&['Employment',m(r.wages)],(r.turnover||r.costs)&&['Self-employed profit',m(r.profit)],r.lossUsed&&['Losses from earlier years',neg(r.lossUsed),'sub'],r.rent&&['Rent after 20% deduction and interest',m(r.rentP)],['Income for income tax',m(r.gross)],r.gifts&&['Donations',neg(r.gifts),'sub'],r.ded&&[r.insured?'Social insurance, life insurance and pension':'Social insurance and GHS paid',neg(r.ded),'sub'],['Income tax',m(r.pit)],r.sdc&&['Defence contribution',m(r.sdc)],r.ghs&&['GHS nobody has taken off yet',m(r.ghs)],r.gigTax&&['10% on gigs by a non-resident',m(r.gigTax)],r.credit&&['Relief for foreign tax',neg(r.credit)],r.held&&['Already taken off in Cyprus',neg(r.held)],[r.balance<0?'Refund due':'To pay',m(Math.abs(r.balance)),'tot']])}</section>
 <section class="panel notes"><h2>Check before you file</h2><ul>${notes([
  r.res?`Worked out as a <b>Cyprus resident</b>${r.dom?' and Cyprus-domiciled':', not domiciled, so no defence contribution'}. Change this in Setup.`:'Worked out as <b>not Cyprus resident</b>: only work done in Cyprus and Cyprus property is included. Interest and dividends are left out.',
  !r.res&&r.wages>0&&'If Cyprus tax was taken off, or the Tax Department asked you for a return, you still need to file one to settle it.',
  r.res&&Y===2025&&'The 2025 return is filed on TAXISnet, not on Tax For All.',Y===2026&&'The 2026 return is filed on Tax For All by 31 July 2027. Part numbers here are from the 2025 form.',
  r.turnover>0&&'Regular self-employed income goes on the self-employed return, T.D.1A. TaxPilot has no field numbers for it, so match the figures by name.',
  r.wear&&'Instruments and equipment are spread at 10% a year here, unlike the UK. Computers may be allowed faster.',
  r.miles&&'Cyprus has no flat mileage rate, so your mileage isn’t claimed here.',
  r.insured>0&&'Life insurance is limited to 7% of the insured sum, and pension or provident fund payments to 10% of pay. TaxPilot doesn’t check those two limits.',
  r.lossUsed&&'Losses can only be carried forward for a limited number of years. Check yours are still in time.',
  r.hasCYtrade&&'GHS (4%) and social insurance (16.6%) on Cyprus self-employment are paid quarterly to Social Insurance and aren’t in this bill.',
  r.ghs>0&&'GHS on foreign income and on full rent is included to be safe. If you are insured in the UK you may not owe it.',
  r.contrib>r.ded&&'Social insurance and similar deductions are capped at one fifth of your income.',
  r.loss&&`Self-employed loss of ${m(r.loss)} isn’t set against other income here. Ask about claiming it.`,
  r.ftc.some(x=>x.where==='UK')&&'Relief for UK tax is an estimate from your UK '+y.ukn+' figures, because the two tax years don’t line up.',
  r.gigTax&&'Gigs in Cyprus by a non-resident are taxed at 10% of the fee. The promoter normally takes this off.',
  r.skipped&&'Cyprus lessons are left out because you said you have no fixed base there.',
  r.dividends&&Y===2026&&r.dom&&r.res&&`Dividends are charged at ${p(r.dr)}. It is 5% only for dividends out of 2026 or later profits: set this in Setup.`,
  'It doesn’t cover: 2026 family, rent and loan deductions, the 50% and 20% exemptions for new residents, building allowances, crypto, or capital gains.'])}</ul></section></div>
 <div class="top"><h2>Figures to copy across</h2>${Y===2025?'<a href="https://taxisnet.mof.gov.cy">Open TAXISnet</a>':''}</div><p class="mut" style="margin:-8px 0 14px">Press a figure to copy it. Tax amounts copy with a decimal comma, as TAXISnet expects.</p>
 <div class="forms">${form('Employment','T.D.1, Part 4A1. Check each line against your employer’s T.D.63.',[['','Salary earned in Cyprus',r.wagesCY],['','Salary earned outside Cyprus',r.wagesF],['Col 8','Tax withheld in Cyprus',r.wageTax,1]],'EUR')}
 ${form('Self-employment','T.D.1A',[['','Takings',r.turnover],['','Expenses',r.costs],['','Wear and tear on equipment',r.wear],['','Taxable profit',r.profit]],'EUR')}
 ${form('Rents','T.D.1, Part 4C',[['','Rent received',r.rent],['','20% deduction',r.rent20],['','Mortgage interest',r.rentFin]],'EUR')}
 ${form('Interest','T.D.1, Part 4E',[['','Interest received',r.interest],['','Defence contribution on it',r.sdcInt,1]],'EUR')}
 ${form('Dividends','T.D.1, Part 4',[['','Dividends received',r.dividends],['','Defence contribution on them',r.sdcDiv,1]],'EUR')}
 ${form('Deductions','T.D.1, Part 5',[['','Social insurance and GHS paid',r.contrib-r.insured,1],['','Life insurance, pension and provident fund',r.insured,1],['','Donations to approved charities',r.gifts]],'EUR')}
 ${form('Foreign tax','Enter beside each foreign income',r.ftc.map(x=>['',`${x.label}, ${x.where}`,x.tax,1]),'EUR')}</div>
 <p class="mut">TaxPilot isn’t connected to the Cyprus Tax Department and doesn’t send anything. The department works out your final bill.</p></div>`}

// ---------- setup
function account(){
 if(!canSync)return'';
 if(acct.user)return`<div class="panel"><h2 style="margin-bottom:8px">Syncing is on</h2><p style="margin-bottom:12px">Signed in as <b>${esc(acct.user.email)}</b>.</p><button class="ghost" data-ac="out">Sign out</button></div>`;
 return`<div class="panel"><h2 style="margin-bottom:8px">Sync your phone and Mac</h2><p style="margin-bottom:14px;max-width:60ch">Use the same account on each device. Entries already in this browser move into it.</p><form id="acform"><label class="f"><span>Email</span><input id="acmail" type="email" autocomplete="username" autocapitalize="none"></label><label class="f"><span>Password</span><input id="acpass" type="password" autocomplete="current-password"></label><p class="err" id="acmsg" role="status"></p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="key">Sign in</button><button type="button" class="ghost" data-ac="signUp">Create account</button><button type="button" data-ac="reset">Forgot password</button></div></form></div>`}
const CHEV='<svg class="i go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const sel=(id,attr,v,opts)=>`<select id="${id}" ${attr}>${opts.map(([k,n])=>`<option value="${esc(k)}" ${String(k)===String(v??'')?'selected':''}>${esc(n)}</option>`).join('')}</select>`;
const page=(t,body,x='')=>`<div class="hero" style="padding-bottom:20px"><div class="w"><a class="back" href="#setup"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Setup</a><div class="top"><h1>${t}</h1>${x}</div></div></div><div class="w body"><div class="narrow">${body}</div></div>`;
function setup(){
 const s=set.years?.[Y]||{},y=YEARS[Y],n=k=>(set[k]||[]).length,ct=(a,w,p)=>a?`${a} ${a===1?w:p}`:'',L=[
 ['tax','Tax details','Resident in '+(s.res==='cy'?'Cyprus':'the UK')+' for '+(s.res==='cy'?y.cyn:y.ukn),'<path d="M6 2h9l4 4v16H6zM9 12h7M9 16h7M9 8h3"/>'],
 ['cats','Categories',[ct(n('cats'),'of your own','of your own'),ct(n('hide'),'hidden','hidden')].filter(Boolean).join(', ')||'Add, rename or hide',IC.sale],
 ['entry','Adding entries',set.def&&Object.values(set.def).some(Boolean)?'Your usual choices are set':'Starts with what you chose last time','<path d="M12 5v14M5 12h14"/>'],
 ['rules','Bank import rules',ct(n('rules'),'rule','rules')||'Sort payees automatically',IC.bank],
 ...(n('repeats')?[['repeat','Repeating entries',ct(n('repeats'),'entry','entries'),'<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>']]:[]),
 ['me','Your details',set.me?.name||set.me?.biz||'Shown on the accountant PDF','<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'],
 ['dates','Deadline reminders','Add tax dates to your calendar','<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'],
 ['look','Look and start page',({light:'Light',dark:'Dark'})[ui.theme]||'Matches your device','<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>'],
 ...(canSync?[['sync','Sync',acct.user?'On, '+acct.user.email:'Off','<path d="M7 18a5 5 0 0 1 0-10 6 6 0 0 1 11 2 4 4 0 0 1 0 8z"/>']]:[]),
 ['data','Your data','Backup, restore and delete','<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 2 4 3 8 3s8-1 8-3V5M4 12c0 2 4 3 8 3s8-1 8-3"/>']];
 return`<div class="hero" style="padding-bottom:20px"><div class="w"><h1>Setup</h1></div></div><div class="w body"><nav2 class="menu">${L.map(([k,t,d,i])=>`<a href="#setup-${k}"><span class="ic">${svg(i)}</span><span><b>${t}</b><small>${esc(d)}</small></span>${CHEV}</a>`).join('')}</nav2></div>`.replace(/nav2/g,'div')}
function setTax(){
 const s=set.years?.[Y]||{},y=YEARS[Y],nb=(k,t,h,u)=>`<label class="f"><span>${t}</span><input id="${k}" data-ys="${k}" inputmode="decimal" autocomplete="off" value="${s[k]||''}" placeholder="0.00">${h?`<small>${h}</small>`:''}</label>`;
 return page('Tax details',`<div class="panel"><h2 style="margin-bottom:14px">For UK ${y.ukn} and Cyprus ${y.cyn}</h2>
 <label class="f"><span>Where are you tax resident?</span>${sel('res','data-ys="res"',s.res||'uk',[['uk','UK'],['cy','Cyprus']])}<small>This changes everything else. If both countries count you as resident, the treaty decides by where you have a permanent home, then where your life is centred, then where you usually live. Pick that one.</small></label>
 <label class="ck"><input type="checkbox" id="pe" data-ys="pe" ${s.pe?'checked':''}><span>I have a fixed place to work in the other country<small class="hint">A studio or room you use regularly. Without one, your lessons there are normally taxed only where you live. Gigs are taxed where you play.</small></span></label>
 ${nb('poa','UK payments on account already made for '+y.ukn+', £')}
 <div class="g2">${nb('pension','Personal pension paid in, £','What left your bank, before the provider adds tax relief.')}${nb('gift','Gift Aid donations, £','What you gave, without the charity’s 25%.')}</div>
 ${nb('lossBf','Self-employed losses from earlier UK years, £','From box 35 of your last return.')}
 <fieldset><legend>UK student loans you are repaying</legend><div class="chips">${[['sl1','Plan 1'],['sl2','Plan 2'],['sl4','Plan 4'],['sl5','Plan 5'],['slpg','Postgraduate']].map(([k,n])=>`<label><input type="checkbox" id="${k}" data-ys="${k}" ${s[k]?'checked':''}><span>${n}</span></label>`).join('')}</div></fieldset>
 ${['sl1','sl2','sl4','sl5'].some(k=>s[k])?nb('slPaid','Student loan taken from your pay, £','On your P60.'):''}${s.slpg?nb('pgPaid','Postgraduate loan taken from your pay, £'):''}
 <details ${s.cyLoss||s.cyGift||s.cyIns?'open':''}><summary>Cyprus deductions</summary><div style="padding-top:10px">${nb('cyLoss','Self-employed losses from earlier Cyprus years, €')}${nb('cyIns','Life insurance, pension and provident fund, €')}${nb('cyGift','Donations to approved charities, €','You need the receipts.')}</div></details>
 ${Y===2026?`<label class="ck"><input type="checkbox" id="div26" data-ys="div26" ${s.div26?'checked':''}><span>My dividends came from 2026 or later profits<small class="hint">Cyprus charges 5% on these, and 17% on dividends from earlier profits.</small></span></label>`:''}
 </div><div class="panel"><h2 style="margin-bottom:14px">For every year</h2>
 <label class="ck"><input type="checkbox" id="dom" data-g="dom" ${set.dom===false?'':'checked'}><span>I am Cyprus-domiciled<small class="hint">Usually yes if your father was when you were born. It only matters in years you are Cyprus resident.</small></span></label>
 <label class="f"><span>Euros per £1 from January 2027</span><input id="fxNext" data-g="fxNext" inputmode="decimal" autocomplete="off" value="${set.fxNext||1.2003}"><small>Until December 2026 each entry uses HMRC’s official rate for its month. The Cyprus Tax Department may use slightly different rates.</small></label></div>`)}
let ct='in';
function setCats(){
 const hid=set.hide||[],L=Object.keys(CATS).filter(k=>CATS[k].t===ct&&!CATS[k].gone);
 return page('Categories',`<div class="panel"><p class="mut" style="margin-bottom:8px">Tap a name to change it. Renaming or hiding a category never changes your tax or your old entries.</p>
 ${L.map(k=>{const c=CATS[k],h=hid.includes(k);return`<div class="cat ${h?'hid':''}">${tile(k)}<input id="cn-${esc(k)}" data-cn="${esc(k)}" value="${esc(c.n)}" maxlength="40" autocomplete="off" aria-label="Name of ${esc(c.n)}"><button ${c.base?`data-cdel="${esc(k)}"`:`data-chide="${k}"`}>${c.base?'Delete':h?'Show':'Hide'}</button>${c.base?`<small>Counts as ${esc(ORIG[c.base])} on your return</small>`:c.n!==ORIG[k]?`<small>Counts as ${ORIG[k]} on your return</small>`:''}</div>`}).join('')}
 <div class="addrow"><label class="f"><span>New category</span><input id="newcat" maxlength="40" autocomplete="off" placeholder="${ct==='in'?'Workshops':'Strings'}"></label><label class="f"><span>Counts as</span>${sel('newbase','','',BASES.filter(k=>CATS[k].t===ct).map(k=>[k,ORIG[k]]))}</label><button class="key" data-cadd="1">Add</button></div><p class="err" id="cerr" role="alert"></p></div>`,
 `<div class="seg" role="group" aria-label="Show">${[['in','Income'],['out','Expenses']].map(([k,n])=>`<button data-ct="${k}" aria-pressed="${ct===k}">${n}</button>`).join('')}</div>`)}
function setEntry(){
 const d=set.def||{},L=['','Same as last time'],c=t=>[L,...shown(t,d[t]).map(k=>[k,CATS[k].n])];
 return page('Adding entries',`<div class="panel"><p class="mut" style="margin-bottom:14px">What’s already chosen when you press Add. You can still change it each time.</p>
 <label class="f"><span>Currency</span>${sel('d-cur','data-def="cur"',d.cur,[L,['GBP','£ Pounds'],['EUR','€ Euros']])}</label><label class="f"><span>Country</span>${sel('d-src','data-def="src"',d.src,[L,...Object.entries(CTRY)])}</label>
 <label class="f"><span>Income category</span>${sel('d-in','data-def="in"',d.in,c('in'))}</label><label class="f"><span>Expense category</span>${sel('d-out','data-def="out"',d.out,c('out'))}</label></div>`)}
function setRules(){
 const R=set.rules||[],nm=k=>k==='skip'?'Always leave out':CATS[k]?.n||'Category no longer exists',o=[['skip','Always leave out'],...choices('in').map(k=>[k,'Income: '+CATS[k].n]),...choices('out').map(k=>[k,'Expense: '+CATS[k].n])];
 return page('Bank import rules',`<div class="panel"><p class="mut" style="margin-bottom:8px">When you import a statement, any line containing the text is sorted for you. You still check it before it’s added. If two rules match, the higher one wins.</p>
 ${R.map(x=>`<div class="ln"><span><b>${esc(x.text)}</b><small class="mut" style="display:block">${esc(nm(x.cat))}</small></span><button class="ghost" data-rdel="${esc(x.id)}">Delete</button></div>`).join('')||'<p>No rules yet.</p>'}
 <div class="addrow"><label class="f"><span>If it contains</span><input id="rtext" maxlength="60" autocomplete="off" placeholder="TFL"></label><label class="f"><span>Then</span>${sel('rcat','','',o)}</label><button class="key" data-rnew="1">Add</button></div><p class="err" id="rerr" role="alert"></p></div>`)}
const setRepeat=()=>page('Repeating entries',`<div class="panel">${(set.repeats||[]).map(x=>`<div class="ln"><span><b>${esc(tplName(x.tpl))}</b><small class="mut" style="display:block">${EVERY[x.every]}, next ${day(x.next)}</small></span><button class="ghost" data-rstop="${esc(x.id)}">Stop</button></div>`).join('')||'<p>Nothing repeats. Choose “Repeats” when you add an entry.</p>'}</div>`);
const setMe=()=>page('Your details',`<div class="panel"><p class="mut" style="margin-bottom:14px">Shown at the top of the accountant PDF. Leave any of them blank.</p>${[['name','Full name','','name'],['biz','Business or stage name','','organization'],['utr','UK tax reference (UTR)','10 digits, on letters from HMRC.','off'],['tic','Cyprus tax number (TIC)','','off']].map(([k,t,h,a])=>`<label class="f"><span>${t}</span><input id="me-${k}" data-me="${k}" maxlength="80" autocomplete="${a}" value="${esc(set.me?.[k])}">${h?`<small>${h}</small>`:''}</label>`).join('')}</div>`);
const LEAD={30:'A month before',14:'2 weeks before',7:'A week before',1:'The day before'};
function deadlines(){const a=[];for(const[k,y]of Object.entries(YEARS)){a.push(['UK',y.ukDue,`UK tax return ${y.ukn}: file online and pay`,'uk-'+k],['UK',(+k+2)+'-07-31',`UK second payment on account ${+k+1}/${String(+k+2).slice(2)}, if you have one`,'poa-'+k],['CY',y.cyDue,`Cyprus tax return ${y.cyn}: file and pay`,'cy-'+k])}return a.filter(x=>x[1]>=today()).sort((x,y)=>x[1].localeCompare(y[1]))}
function setDates(){
 const w=ui.cal||{UK:1,CY:1,lead:[14,1]},L=deadlines().filter(x=>w[x[0]]);
 return page('Deadline reminders',`<div class="panel"><fieldset><legend>Which returns</legend><div class="chips">${['UK','CY'].map(k=>`<label><input type="checkbox" id="cal-${k}" data-cal="${k}" ${w[k]?'checked':''}><span>${FLAG[k]}${CTRY[k]}</span></label>`).join('')}</div></fieldset>
 <fieldset><legend>Remind me at 9am</legend><div class="chips">${Object.entries(LEAD).reverse().map(([k,n])=>`<label><input type="checkbox" id="lead-${k}" data-lead="${k}" ${w.lead.includes(+k)?'checked':''}><span>${n}</span></label>`).join('')}</div></fieldset>
 ${L.map(x=>`<div class="ln"><span>${FLAG[x[0]]} &nbsp;${x[2]}</span><b>${long(x[1])}</b></div>`).join('')||'<p class="mut">No dates chosen.</p>'}
 ${dl?`<div class="btns" style="margin-top:16px"><button class="key" data-ics="1" ${L.length&&w.lead.length?'':'disabled'}>Get calendar file</button></div><p class="mut" style="margin-top:12px">Open the file on your phone or Mac and choose Add. The dates don’t update by themselves, and Cyprus sometimes moves its deadline, so check nearer the time.</p>`:''}</div>`)}
function ics(){
 const w=ui.cal||{UK:1,CY:1,lead:[14,1]},x=t=>t.replace(/[\\;,]/g,'\\$&'),st=new Date().toISOString().replace(/[-:]|\.\d+/g,''),d8=s=>s.replace(/-/g,''),nx=s=>{const d=dt(s);d.setDate(d.getDate()+1);return d8(iso(d))};
 const f=l=>{const o=[];while(new TextEncoder().encode(l).length>73){let n=60;o.push(l.slice(0,n));l=' '+l.slice(n)}return[...o,l].join('\r\n')};
 return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TaxPilot//EN','CALSCALE:GREGORIAN',...deadlines().filter(q=>w[q[0]]).flatMap(q=>['BEGIN:VEVENT','UID:'+q[3]+'@taxpilot','DTSTAMP:'+st,'DTSTART;VALUE=DATE:'+d8(q[1]),'DTEND;VALUE=DATE:'+nx(q[1]),'SUMMARY:'+x(q[2]),'TRANSP:TRANSPARENT',...w.lead.flatMap(n=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+x(q[2]),`TRIGGER:-P${n>1?n-1+'D':''}T15H`,'END:VALARM']),'END:VEVENT']),'END:VCALENDAR',''].map(f).join('\r\n')}
const setLook=()=>page('Look and start page',`<div class="panel"><label class="f"><span>Light or dark</span>${sel('u-theme','data-ui="theme"',ui.theme,[['','Match my device'],['light','Light'],['dark','Dark']])}</label>
 <label class="f"><span>Open on</span>${sel('u-start','data-ui="start"',ui.start,[['','Home'],['entries','Entries'],['uk','UK return'],['cyprus','Cyprus return'],['reports','Reports']])}</label>
 <label class="f"><span>Tax year when it opens</span>${sel('u-startY','data-ui="startY"',ui.startY,[['','The one I used last'],['now','The year we’re in now'],...Object.entries(YEARS).map(([k,y])=>[k,y.ukn])])}</label><p class="mut">These apply to this device only.</p></div>`);
const setSync=()=>page('Sync',account()||'<div class="panel"><p>Syncing isn’t available here.</p></div>');
// ---------- backup, restore, delete
let restore=null,sure=false;
function setData(){
 const n=tx.size,rc=raw().filter(e=>e.rc).length,E=(a,w)=>`${a} ${a===1?w[0]:w[1]}`,en=['entry','entries'],ph=['receipt','receipts'];
 return page('Your data',`<div class="panel"><h2 style="margin-bottom:8px">Where it’s kept</h2><p>${mode==='db'&&!inClaude?'Entries are saved to your TaxPilot account and match on every device where you sign in. Changes made without a connection are sent when you’re back online.':mode==='db'?'Entries are saved to your Claude account and only you can see them on this page. Anyone else who opens TaxPilot starts with their own empty books.':inClaude?'Entries are kept in this browser only. Open TaxPilot signed in to Claude to save them properly.':'Entries are saved in this browser, on this device only. Clearing your browser’s data deletes them, so save a backup now and then.'}</p></div>
 ${dl?`<div class="panel"><h2 style="margin-bottom:8px">Back up</h2><p style="margin-bottom:14px">One file with ${E(n,en)}, ${E(rc,ph)} and your settings. It isn’t locked with a password, so keep it somewhere private.</p><button class="key" data-bk="1" ${n||Object.keys(set).length?'':'disabled'}>Save backup</button></div>`:''}
 <div class="panel"><h2 style="margin-bottom:8px">Restore</h2>${restore?.ok?`<p style="margin-bottom:14px">This backup from <b>${long(restore.date)}</b> has ${E(restore.tx.length,en)} and ${E(Object.keys(restore.rc).length,ph)}. You have ${E(n,en)} here now.</p><div class="btns"><button class="key" data-rs="add">Add what’s missing</button>${n?'<button class="ghost" data-rs="swap">Replace everything</button>':''}<button data-rs="x">Cancel</button></div><p class="mut" style="margin-top:12px">“Add what’s missing” keeps what you have and adds the rest.${n?' “Replace everything” deletes what’s here first.':''}</p>`:`<p style="margin-bottom:14px">Load a backup you saved here, or from another device.</p><label class="btn ghost">Choose backup file<input type="file" id="bkfile" accept=".json,application/json"></label>${restore?.err?`<p class="err" style="margin-top:10px">${restore.err}</p>`:''}`}<p class="mut" id="rsmsg" role="status"></p></div>
 <div class="panel"><h2 style="margin-bottom:8px">Delete everything</h2>${sure?`<p style="margin-bottom:14px"><b>Delete ${E(n,en)}, ${E(rc,ph)} and all settings?</b> This can’t be undone.${mode==='db'&&!inClaude?' They go from every device you sync. Your sign-in stays.':''}</p><div class="btns"><button class="danger" data-wipe="go">Yes, delete everything</button><button class="ghost" data-wipe="x">Keep my data</button></div>`:'<p style="margin-bottom:14px">Removes every entry, receipt and setting. Save a backup first if you might want them again.</p><button class="ghost" data-wipe="ask">Delete all my data</button>'}</div>`)}
async function backup(b){const o=b.textContent;b.disabled=true;b.textContent='Preparing…';let miss=0;try{const rc={};for(const e of raw())if(e.rc){const x=await RC.get(e.rc).catch(()=>0);x?rc[e.rc]=x:miss++}await dl.save({filename:'TaxPilot backup '+today()+'.json',data:new Blob([JSON.stringify({app:'TaxPilot',v:1,date:today(),tx:raw(),set,rc})],{type:'application/json'})});if(miss)toast(`Saved, but ${miss} ${miss===1?'receipt':'receipts'} couldn’t be read.`)}catch(e){if(e?.code!=='declined')toast('The backup wasn’t saved. Try again.')}if(b.isConnected){b.disabled=false;b.textContent=o}}
// only fields TaxPilot knows are taken from the file, each checked for type
const ID=/^[\w-]{1,80}$/;
function cleanEntry(e){
 if(!e||!ID.test(e.id)||!/^\d{4}-\d\d-\d\d$/.test(e.date)||!(e.amount>=0)||!isFinite(e.amount)||!(ORIG[e.cat]||(ID.test(e.cat)&&BASES.includes(e.base)))||!['GBP','EUR'].includes(e.cur)||!CTRY[e.src])return null;
 const t=CATS[ORIG[e.cat]?e.cat:e.base].t,o={id:e.id,type:t,cat:e.cat,amount:+e.amount,cur:e.cur,date:e.date,src:e.src,desc:String(e.desc??'').slice(0,80),made:+e.made||Date.now()};
 if(!ORIG[e.cat])o.base=e.base;for(const k of['tax','si','share','miles'])if(typeof e[k]==='number'&&e[k]>=0)o[k]=e[k];if(e.veh==='car'||e.veh==='moto')o.veh=e.veh;for(const k of['rc','imp'])if(ID.test(e[k]||''))o[k]=e[k];return o}
function cleanSet(x){
 const o={},S=(v,n=80)=>String(v??'').slice(0,n),arr=v=>Array.isArray(v)?v:[];if(!x||typeof x!=='object')return o;
 if(x.dom===false)o.dom=false;if(x.fxNext>.5&&x.fxNext<3)o.fxNext=+x.fxNext;
 for(const y in YEARS)if(x.years?.[y]){const q={};for(const[k,v]of Object.entries(x.years[y]))if(/^\w{1,12}$/.test(k)&&(typeof v==='number'||typeof v==='boolean'||v==='uk'||v==='cy'))q[k]=v;(o.years||={})[y]=q}
 o.cats=arr(x.cats).filter(c=>ID.test(c?.id)&&!ORIG[c.id]&&BASES.includes(c.base)).map(c=>({id:c.id,n:S(c.n,40),base:c.base}));const known=k=>ORIG[k]||o.cats.some(c=>c.id===k);
 o.hide=arr(x.hide).filter(k=>ORIG[k]);o.names={};for(const k of BUILT)if(x.names?.[k])o.names[k]=S(x.names[k],40);
 o.rules=arr(x.rules).filter(q=>ID.test(q?.id)&&q.text&&(q.cat==='skip'||known(q.cat))).map(q=>({id:q.id,text:S(q.text,60),cat:q.cat}));
 o.def={};for(const[k,ok]of[['cur',v=>['GBP','EUR'].includes(v)],['src',v=>CTRY[v]],['in',known],['out',known]])if(x.def?.[k]&&ok(x.def[k]))o.def[k]=x.def[k];
 o.me={};for(const k of['name','biz','utr','tic'])if(x.me?.[k])o.me[k]=S(x.me[k]);
 o.repeats=arr(x.repeats).map(q=>{const t=cleanEntry({...q?.tpl,id:'x',date:'2025-01-01'});if(!t||!ID.test(q.id)||!EVERY[q.every]||!/^\d{4}-\d\d-\d\d$/.test(q.next)||!(q.day>=1&&q.day<=31))return 0;const{id,date,made,rc,imp,...tpl}=t;return{id:q.id,tpl,every:q.every,day:+q.day,next:q.next}}).filter(Boolean);
 for(const k in o)if(Array.isArray(o[k])?!o[k].length:o[k]&&typeof o[k]==='object'&&!Object.keys(o[k]).length)delete o[k];return o}
async function readBackup(f){try{const x=JSON.parse(await f.text());if(x.app!=='TaxPilot'||!Array.isArray(x.tx))throw 0;const t=x.tx.map(cleanEntry),rc={};for(const[k,v]of Object.entries(x.rc||{}))if(ID.test(k)&&/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v)&&v.length<245000)rc[k]=v;restore={ok:1,tx:t.filter(Boolean),bad:t.filter(e=>!e).length,set:cleanSet(x.set),rc,date:/^\d{4}-\d\d-\d\d$/.test(x.date)?x.date:today()}}catch{restore={err:'That isn’t a TaxPilot backup file.'}}render()}
async function wipe(){
 const ids=[...tx.keys()];let rc=raw().map(e=>e.rc).filter(Boolean);if(P)try{rc=[...new Set([...rc,...(await P.rc.get()).docs.map(d=>d.id)])]}catch{}
 tx.clear();set={};stash();if(!P){await idb('readwrite',s=>s.clear()).catch(()=>{});return true}
 const q=[...ids.map(i=>()=>queue(i,()=>retry(()=>col.doc(i).delete()))),...rc.map(i=>()=>retry(()=>P.rc.doc(i).delete())),()=>queue('set',()=>retry(()=>setDoc.delete()))],w=async()=>{for(let f;(f=q.shift());)await f()};
 try{await Promise.all([w(),w(),w(),w()]);return true}catch(e){bad(e);return false}}
async function runRestore(how){
 const R=restore;$('rsmsg').textContent='Restoring…';for(const b of document.querySelectorAll('[data-rs]'))b.disabled=true;
 if(how==='swap'&&!await wipe())return render();
 const add=R.tx.filter(e=>!tx.has(e.id)),u=k=>{const a=set[k]||[],b=(R.set[k]||[]).filter(x=>!a.some(y=>(y.id||y)===(x.id||x)));return a.length||b.length?{[k]:[...a,...b]}:{}};
 set={...R.set,...set,years:{...R.set.years,...set.years},names:{...R.set.names,...set.names},def:{...R.set.def,...set.def},me:{...R.set.me,...set.me},...u('cats'),...u('rules'),...u('repeats'),...u('hide')};
 let fail=0;for(const e of add)if(e.rc){if(R.rc[e.rc])await RC.put(e.rc,R.rc[e.rc]).catch(()=>{fail++;delete e.rc});else delete e.rc}
 restore=null;saveSet();await putMany(add);render();toast(`Restored ${add.length} ${add.length===1?'entry':'entries'}.${fail?` ${fail} receipts couldn’t be saved.`:''}${R.bad?` ${R.bad} damaged lines were left out.`:''}`)}

// ---------- bank import
const choices=(t,keep)=>shown(t,keep).filter(k=>k!=='wage'&&k!=='miles');
// your own rules come first, then what you chose for that payee before
const rule=(desc,t)=>{const d=Bank.norm(desc),x=(set.rules||[]).find(x=>d.includes(Bank.norm(x.text))&&(x.cat==='skip'||CATS[x.cat]?.t===t));return x?.cat};
async function loadBank(file){
 const f=Bank.read(Bank.decode(await file.arrayBuffer()));
 if(/\.(xlsx?|pdf|numbers)$/i.test(file.name)||!f.rows.length||f.rows.length<1||f.cols.length<2){imp={err:'TaxPilot can’t read that file. In your online banking, choose CSV as the download format.'};return render(true)}
 imp={name:file.name,f,map:f.map,src:usualSrc(),cur:f.cur||usualCur(),pick:{},off:{}};sortBank();render(true)}
function sortBank(){
 const g=Bank.lines(imp.f,imp.map),seen={},hist={};raw().forEach(e=>{const k=[e.date,e.type,e.amount.toFixed(2),e.cur].join();seen[k]=(seen[k]||0)+1});
 raw().sort((a,b)=>(a.made||0)-(b.made||0)).forEach(e=>{if(e.desc&&e.cat!=='wage'&&e.cat!=='miles')hist[e.type+Bank.key(e.desc)]=e.cat});
 const by={};g.lines.forEach((l,i)=>{l.i=i;l.cur??=imp.cur;const k=[l.date,l.type,l.amount.toFixed(2),l.cur].join();if(seen[k]>0){seen[k]--;l.dup=true}const b=l.type+Bank.key(l.desc);(by[b]||=[]).push(l)});
 imp.lines=g.lines;imp.skipped=g.skipped;imp.groups=Object.entries(by).map(([k,a])=>({k,a,type:a[0].type,name:a[0].desc||'No description',sum:a.reduce((t,l)=>t+l.amount,0),rule:rule(a[0].desc,a[0].type),hint:[Bank.hint(a[0].desc,a[0].type)].find(h=>h&&choices(a[0].type).includes(h))})).sort((a,b)=>b.sum-a.sum);
 imp.off=Object.fromEntries(g.lines.filter(l=>l.dup).map(l=>[l.i,1]));imp.pick={};imp.groups.forEach(q=>{const c=q.rule||hist[q.k];if(c&&c!=='skip'&&CATS[c]&&q.a.some(l=>!l.dup))imp.pick[q.k]=c})}
const chosen=()=>imp.groups.flatMap(q=>imp.pick[q.k]?q.a.filter(l=>!imp.off[l.i]).map(l=>[l,imp.pick[q.k]]):[]);
const footText=()=>{const n=chosen().length;return n?`${n} of ${imp.lines.length} lines chosen`:'Choose a category for each line you want'};
function importv(){
 const head=(t,x='')=>`<div class="hero"><div class="w"><div class="top"><h1>${t}</h1>${x}</div></div></div>`;
 if(!imp||imp.err)return head('Import from your bank')+`<div class="w body"><div class="panel" style="max-width:640px"><p style="margin-bottom:14px">In your online banking, download a statement as a <b>CSV</b> file, then choose it here. You pick which lines to add, so personal spending stays out.</p>${imp?.err?`<p class="err" style="margin-bottom:10px">${esc(imp.err)}</p>`:''}<label class="btn key">Choose CSV file<input type="file" id="bankfile" accept=".csv,.txt,text/csv,text/plain"></label><p class="mut" style="margin-top:14px">The file is read on your device and isn’t uploaded.</p></div></div>`;
 const f=imp.f,opt=(v,c,n)=>`<option value="${v}" ${v===c?'selected':''}>${n}</option>`,col=(k,n)=>`<label class="f"><span>${n}</span><select id="m-${k}" data-map="${k}">${opt(-1,imp.map[k],'None')}${f.cols.map((c,i)=>opt(i,imp.map[k],esc(c||'Column '+(i+1)))).join('')}</select></label>`;
 const L=imp.lines,ds=L.map(l=>l.date).sort(),dup=L.filter(l=>l.dup).length;
 return head('Check your statement','<button class="ghost" data-im="x">Cancel</button>')+`<div class="w body">${L.length?`<p style="margin-bottom:14px"><b>${L.length} lines</b>, ${long(ds[0])} to ${long(ds.at(-1))}.${dup?` ${dup} ${dup===1?'is':'are'} already in TaxPilot and left out.`:''}${imp.skipped?` ${imp.skipped} without a usable date or amount ${imp.skipped===1?'was':'were'} skipped.`:''}</p>`:'<p class="err" style="margin-bottom:14px">No lines could be read. Check the columns below.</p>'}
 <details ${L.length?'':'open'}><summary>Change the columns</summary><div class="g2" style="padding-top:8px">${col('date','Date')}${col('desc','Description')}${col('amount','Amount')}${col('debit','Money out')}${col('credit','Money in')}</div><label class="ck"><input type="checkbox" id="m-flip" data-map="flip" ${imp.map.flip?'checked':''}><span>Spending shows as a plus<small class="hint">Some credit cards do this.</small></span></label></details>
 <div class="g2" style="margin-top:10px"><fieldset><legend>Account currency</legend><div class="chips">${[['GBP','£'],['EUR','€']].map(([v,n])=>`<label><input type="radio" name="icur" id="ic-${v}" data-iset="cur" value="${v}" ${imp.cur===v?'checked':''}><span>${n}</span></label>`).join('')}</div></fieldset><fieldset><legend>Which country’s work</legend><div class="chips">${['UK','CY'].map(v=>`<label><input type="radio" name="isrc" id="is-${v}" data-iset="src" value="${v}" ${imp.src===v?'checked':''}><span>${FLAG[v]}${CTRY[v]}</span></label>`).join('')}</div></fieldset></div>
 <p class="mut">Salary isn’t in the list: your bank shows take-home pay, but your return needs the pay before tax. Add that from your payslip.</p>
 <div id="groups">${imp.groups.map((q,n)=>{const p=imp.pick[q.k],c=q.a[0].cur;return`<div class="grp ${p?'on':''} ${q.type==='out'?'o':''}" data-g="${n}"><div class="g"><div><b>${esc(q.name)}</b><small>${q.type==='in'?'+':'−'}${money(q.sum,c,2)}${q.a.length>1?`, ${q.a.length} lines`:', '+day(q.a[0].date)}${q.a.every(l=>l.dup)?', already added':q.rule?', your rule':''}</small>${q.hint&&!p&&!q.rule?`<button class="use" data-hint="${n}">${esc(CATS[q.hint].n)}?</button>`:''}</div><select id="g-${n}" data-pick="${n}" aria-label="Category for ${esc(q.name)}">${opt('',p||'','Leave out')}${choices(q.type,p).map(k=>opt(k,p,esc(CATS[k].n))).join('')}</select></div>${q.a.length>1||q.a[0].dup?`<details><summary>See each line</summary>${q.a.map(l=>`<label class="ln ${l.dup?'dup':''}"><input type="checkbox" id="l-${l.i}" data-line="${l.i}" ${imp.off[l.i]?'':'checked'}><span>${day(l.date)}, ${esc(l.desc)}${l.dup?' (already added)':''}</span>${money(l.amount,l.cur,2)}</label>`).join('')}</details>`:''}</div>`}).join('')}</div>
 <div class="foot"><span id="ftxt">${footText()}</span><button class="key" data-im="go">Add</button></div></div>`}
async function runImport(){
 const a=chosen();if(!a.length)return toast('Choose a category for at least one line.');const id=crypto.randomUUID(),now=Date.now();
 const es=a.map(([l,cat],n)=>{const e={id:crypto.randomUUID(),type:l.type,cat,amount:l.amount,cur:l.cur,date:l.date,src:CATS[cat].k==='si'?'CY':imp.src,desc:l.desc,made:now+n,imp:id};if(CATS[cat].base)e.base=CATS[cat].base;if(CATS[cat].k==='exp')e.share=100;return e});
 imp=null;location.hash='entries';toast(`Added ${es.length} ${es.length===1?'entry':'entries'}.`,'Undo',()=>es.forEach(e=>del(e.id)));await putMany(es)}

// ---------- reports
const back=d=>{const x=(+d.slice(0,4)-1)+d.slice(4);return x.slice(5)==='02-29'?x.slice(0,5)+'02-28':x};
function figures(){
 const c=calc(),cy=c.s.res==='cy',cur=cy?'EUR':'GBP',w=cy?YEARS[Y].cy:YEARS[Y].uk,now=today(),live=now>=w[0]&&now<w[1],end=live?now:w[1],pw=[back(w[0]),back(end)];
 const v=e=>toCur(e.amount,e.cur,cur,e.date,c.s)*(e.type==='out'?(e.share??100)/100:1),A=list().filter(e=>e.cat!=='si'),T=Tax.within(A,w),O=Tax.within(A,pw),sum=(L,t)=>L.filter(e=>e.type===t).reduce((x,e)=>x+v(e),0);
 const group=(t,key)=>{const m={};for(const[L,i]of[[T,0],[O,1]])L.filter(e=>e.type===t).forEach(e=>{const k=key(e);(m[k]||=[0,0,0])[i]+=v(e);if(!i)m[k][2]++});return Object.entries(m).map(([k,a])=>({k,now:a[0],was:a[1],n:a[2]})).filter(x=>x.now>0||x.was>0).sort((a,b)=>b.now-a.now||b.was-a.was)};
 const tax=cy?c.cy.liability:c.uk.liability+c.uk.slAll+c.uk.pgAll;
 return{c,cy,cur,w,pw,live,T,O,v,group,in:sum(T,'in'),out:sum(T,'out'),pin:sum(O,'in'),pout:sum(O,'out'),tax,name:cy?'Cyprus '+YEARS[Y].cyn:'UK '+YEARS[Y].ukn}}
const who=e=>e.desc||CATS[e.cat].n;
const delta=(a,b,cur)=>b<1?'':a<1||a>b*3?'was '+money(b,cur,0):Math.abs(a-b)<b*.005?'same as last year':`${a>b?'up':'down'} ${Math.round(Math.abs(a-b)/b*100)}%`;
function bars2(L,t,cur){const mx=Math.max(1,...L.map(x=>Math.max(x.now,x.was)));return L.map(x=>`<div class="hb"><div><b>${esc(x.k)}</b><span>${money(x.now,cur,0)} <small>${delta(x.now,x.was,cur)}</small></span></div><div class="t"><i style="width:${x.now/mx*100}%"></i></div></div>`).join('')}
function reports(){
 const r=figures(),t=rep.t,m=n=>money(n,r.cur,0),cats=r.group(t,e=>CATS[e.cat].n),cl=r.group(t,who),left=r.in-r.out,pl=r.pin-r.pout;
 const ms=[];for(let i=0,d=dt(r.w[0].slice(0,7)+'-01');i<12;i++,d.setMonth(d.getMonth()+1)){const k=iso(d).slice(0,7),pk=back(k+'-01').slice(0,7),last=i===11&&!r.cy,f=(L,q,y2)=>L.filter(e=>e.type===t&&(e.date.slice(0,7)===q||(last&&e.date.slice(0,7)===y2))).reduce((x,e)=>x+r.v(e),0);ms.push([d.toLocaleDateString('en-GB',{month:'narrow'}),f(r.O,pk,r.pw[1].slice(0,7)),f(r.T,k,r.w[1].slice(0,7)),d.toLocaleDateString('en-GB',{month:'long'})])}
 const mx=Math.max(1,...ms.flatMap(x=>[x[1],x[2]]));
 return`<div class="hero"><div class="w"><div class="top"><h1>Reports</h1><div class="seg" id="rt" role="group" aria-label="Show">${[['in','Income'],['out','Expenses']].map(([k,n])=>`<button data-rt="${k}" aria-pressed="${t===k}">${n}</button>`).join('')}</div></div><p class="mut" style="color:var(--ink)">${r.cy?FLAG.CY:FLAG.UK} &nbsp;${r.name}${r.O.length?r.live?', compared with the same point last year':', compared with the year before':''}</p></div></div><div class="w body">
 <div class="stat"><div><span>Money in</span><b>${m(r.in)}</b><small>${delta(r.in,r.pin,r.cur)}</small></div><div><span>Money out</span><b>${m(r.out)}</b><small>${delta(r.out,r.pout,r.cur)}</small></div><div><span>Left over</span><b>${m(left)}</b><small>${pl>0?delta(left,pl,r.cur):''}</small></div><div><span>Tax for the year</span><b>${m(r.tax)}</b><small>${left>0&&r.tax>0?Math.round(r.tax/left*1000)/10+'% of what’s left over':''}</small></div></div>
 ${r.T.length||r.O.length?`<div class="two ${t==='out'?'out':''}" style="margin-bottom:34px"><section><h2 style="margin-bottom:6px">By category</h2>${bars2(cats,t,r.cur)||'<p class="mut">Nothing yet.</p>'}</section><section class="vs ${t==='out'?'out':''}"><h2>Month by month</h2><div class="bars" role="img" aria-label="${t==='in'?'Income':'Expenses'} each month, this year and last">${ms.map(x=>`<div title="${x[3]}: ${m(x[2])}, last year ${m(x[1])}"><i style="height:${x[1]/mx*100}%"></i><i style="height:${x[2]/mx*100}%"></i></div>`).join('')}</div><div class="mon">${ms.map(x=>`<span>${x[0]}</span>`).join('')}</div><div class="keyl"><span><i></i>Last year</span><span><i></i>This year</span></div></section></div>
 <section style="margin-bottom:34px" class="${t==='out'?'out':''}"><h2 style="margin-bottom:6px">${t==='in'?'By client or employer':'By supplier'}</h2>${bars2(cl.slice(0,rep.all?999:8),t,r.cur)||'<p class="mut">Nothing yet.</p>'}${cl.length>8&&!rep.all?`<button class="ghost" data-rall2="1" style="margin-top:8px">Show all ${cl.length}</button>`:''}</section>`:'<p class="empty mut" style="margin-bottom:20px">No entries in this year yet.</p>'}
 ${dl?`<section class="panel"><h2 style="margin-bottom:8px">Report for your accountant</h2><p style="margin-bottom:14px;max-width:62ch">A PDF of the year: both returns, the figures for each box, totals by category and client, and every entry.</p><button class="key" data-pdf="1" ${r.T.length?'':'disabled'}>Save PDF</button></section>`:''}</div>`}
async function pdf(btn){
 const old=btn.textContent;btn.textContent='Preparing…';btn.disabled=true;
 try{const r=figures(),y=YEARS[Y],b=[],m=n=>money(n,r.cur,2),tbl=(h,t,key)=>{const L=r.group(t,key).filter(x=>x.now>0);if(L.length)b.push({h2:h},{head:['Name','Entries','Total'],rows:[...L.map(x=>[x.k,String(x.n),m(x.now)]),['Total',String(L.reduce((a,x)=>a+x.n,0)),m(L.reduce((a,x)=>a+x.now,0))]],strong:[L.length],right:[1,2],w:{1:22,2:36}})};
  const me=set.me||{},who2=[['Name',me.name],['Business name',me.biz],['UK tax reference (UTR)',me.utr],['Cyprus tax number (TIC)',me.tic]].filter(x=>x[1]);if(who2.length)b.push({rows:who2});
  b.push({rows:[['Money in',m(r.in)],['Money out',m(r.out)],['Left over',m(r.in-r.out)],['UK '+y.ukn+(r.c.uk.balance<0?' refund':' tax to pay'),money(Math.abs(r.c.uk.balance),'GBP',2)],['Cyprus '+y.cyn+(r.c.cy.balance<0?' refund':' tax to pay'),money(Math.abs(r.c.cy.balance),'EUR',2)]],strong:[2]});
  for(const[n,f,q]of[['UK tax return '+y.ukn,ukv,r.c.uk],['Cyprus tax return '+y.cyn,cyv,r.c.cy]])if(q.count){b.push({h1:n});cap=[];try{f();const i=cap.findIndex(x=>x.h2==='Assumptions and things to check'),nt=cap.splice(i,2);b.push({h2:'How it adds up'},...cap,...nt)}finally{cap=null}}
  b.push({h1:'Totals, '+r.name});tbl('Income by category','in',e=>CATS[e.cat].n);tbl('Income by client or employer','in',who);tbl('Expenses by category','out',e=>CATS[e.cat].n);
  const lo=r.w[0]<y.cy[0]?r.w[0]:y.cy[0],L=list().filter(e=>e.date>=(y.cy[0]<y.uk[0]?y.cy[0]:y.uk[0])&&e.date<=(y.uk[1]>y.cy[1]?y.uk[1]:y.cy[1])).sort((a,b)=>a.date.localeCompare(b.date));
  b.push({h1:'Every entry'},{h2:'All entries in either tax year',note:'The UK and Cyprus tax years overlap, so this list covers '+long(y.cy[0])+' to '+long(y.uk[1])+'. Expenses show the full amount paid, before any private share.'},{small:1,head:['Date','What','Category','Country','Tax taken','Amount'],right:[4,5],w:{0:22,3:22,4:24,5:28},rows:L.map(e=>[dt(e.date).toLocaleDateString('en-GB'),who(e)+(e.share<100?` (${e.share}% business)`:'')+(e.cat==='miles'?` (${e.miles} miles)`:'')+(e.rc?' [receipt kept]':''),CATS[e.cat].n,CTRY[e.src],e.tax?money(e.tax,e.cur,2):'',(e.type==='out'?'−':'')+money(e.amount,e.cur,2)])});
  const blob=await Report.build({title:'Tax year summary',sub:'UK '+y.ukn+' and Cyprus '+y.cyn+'. Prepared with TaxPilot on '+long(today())+'. These are estimates from the entries listed, not a filed return.',blocks:b});
  await dl.save({filename:'TaxPilot '+y.ukn.replace('/','-')+'.pdf',data:blob})}catch(e){if(e?.code!=='declined')toast('The report couldn’t be made. Check your connection and try again.')}
 if(btn.isConnected){btn.textContent=old;btn.disabled=false}}

// ---------- plumbing
const V={home,entries,uk:ukv,cyprus:cyv,setup,reports,import:importv,'setup-tax':setTax,'setup-cats':setCats,'setup-entry':setEntry,'setup-rules':setRules,'setup-repeat':setRepeat,'setup-me':setMe,'setup-dates':setDates,'setup-look':setLook,'setup-sync':setSync,'setup-data':setData},inSetup=()=>view.startsWith('setup');
function render(top){
 if(!ready())return;applyCats();const keep=inSetup()&&document.activeElement?.id;
 if(view==='entries'&&!top&&$('list')){$('list').innerHTML=rows();if($('csv'))$('csv').hidden=!(dl&&tx.size)}else app.innerHTML=V[view]();
 if(keep&&$(keep)&&app.contains($(keep)))$(keep).focus({preventScroll:true});
 for(const b of $('yr').children)b.setAttribute('aria-pressed',+b.dataset.y===Y);
 for(const a of document.querySelectorAll('nav a,#gear')){const h=a.hash.slice(1);h===view||(h==='setup'&&inSetup())||(a.id==='navret'&&view==='cyprus')||(h==='entries'&&view==='import')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')}
 if(top)scrollTo(0,0)}
const route=()=>{const h=location.hash.slice(1);view=V[h]?h:V[ui.start]?ui.start:'home';restore=null;sure=false;render(true)};
addEventListener('hashchange',route);
$('yr').onclick=e=>{const b=e.target.closest('[data-y]');if(b){Y=+b.dataset.y;ui.y=Y;ls.set('tp-ui',ui);render(true)}};
$('plus').onclick=()=>open(ui.last||'in');
app.addEventListener('click',async e=>{
 const t=e.target.closest('button');if(!t)return;const d=t.dataset;
 if(d.rall||d.radd||d.rskip){const q=dueNow(),pick=d.rall?q:q.filter(z=>z.x.id===(d.radd||d.rskip)),es=d.rskip?[]:pick.flatMap(({x,d:ds})=>(d.rall?ds:ds.slice(0,1)).map(z=>fromRule(x,z)));pick.forEach(({x,d:ds})=>move(x.id,d.rall?ds.length:1));saveSet();if(es.length){putMany(es);toast(es.length===1?'Added.':`Added ${es.length} entries.`)}return}
 if(d.rstop){const o=set.repeats;set={...set,repeats:o.filter(x=>x.id!==d.rstop)};saveSet();toast('It won’t repeat any more.','Undo',()=>{set={...set,repeats:o};saveSet()});return}
 if(d.ct){ct=d.ct;return render()}
 if(d.chide){const h=set.hide||[],on=h.includes(d.chide);if(!on&&shown(ct).length<2)return toast('Keep at least one category showing.');set={...set,hide:on?h.filter(k=>k!==d.chide):[...h,d.chide]};return saveSet()}
 if(d.cdel){const o=set;set={...set,cats:set.cats.filter(c=>c.id!==d.cdel),rules:(set.rules||[]).filter(x=>x.cat!==d.cdel)};saveSet();const n=raw().filter(e=>e.cat===d.cdel).length;return toast(n?`Deleted. ${n} ${n===1?'entry':'entries'} now ${n===1?'shows':'show'} as ${ORIG[CATS[d.cdel]?.base]||'the built-in category'}.`:'Deleted.','Undo',()=>{set=o;saveSet()})}
 if(d.cadd){const n=$('newcat').value.trim();if(!n){$('cerr').textContent='Give it a name.';return $('newcat').focus()}if(Object.values(CATS).some(c=>c.t===ct&&!c.gone&&c.n.toLowerCase()===n.toLowerCase())){$('cerr').textContent='You already have a category with that name.';return}set={...set,cats:[...(set.cats||[]),{id:'u-'+crypto.randomUUID(),n,base:$('newbase').value}]};saveSet();return toast(n+' added.')}
 if(d.rnew){const x=$('rtext').value.trim();if(Bank.norm(x).length<2){$('rerr').textContent='Type at least 2 letters from the bank line.';return $('rtext').focus()}set={...set,rules:[...(set.rules||[]),{id:crypto.randomUUID(),text:x,cat:$('rcat').value}]};saveSet();return toast('Rule added.')}
 if(d.rdel){const o=set;set={...set,rules:set.rules.filter(x=>x.id!==d.rdel)};saveSet();return toast('Rule deleted.','Undo',()=>{set=o;saveSet()})}
 if(d.ics){try{await dl.save({filename:'Tax deadlines.ics',data:new Blob([ics()],{type:'text/calendar;charset=utf-8'})})}catch(e){if(e?.code!=='declined')toast('The calendar file wasn’t saved. Try again.')}return}
 if(d.bk)return backup(t);if(d.rs==='x'){restore=null;return render()}if(d.rs)return runRestore(d.rs);
 if(d.wipe==='go'){t.disabled=true;t.textContent='Deleting…';const ok=await wipe();sure=false;render();if(ok)toast('Everything has been deleted.');return}if(d.wipe){sure=d.wipe==='ask';return render()}
 if(d.im==='x'){imp=null;location.hash='entries';return}if(d.im==='go')return runImport();if(d.hint!=null){setPick(+d.hint,imp.groups[d.hint].hint);$('g-'+d.hint).value=imp.groups[d.hint].hint;return}
 if(d.rt){rep={t:d.rt};return render()}if(d.rall2){rep.all=1;return render()}if(d.pdf)return pdf(t);
 if(d.ac==='out'){t.disabled=true;await Cloud.signOut();location.reload();return}if(d.ac)return auth(d.ac);
 if(d.add){ui.last=d.add;open(d.add)}else if(d.id)open(null,tx.get(d.id));else if(d.go)location.hash=d.go;
 else if(d.f){filt=d.f;for(const b of $('fl').children)b.setAttribute('aria-pressed',b.dataset.f===filt);$('list').innerHTML=rows()}
 else if(d.copy!=null){try{await navigator.clipboard.writeText(d.copy);const o=t.textContent;t.classList.add('ok');t.textContent='Copied';setTimeout(()=>{t.textContent=o;t.classList.remove('ok')},900)}catch{toast('Couldn’t copy. Press and hold the figure to select it.')}}
 else if(t.id==='csv'){const c=v=>{v=String(v??'');if(/^[=+\-@]/.test(v)&&isNaN(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};const L=[['Date','Type','Category','Description','Amount','Currency','Country','Tax taken off','Social insurance taken off','Business share %','Miles','Receipt'],...list().sort((a,b)=>a.date.localeCompare(b.date)).map(e=>[e.date,e.type==='in'?'Income':'Expense',CATS[e.cat].n,e.desc,e.amount,e.cur,CTRY[e.src],e.tax||'',e.si||'',e.share||'',e.miles||'',e.rc?'Yes':''])];try{await dl.save({filename:'taxpilot-entries.csv',data:'\ufeff'+L.map(r=>r.map(c).join(',')).join('\r\n')})}catch{toast('The export wasn’t saved.')}}
});
const setPick=(n,v)=>{const q=imp.groups[n],el=document.querySelector(`[data-g="${n}"]`);if(v)imp.pick[q.k]=v;else delete imp.pick[q.k];el.classList.toggle('on',!!v);el.querySelector('.use')?.toggleAttribute('hidden',!!v);$('ftxt').textContent=footText()};
app.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='acform')auth('signIn')});
app.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;$('list').innerHTML=rows()}});
app.addEventListener('change',e=>{const t=e.target,D=t.dataset;
 if(t.id==='bkfile'){if(t.files[0])readBackup(t.files[0]);return}
 if(D.ui!=null){ui={...ui,[D.ui]:t.value};ls.set('tp-ui',ui);look();return}
 if(D.cal||D.lead){const w=ui.cal||{UK:1,CY:1,lead:[14,1]};ui={...ui,cal:D.cal?{...w,[D.cal]:t.checked?1:0}:{...w,lead:t.checked?[...w.lead,+D.lead]:w.lead.filter(x=>x!==+D.lead)}};ls.set('tp-ui',ui);return render()}
 if(D.def){set={...set,def:{...set.def,[D.def]:t.value}};return saveSet()}if(D.me){set={...set,me:{...set.me,[D.me]:t.value.trim()}};return saveSet(true)}
 if(D.cn){const n=t.value.trim();if(ORIG[D.cn]){const m={...set.names};if(n&&n!==ORIG[D.cn])m[D.cn]=n;else delete m[D.cn];set={...set,names:m}}else set={...set,cats:set.cats.map(c=>c.id===D.cn&&n?{...c,n}:c)};saveSet(true);t.value=CATS[D.cn].n;return}
if(t.id==='bankfile'){if(t.files[0])loadBank(t.files[0]).catch(()=>{imp={err:'TaxPilot can’t read that file.'};render(true)});return}
 if(D.pick!=null)return setPick(+D.pick,t.value);if(D.line!=null){if(t.checked)delete imp.off[D.line];else imp.off[D.line]=1;$('ftxt').textContent=footText();return}
 if(D.map){imp.map={...imp.map,[D.map]:t.type==='checkbox'?t.checked:+t.value};if(D.map==='amount'&&+t.value>=0)imp.map.debit=imp.map.credit=-1;if((D.map==='debit'||D.map==='credit')&&+t.value>=0)imp.map.amount=-1;sortBank();return render()}if(D.iset){imp[D.iset]=t.value;if(D.iset==='cur'){const p=imp.pick;sortBank();imp.pick={...imp.pick,...p}}return render()}
 const k=t.dataset.ys||t.dataset.g;if(!k)return;let v=t.type==='checkbox'?t.checked:t.value;if(t.type!=='checkbox'&&k!=='res'){v=num(v);if(!(v>=0)||(k==='fxNext'&&!(v>.5&&v<3))){toast('That doesn’t look like a valid number.');return render()}}
 if(t.dataset.ys)set={...set,years:{...set.years,[Y]:{...set.years?.[Y],[k]:v}}};else set={...set,[k]:v};saveSet(t.type!=='checkbox'&&t.tagName!=='SELECT')});
$('ty').onclick=e=>{const b=e.target.closest('[data-t]');if(b&&b.dataset.t!==draft.type){read();draft.type=b.dataset.t;draft.cat=usual(draft.type);chips();shape()}};
$('cu').onclick=e=>{const b=e.target.closest('[data-c]');if(b){draft.cur=b.dataset.c;shape()}};
$('cats').onchange=e=>{draft.cat=e.target.value;shape()};for(const f of['amount','date','veh'])$(f).addEventListener('input',()=>{if(draft?.cat==='miles')milesNow()});
$('rcfile').onchange=async e=>{const f=e.target.files[0];if(!f||!draft)return;const d0=draft;$('rctxt').textContent='Preparing…';try{const x=await shrink(f);if(draft!==d0)return;read();draft.rcNew=draft.rcSrc=x;$('err').textContent=''}catch{if(draft===d0)$('err').textContent='That photo couldn’t be read. Try a JPEG or PNG.'}if(draft===d0)shape()};
$('rcdel').onclick=()=>{read();draft.rc=draft.rcNew=draft.rcSrc=undefined;$('rcfile').value='';shape()};$('rcimg').onclick=()=>{$('vimg').src=$('rcimg').src;$('view').showModal()};$('vx').onclick=()=>$('view').close();$('srcs').onchange=e=>{draft.src=e.target.value};
$('fm').onsubmit=e=>{e.preventDefault();save(false)};$('x').onclick=()=>$('dlg').close();
$('again').onclick=()=>{if(!draft.id)return save(true);const o=tx.get(draft.id);$('dlg').close();if(!o)return;del(o.id);toast('Deleted.','Undo',()=>put(o));if(o.rc){const k=o.rc;setTimeout(()=>{if(![...tx.values()].some(e=>e.rc===k))RC.del(k)},9000)}};
$('dlg').addEventListener('close',()=>{draft=null;if(!$('toast').hidden)document.body.append($('toast'))});
addEventListener('claude:export',e=>{if(view==='entries')e.detail.setRows('#list',list().map(x=>({Date:x.date,Type:x.type==='in'?'Income':'Expense',Category:CATS[x.cat].n,Description:x.desc||'',Amount:money(x.amount,x.cur,2),Country:CTRY[x.src]})))});
const hot=window.claude?.hot;hot?.snapshot?.(()=>{if(draft)read();return{draft,q,filt,imp}});
const start=d=>{if(d){q=d.q||'';filt=d.filt||'all';imp=d.imp||null}route();connect().then(()=>{if(d?.draft){const w=setInterval(()=>{if(!ready())return;clearInterval(w);draft=d.draft;fill();$('dlg').showModal()},100)}});window.claude?.use?.('downloads').then(x=>{dl=x;if(view==='entries'||view==='reports'||inSetup())render()},()=>{})};
hot?.ready?hot.ready(start):start(hot?.data);
}
