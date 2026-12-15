(async function unpackAtlas(){
 'use strict';
 const loading=document.getElementById("opening");
 function bin(s){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);
  const a=atob(s),v=new Uint8Array(a.length);
  for(let i=0;i<a.length;i++)v[i]=a.charCodeAt(i);
  return v
 }
 try{
  if(typeof DecompressionStream!=="function")throw Error('此浏览器不支持本地解压，请用新版 Edge 或 Chrome 打开。');
  const dataNode=document.getElementById('reader-data');
  const packet=new Blob([bin(dataNode.textContent)]).stream().pipeThrough(new DecompressionStream('gzip'));
  const {data,images,extra,tips}=await new Response(packet).json();
  const raw=JSON.parse(document.getElementById('reader-art').textContent);
  dataNode.remove();document.getElementById('reader-art').remove();
  const urls=[],icons=Object.create(null);
  function url(i){
   if(urls[i])return urls[i];
   return urls[i]=URL.createObjectURL(new Blob([bin(raw[i])],{type:'image/webp'}))
  }
  for(const [k,i]of Object.entries(images)){
   Object.defineProperty(icons,k,{enumerable:true,get:()=>url(i)})
  }
  function originalPanel(){return extra.replace(/@art-(\d+)@/g,(_,i)=>'data:image/webp;base64,'+raw[+i])}
  startAtlas(data,icons,originalPanel,tips);
  document.documentElement.dataset.opened="yes";
  performance.mark('atlas-readable');loading.remove()
 }catch(e){
  loading.hidden=false;loading.style.animation='none';
  loading.textContent='图鉴打开失败。'+(e.message||'请重新获取完整的 HTML 文件。');
  console.error(e)
 }
})();
function startAtlas(db,art,readLegacy,tipTable){
'use strict';


'use strict';
const $=id=>document.getElementById(id),E=Object.entries,V=Object.values,uniq=x=>[...new Set(x.filter(Boolean))],esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const {T,D,F,R,L,H,S,G,Y}=db,types={R:'宗教',F:'信仰',L:'礼仪',T:'信条',D:'教义'},keys=Object.keys(types);
const key=(c,k)=>c+'/'+k,obj=id=>{const [c,k]=id.split('/');return db[c]?.[k]},cat=id=>id.split('/')[0],part=id=>id.slice(2);
const names=(c,k)=>db[c]?.[k]?.n||k,name=id=>obj(id)?.n||part(id);
const title=(c,k)=>c==='D'?G[D[k].grp].n+' · '+D[k].n:names(c,k);
const rowIds=Object.fromEntries(keys.map(c=>[c,Object.keys(db[c]).map(k=>key(c,k))]));
const items=V(rowIds).flat(),locate=k=>T[k]?'T':D[k]?'D':R[k]?'R':F[k]?'F':L[k]?'L':'';
const route=(c,k,t='',cl='link')=>k&&db[c]?.[k]?'<a class="'+cl+'" href="#'+key(c,k)+'">'+esc(t||title(c,k))+'</a>':'';
const hint=s=>'<p class="hint">'+s+'</p>',block=(t,h,b='')=>h?'<section class="block"><h3>'+t+(b?'<small>'+b+'</small>':'')+'</h3>'+h+'</section>':'';
const fold=(t,h,open=false)=>h?'<details class="fold" '+(open?'open':'')+'><summary>'+t+'</summary>'+h+'</details>':'';
const tag=(t,cl='')=>'<span class="tag '+cl+'">'+esc(t)+'</span>';
const img=(v,cl='pic')=>v?.art&&art[v.art]?'<img class="'+cl+'" loading="lazy" src="'+art[v.art]+'" alt="">':'<span class="'+cl+' alt">✥</span>';
const label=(k,v,cl='')=>'<div class="stat '+cl+'"><span>'+k+'</span><b>'+v+'</b></div>';
const opt=(k,v,active)=>'<option value="'+esc(k)+'" '+(k===active?'selected':'')+'>'+esc(v)+'</option>';
for(const k of ['core','neutral','glow','bg','banner','art0','art1','art2','art3','art4','crest'])document.documentElement.style.setProperty('--'+k,'url('+art[k]+')');
/* 在文化与信条两套模板内共用。按实际建筑、等级、需求条件分别试算。 */
function makeProvisions(book) {
 const store=new Map(), only=x=>[...new Set(x)], clean=s=>esc(s),
   has=(arr,set)=>arr.some(q=>set.includes(q)), rn=['单级','I','II','III','IV','V','VI','VII','VIII','IX','X'],
   fmt=n=>Number(n.toFixed(6)), sign=n=>n>0?'+'+fmt(n):n<0?'−'+fmt(-n):'0',
   effect=(row,count)=>row.e.map(([n,val,u])=>'<span>'+clean(n)+' <b>'+sign(val*count)+clean(u)+'</b></span>').join(''),
   opt=(xs,x)=>xs.map(v=>'<option value="'+clean(v)+'"'+(x===v?' selected':'')+'>'+clean(v)+'</option>').join(''),
   act=(a,v,t,selected=false,disabled=false,aria='')=>'<button type="button" data-pro="'+a+'" value="'+clean(v)+'"'+(aria?' aria-label="'+clean(aria)+'"':'')+(disabled?' disabled':'')+(selected!==null?' aria-pressed="'+String(selected)+'"':'')+'>'+t+'</button>',
   rowSet=k=>book.rows.filter(x=>has(x.yes.concat(x.no),book.by[k]));
 function stateFor(k){
  if(!store.has(k)){
   const self=book.by[k],arr=rowSet(k),first=arr.find(x=>self.includes('communion_wine')&&x.b==='宗教区'&&x.l==='I'&&has(x.yes,self))||arr.find(x=>has(x.yes,self))||arr[0];
   store.set(k,{arr,self,subject:book.names[k],name:first.b,level:first.l,qty:{},flags:{},used:true,size:null,show:false})
  }
  return store.get(k)
 }
 function summary(k){
  if(!book.by[k])return '';
  const rows=stateFor(k).arr, names=only(rows.map(q=>q.b)), goods=only(rows.map(q=>q.g));
  return '<p class="supply-brief">建筑供货 · '+names.length+' 类建筑　'+clean(goods.slice(0,5).join('、'))+(goods.length>5?'等':'')+'</p>'
 }
 function limit(row){return row.m==null?'按 1 份试算':'上限 '+row.m+' 份 · '+(row.m*row.q)+' 单位'}
 function depends(r,st,all=false){
  const self=st.self,other=[],checks=[];
  for(const [qs,yes] of [[r.yes,true],[r.no,false]]){
   for(const q of qs){
    if(self.includes(q)){
     checks.push({q,yes,own:true,text:(yes?'采用':'未采用')+'「'+st.subject+'」'+(q==='communion_wine'?'的圣餐用酒规则':'的关联规则')});
     continue
    }
    other.push(q);checks.push({q,yes,own:false,text:q==='alcohol_forbidden'&&!yes?'允许饮酒':(yes?'需要':'未采用')+'「'+book.labels[q]+'」'})
   }
  }
  for(const v of r.andAlso)checks.push({q:v,yes:true,own:false,text:v,geo:true});
  return checks
 }
 function matches(st,o){
  if(o.own)return st.used===o.yes;
  if(o.geo&&o.q.startsWith('聚落规模'))return st.size===o.q;
  return Boolean(st.flags[o.q])===o.yes
 }
 function card(k,st,row){
  const max=row.m||1, n=st.qty[row.id]??max, total=row.q*n, steps=Array.from({length:max+1},(_,i)=>i),
   data=depends(row,st), missing=data.filter(o=>!matches(st,o)), allowed=missing.length===0,
   who=clean(row.g+' · '+row.b+' '+row.l), btn=(a,v,t,sel,ds,aria)=>act(a+':'+row.id,v,t,sel,ds,aria),
   plus=(str,amount,off,label)=>btn('qty',amount,str,null,off,who+label),
   unitButtons=steps.filter(i=>max<=6||[0,1,n,n-1,n+1,max].includes(i));
  let html='<div class="stock-line'+(allowed?'':' inactive')+'" data-branch="'+row.id+'"><div class="arow"><strong>'+clean(row.g)+'</strong><span class="limit">'+limit(row)+'</span></div>';
  html+='<div class="muted-rule">生效条件 · '+data.map(o=>clean(o.text)).join(' · ')+'</div>';
  html+='<div class="stock-val"><strong>每份 '+row.q+' 单位</strong>'+effect(row,1)+'</div>';
  if(!allowed)return html+'<div class="no-hit">未生效 · '+missing.map(o=>o.own?(o.yes?'当前未采用此规则':'当前已采用此规则'):(o.geo?'当前不符合「'+clean(o.q)+'」':(o.yes?'当前缺少':'当前已启用')+'「'+clean(book.labels[o.q])+'」')).join('、')+'。不计用货与收益。</div></div>';
  html+='<div class="stock-steps"><div class="units"><span>单位</span>'+unitButtons.map(i=>btn('qty',i,String(i*row.q),n===i,false,who+'投入 '+(i*row.q)+' 单位')).join('')+'</div>';
  html+='<div class="steppers">'+plus('−',n-1,!n,'减一份')+'<select aria-label="'+who+'供货份数" data-pro="qty:'+row.id+'">'+steps.map(i=>'<option value="'+i+'"'+(i===n?' selected':'')+'>'+i+' 份</option>').join('')+'</select>'+plus('＋',n+1,n===max,'加一份')+'</div></div>';
  html+='<div class="stock-val total"><strong>'+(st.qty[row.id]==null?(row.m?'默认满配':'默认试算'):'当前投入')+' '+total+' 单位 · '+n+' 份</strong>'+effect(row,n)+'</div>';
  if(row.m && n<max)html+='<div class="stock-val"><span>满配 '+row.m+' 份</span>'+effect(row,row.m)+'</div>';
  if(!row.m)html+='<div class="muted-rule">此级未写明重复次数。这里可选 0 或 1 份，游戏上限不能由此推定。</div>';
  return html+'</div>'
 }
 function main(k){
  const st=stateFor(k), {arr,self}=st, buildings=only(arr.map(r=>r.b)), filter=arr.filter(r=>r.b===st.name),
   levels=only(filter.map(r=>r.l)).sort((a,b)=>rn.indexOf(a)-rn.indexOf(b));
  if(!levels.includes(st.level))st.level=levels[0];
  const rows=filter.filter(r=>r.l===st.level);
  const all=rows.flatMap(r=>depends(r,st)),
   sizes=only(all.filter(o=>o.geo&&o.q.startsWith('聚落规模')).map(o=>o.q)).sort((a,b)=>parseInt(a.slice(5))-parseInt(b.slice(5))),
   extra=only(all.filter(o=>!o.own&&!sizes.includes(o.q)).map(o=>o.q));
  if(sizes.length&&!sizes.includes(st.size))st.size=sizes[0];
  const visible=rows.filter(r=>r.andAlso.every(t=>!sizes.includes(t)||t===st.size)),
   good=visible.filter(r=>depends(r,st).every(o=>matches(st,o))), blocked=visible.filter(r=>!good.includes(r)),
   negative=arr.some(r=>has(r.no,self)), negativeOnly=negative&&!visible.some(r=>has(r.yes,self));
  let html='<div class="arow stock-h"><strong>建筑供货</strong><small>'+buildings.length+' 类建筑</small></div>';
  html+='<div class="stock-pick"><label>建筑 <select data-pro="building" aria-label="供货建筑">'+opt(buildings,st.name)+'</select></label><div class="units" role="group" aria-label="供货建筑等级">'+levels.map(v=>act('level',v,v,v===st.level,false,'供货建筑 '+v)).join('')+'</div></div>';
  html+='<div class="stock-pick toggles">';
  if(negative) html+='<label><input type="checkbox" data-pro="used"'+(st.used?' checked':'')+'>'+(self.includes('communion_wine')?'圣餐用酒':'采用本条规则')+'</label>';
  if(sizes.length)html+='<select aria-label="供货聚落规模" data-pro="size">'+opt(sizes,st.size)+'</select>';
  for(const q of extra)html+='<label><input type="checkbox" data-pro="flag" value="'+clean(q)+'"'+(st.flags[q]?' checked':'')+'>'+clean(book.labels[q]||q)+'</label>';
  html+='</div>';
  if(!good.length)html+='<p class="no-hit">'+(st.used&&self.includes('communion_wine')&&st.flags.alcohol_forbidden?'当前已禁酒，葡萄酒需求停用。'+(visible.some(r=>r.no.includes('communion_wine'))?'圣餐用酒规则仍在，熏香需求也不会恢复。':''):negativeOnly&&st.used?'采用后移除了下列需求。取消勾选可对照原有效果。':'当前条件下，此建筑没有匹配的关联需求。')+'</p>';
  html+=good.map(r=>card(k,st,r)).join('');
  if(blocked.length)html+='<details class="stock-inactive"'+(!good.length||st.show?' open':'')+'><summary>其他条件下的需求 · '+blocked.length+' 条，未计入</summary>'+blocked.map(r=>card(k,st,r)).join('')+'</details>';
  html+='<div class="stock-foot"><small>单项试算 · 只列本条关联的供货，彼此不累加。'+(good.length?'未调整的需求按满配或单份显示。':'')+'</small>'+act('reset','','恢复默认',null)+'</div>';
  html+='<details class="stock-list"><summary>按建筑查看全部需求 · '+arr.length+' 条</summary>';
  html+=arr.map(row=>'<div class="stock-entry" data-rid="'+row.id+'">'+act('jump',row.id,clean(row.b+' '+row.l),null)+'<div><b>'+clean(row.g)+' · 每份 '+row.q+' 单位</b>　'+limit(row)+'<div class="stock-val">'+effect(row,1)+'</div><small>'+depends(row,st).map(x=>clean(x.text)).join(' · ')+'</small></div></div>').join('')+'</details>';
  return html
 }
 function update(e){
  const el=e.target.closest('[data-pro]');if(!el || (e.type==='click')!==(el.tagName==='BUTTON'))return;
  const host=el.closest('[data-prov]');if(!host)return;
  const k=host.dataset.prov,st=stateFor(k),v=el.value,[act,id]=el.dataset.pro.split(':'),top=host.getBoundingClientRect().top;
  const prev=el.getBoundingClientRect().top;
  st.show=host.querySelector('.stock-inactive')?.open;
  if(act==='used')st.used=el.checked;
  if(act==='flag')st.flags[v]=el.checked;
  if(act==='size')st.size=v;
  if(act==='building')st.name=v;
  if(act==='qty')st.qty[id]=Math.min(st.arr.find(r=>r.id==id).m||1,Math.max(0,Number(v)||0));
  if(act==='level'||act==='building'){
   const old=st.arr.filter(r=>r.b===st.name&&r.l===st.level);
   if(act==='level'){
    st.level=v;
    for(const rr of st.arr.filter(r=>r.b===st.name&&r.l===v)){
     const before=old.find(x=>x.g===rr.g && String(x.yes)===String(rr.yes) && String(x.no)===String(rr.no) && String(x.andAlso)===String(rr.andAlso));
     if(before&&st.qty[before.id]!=null)st.qty[rr.id]=Math.min(rr.m||1,st.qty[before.id])
    }
   }
  }
  if(act==='jump'){
   const r=st.arr.find(x=>x.id==v);st.name=r.b;st.level=r.l;
   st.size=r.andAlso.find(t=>t.startsWith('聚落规模'))||st.size;
   st.show=true
  }
  if(act==='reset')store.delete(k);
  host.innerHTML=main(k);
  if(act==='jump'){host.scrollIntoView({block:'start'});return}
  const after=Array.from(host.querySelectorAll('[data-pro]')).find(t=>t.dataset.pro===el.dataset.pro&&t.tagName===el.tagName&&(t.tagName!=='BUTTON'||t.value===el.value||t.getAttribute('aria-label')===el.getAttribute('aria-label')));
  if(after&&!after.disabled)after.focus({preventScroll:true});
  if(top<0&&after&&Math.abs(after.getBoundingClientRect().top-prev)>3)after.scrollIntoView({block:'nearest'})
 }
 document.addEventListener('change',update);document.addEventListener('click',update);
 return {html:k=>book.by[k]?'<section class="r1 stock" data-prov="'+clean(k)+'">'+main(k)+'</section>':'',summary,clear:()=>store.clear()}
}


const provision=makeProvisions(db.provision);
const peaceState={ruler:true,days:0};
function peaceResult(){
 const m=peaceState.days,target=db.peaceDays;
 if(!peaceState.ruler)return '当前不是统治者，长期和平的每月虔诚不生效。';
 if(m<target)return '连续和平 '+m+' 天 · 距生效还差 <b>'+ (target-m) +'</b> 天。';
 return '已连续和平 '+m+' 天 · 每月虔诚 <b>+1</b>。'
}
function peacePane(v){
 if(!v.duration)return '';
 return '<div class="r1 peace foot-rule"><h4>和平主义者的礼仪效果</h4><p><strong>'+esc(v.duration)+'</strong></p><p>和平主义者之间好感 <strong>+10</strong>。这项好感不要求满 '+db.peaceDays+' 天。</p>'+
 '<div class="rinputs"><label><input type="checkbox" data-peace="ruler"'+(peaceState.ruler?' checked':'')+'>统治者</label><label>连续和平 <input type="number" min="0" step="1" aria-label="连续和平天数" data-peace="days" value="'+peaceState.days+'"> 天</label></div>'+
 '<div class="units">'+[0,db.peaceDays-1,db.peaceDays].map(n=>'<button data-peace-day="'+n+'" aria-pressed="'+(n===peaceState.days)+'">'+(n?n+' 天':'重新计时')+'</button>').join('')+'</div>'+
 '<div class="result" data-peace-result aria-live="polite">'+peaceResult()+'</div></div>'
}
function reflectPeace(n){
 const target=document.querySelector('[data-peace-result]');if(!target)return;
 if(n!=null)peaceState.days=Math.min(1e7,Math.floor(Math.max(0,Number(n)||0)));
 target.innerHTML=peaceResult();
 document.querySelectorAll('[data-peace-day]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.peaceDay===peaceState.days)))
}
document.addEventListener('input',e=>{if(e.target.dataset.peace==='days')reflectPeace(e.target.value)});
document.addEventListener('change',e=>{
 if(e.target.dataset.peace==='ruler'){peaceState.ruler=e.target.checked;reflectPeace()}
 if(e.target.dataset.peace==='days'){reflectPeace(e.target.value);e.target.value=peaceState.days}
});
document.addEventListener('click',e=>{
 if(e.target.dataset.peaceDay!=null){reflectPeace(e.target.dataset.peaceDay);document.querySelector('[data-peace="days"]').value=peaceState.days}
});


const dates={867:'867.1.1',1066:'1066.9.15',1178:'1178.10.1'},dateN=s=>s.split('.').reduce((n,x)=>100*n+Number(x),0);
const hot={R:'christianity_religion',F:'catholic',L:'roman_rite',T:'tenet_pacifism',D:'special_doctrine_nothing_of_the_slain'};
const extras=['pacifism','communal_identity','mendicant_preachers','anachoresis','armed_pilgrimages','esotericism','ora_et_labora'];
let originRite='roman_rite',cannibal=false;
function estimate(v,rite=originRite){
 const r=state.L[rite],choices=[...r.ten,...r.docs];
 let cost=0,steps=[],valid=true;
 function test(z){
  const [k,val]=z,v=typeof val==='string'?val.split(':').at(-1):'';
  if(k==='OR')return val.some(test);
  if(k==='AND')return val.every(test);
  if(k==='NOT')return !val.every(test);
  if(k.startsWith('doctrine:'))return r.docs.includes(k.slice(9));
  if(k==='always')return v==='yes';
  if(k==='this')return rite===v;
  if(k==='faith')return r.faith===v;
  if(k==='is_in_family')return R[r.relig].familyId===v;
  if(k==='religion'||k==='rite_religion_tag')return r.relig===v;
  if(k==='rite_has_parameter')return choices.some(x=>(T[x]||D[x])?.params.parameters?.some(([j])=>j===v));
  if(k==='rite_has_doctrine')return r.docs.includes(v);
  if(k==='rite_has_tenet')return r.ten.includes(v);
  if(k==='has_variable'&&v==='accepted_cannibalism')return cannibal;
  valid=false;return false
 }
 function calculate(z){
  let done=false;
  for(const [k,y] of z){
   if(['if','else_if','else'].includes(k)){
    if(k==='if')done=false;
    if(!done&&(k==='else'||(y.find(t=>t[0]==='limit')?.[1]||[]).every(test))){calculate(y);done=true}
    continue
   }
   if(k==='limit')continue;
   const n=Number(db.nums[y]??y);
   if(k==='value'){cost=n;steps.push(String(n))}
   else if(k==='multiply'){cost*=n;steps.push('× '+n)}
   else if(k==='divide'){cost/=n;steps.push('÷ '+n)}
   else if(k==='round'){cost=Math.round(cost);steps.push('取整')}
   else if(k==='ceiling'){cost=Math.ceil(cost);steps.push('向上取整')}
   else valid=false
  }
 }
 calculate(v.cost);
 return {cost:valid&&isFinite(cost)&&steps.length?Number(cost.toFixed(4)):null,steps}
}
function contextBox(c,k){
 const v=db[c][k],r=state.L[originRite],f=state.F[r.faith],{cost,steps}=estimate(v);
 const current=c==='D'?r.values[v.grp]:null;
 const chosen=c==='D'?current===k:r.ten.includes(k);
 const info=c==='D'?(current?route('D',current,D[current].n):'本组未指定'):chosen?'核心信条':statusName[f.rules[k]]||'未列为核心';
 const fail=scopeBlocks(v,r);
 const conflict=conflicts(k).filter(x=>r.ten.includes(x)||r.docs.includes(x));
 return block('礼仪试算',label('当前礼仪',route('L',originRite))+label(c==='D'?G[v.grp].n:'当前地位',info)+
 (v.dlc&&!packs.has(v.dlc)?hint('此信条的扩展包未启用。'):cost!==null?'<div class="price"><span>'+(chosen?'保留':'改选')+'该项</span><strong>'+cost+' 虔诚</strong></div>'+(steps.length>1?hint(steps.join(' ')+' = '+cost):''):'')+
 fail+(conflict.length?'<p class="red">与当前配置中的以下条目互斥</p>'+linkset('T',conflict.filter(i=>T[i]))+linkset('D',conflict.filter(i=>D[i])):'')+
 (r.duplicates.length?hint('有教义组定义冲突，相关选择未代入。'):'')+
 (cost!==null?hint('按当前礼仪的其余配置不变计算，仅计此项，不含角色修正。另需满足选择条件。'):''),
 '按单项计算')
}
function contextControls(){
 if(!'TD'.includes(cat(id)))return '';
 const active=originRite;
 return '<div class="ctx"><label>试算基准 · 礼仪<select id="baseline">'+Object.keys(L).sort((i,j)=>L[i].n.localeCompare(L[j].n,'zh-CN')).map(k=>opt(k,L[k].n+' · '+F[state.L[k].faith].n,active)).join('')+'</select></label>'+
 (part(id)==='tenet_ritual_cannibalism'?'<label class="cannibal"><input id="accepted" type="checkbox" '+(cannibal?'checked':'')+'>已接纳食人</label>':'')+'</div>'
}

let id='F/catholic',year='1066',packs=new Set(Object.keys(db.dlc)),filter='',filter2='',q='',group='核心教义',scope='all',tab='main',pin='',peek='',searchIdx={},state;
function resolve(){
 const on=k=>!k||packs.has(k);
 const expand=v=>uniq([...v.t,...v.switch.map(([flag,a,b])=>on(flag)?a:b)]);
 const f={},l={},until=dateN(dates[year]);
 for(const [k,v] of E(F))f[k]={relig:v.parent,main:v.main,head:v.head,history:[],rules:{},rites:[],future:H.find(h=>h.id===k&&h.created==='yes'&&dateN(h.date)>until)?.date};
 for(const [k,v] of E(L))l[k]={faith:v.parent,ten:expand(v),doc:v.d,enabled:v.create,history:[]};
 for(const h of H){
  if(dateN(h.date)>until)continue;
  const a=f[h.id];a.history.push(h);
  if(h.main)a.main=h.main;
  if(h.head)a.head=h.head;
  for(const s of ['known','permitted','prohibited'])for(const t of h[s])if(T[t]&&on(T[t].dlc))a.rules[t]=s;
  for(const r of h.rites){
   const b=l[r.id];b.faith=h.id;
   if(r.enabled)b.enabled=r.enabled==='yes';
   const setup=r.sets.find(([flags])=>flags.every(on));if(setup){b.ten=setup[1];b.dated=h.date}
   b.history.push([h.date,r.src])
  }
 }
 for(const [k,b] of E(l)){
  const a=f[b.faith];a.rites.push(k);b.relig=a.relig;
  b.main=a.main===k;b.active=b.enabled&&!a.future&&!L[k].hist;
 }
 function assign(religion,faith,rite){
  const sets={},src={},duplicates=[];
  function add(list,origin,policy){
   const local={};
   for(const x of list){
    const g=D[x].grp;
    if(policy==='empty'&&sets[g])continue;
    if(local[g]&&local[g]!==x)duplicates.push([g,local[g],x]);
    local[g]=x;sets[g]=x;src[g]=origin
   }
  }
  add(R[religion].d,'宗教');
  if(rite)add(L[rite].d,'礼仪');
  if(faith)add(F[faith].d,'信仰',rite?'empty':'override');
  for(const [g] of duplicates){delete sets[g];delete src[g]}
  return {values:sets,sources:src,docs:V(sets),duplicates}
 }
 for(const [k,b] of E(l))Object.assign(b,assign(b.relig,b.faith,k));
 for(const [k,a] of E(f)){
  if(a.main&&l[a.main].faith!==k)a.main='';
  if(!a.main&&!a.future&&a.rites.length===1){a.main=a.rites[0];a.infer=true;l[a.main].main=true}
  const b=l[a.main];a.ten=b?b.ten:a.future?[]:expand(F[k]);
  Object.assign(a,assign(a.relig,k,a.main));
  for(const t of a.ten)delete a.rules[t];
  a.rites.sort((x,y)=>Number(y===a.main)-Number(x===a.main))
 }
 const inverse={T:{},D:{}};
 for(const [k,b] of E(l))for(const [c,ls]of [['T',b.ten],['D',b.docs]])for(const x of ls)(inverse[c][x]??=[]).push(k);
 state={F:f,L:l,inverse,year};
}
const lookup=(c,k)=>state[c]?.[k];
const refs=(c,k)=>state.inverse[c]?.[k]||[];
const faiths=r=>Object.keys(F).filter(k=>F[k].parent===r),rites=r=>Object.keys(L).filter(k=>state.L[k].relig===r);
function badges(c,k){
 const a=db[c][k],m=lookup(c,k);
 if(c==='F')return [a.hist?'历史信仰':'',m.future?'历史建制 '+m.future:'',m.main?names('L',m.main):''].filter(Boolean);
 if(c==='L')return [m.main?'主礼仪':'',!m.enabled?'尚未启用':'',a.hist?'仅历史':'',!a.convert?'限制改信':'',m.dated?'配置更新于 '+m.dated:''].filter(Boolean);
 if(c==='T')return [a.dlc?db.dlc[a.dlc]:'',a.dlc&&!packs.has(a.dlc)?'扩展未启用':''].filter(Boolean);
 return c==='D'?[G[a.grp].cat,a.hidden?'脚本隐藏':''].filter(Boolean):[a.family]
}
function brief(c,k){
 const a=db[c][k],m=lookup(c,k);
 if(c==='F')return R[m.relig].n+' · '+(m.future?m.future+' 建制':m.rites.length+' 套礼仪');
 if(c==='L')return names('F',m.faith)+' · '+(m.main?'主礼仪':a.hist?'历史礼仪':!m.enabled?'未启用':'分支礼仪');
 if(c==='R')return a.family+' · '+faiths(k).length+' 个信仰';
 if(c==='D')return G[a.grp].n+' · '+refs(c,k).length+' 套礼仪';
 return (a.dlc?db.dlc[a.dlc]+' · ':'')+refs(c,k).length+' 套礼仪'
}
function card(c,k,sub){
 const v=db[c][k];if(!v)return '';
 return '<a class="mini" href="#'+c+'/'+k+'">'+img(v)+'<span><b>'+esc(v.n)+'</b><small>'+esc(sub??brief(c,k))+'</small></span><i>›</i></a>'
}
function tiles(c,ks,sub){return ks.length?'<div class="tiles">'+ks.map(k=>card(c,k,sub?.(k))).join('')+'</div>':''}
function flags(ts){
 return '<div class="flags">'+ts.map(k=>{
 const v=T[k];if(!v)return '';
 const off=v.dlc&&!packs.has(v.dlc);
 return '<a href="#T/'+k+'" class="flag '+(off?'off':'')+'"><span class="cloth">'+img(v,'symbol')+'<strong>'+esc(v.n)+'</strong></span>'+(off?'<small>需要扩展</small>':'')+'</a>'}).join('')+'</div>'
}
function linkset(c,arr){return arr.length?'<div class="linkset">'+arr.map(k=>route(c,k)).join('')+'</div>':''}
function traits(v){
 if(!v.traits.flat().length)return '';
 return v.traits.map((arr,i)=>arr.length?'<div class="traits"><b>'+(i?'罪恶':'美德')+'</b>'+arr.map(([n,s,w])=>'<span tabindex="0" data-tip="X/'+esc(n)+'" class="'+(i?'red':'green')+'">'+esc(n)+(Number(s)!==1?' ×'+esc(s):'')+(w?' <small>权重 '+esc(w)+'</small>':'')+'</span>').join('')+'</div>':'').join('')
}
function pathFor(c,k){
 const b=lookup(c,k),r=b?.relig;
 return (r?route('R',r)+'<i>›</i>':'')+(c==='L'?route('F',b.faith)+'<i>›</i>':'')+'<b>'+types[c]+'</b>'+(c==='D'?'<i>›</i>'+G[D[k].grp].n:'')
}
function hero(c,k){
 const a=db[c][k],b=lookup(c,k),desc=a.desc||(c==='L'?'所属信仰 · '+F[b.faith].n:c==='F'?'所属宗教 · '+R[b.relig].n:'');
 return '<div class="hero type'+c+'"><div class="face" '+(c==='T'?'':'tabindex="0" data-tip="'+key(c,k)+'"')+'>'+(c==='T'?flags([k]):img(a,'portrait'))+'</div><div class="copy"><small>'+pathFor(c,k)+'</small><h2 tabindex="0" data-tip="'+key(c,k)+'">'+esc(a.n)+'</h2><div class="meta">'+badges(c,k).map(t=>c==='F'&&state.F[k].main&&t===L[state.F[k].main].n?route('L',state.F[k].main,t,'tag'):tag(t)).join('')+'</div><p>'+esc(desc)+'</p></div><button class="save" data-pin title="将当前条目放入对比">'+(pin===id?'✓ 已加入':pin&&cat(pin)===c?'查看对比':'＋ 对比')+'</button></div>'
}

const statusName={known:'已知',permitted:'许可',prohibited:'禁止'};
function doctrines(m,base=false){
 const docs=base?m.d:m.docs;
 const order=['核心教义','婚姻','罪行','神职','戒律','特殊教义','固有规则'];const groups=uniq(docs.map(x=>G[D[x].grp].cat)).sort((a,b)=>order.indexOf(a)-order.indexOf(b));
 if(!groups.includes(group))group=groups[0];
 if(!docs.length&&!m.duplicates?.length)return hint('未单列教义。');
 const nav=groups.map(g=>'<button data-group="'+g+'" class="'+(g===group?'on':'')+'">'+g+' '+docs.filter(x=>G[D[x].grp].cat===g).length+'</button>').join('');
 const list=docs.filter(x=>G[D[x].grp].cat===group).map(x=>{
 const v=D[x],g=v.grp;return '<a href="#D/'+x+'" class="doctrine">'+img(v)+'<span>'+G[g].n+'</span><strong>'+esc(v.n)+'</strong><small>'+(base?'默认':m.sources[g])+'</small><i>›</i></a>'}).join('');
 const conflicts=(m.duplicates||[]).map(([g,a,b])=>hint('同一组有两项原版定义，未替游戏决定优先级。'+route('D',a)+' / '+route('D',b))).join('');
 return block(base?'默认教义':'教义与来源','<div class="switch">'+nav+'</div>'+list+conflicts,docs.length+' 项')
}
function historic(c,k){
 const m=lookup(c,k);
 const matches=H.filter(h=>c==='F'?h.id===k:h.rites.some(r=>r.id===k)||h.main===k);
 return matches.map(h=>{
 const rs=h.rites.filter(r=>c==='F'||r.id===k);
 return '<div class="timeline"><b>'+h.date+'</b>'+tag(dateN(h.date)<=dateN(dates[year])?'已到此日期':'稍后','dim')+
 (h.created==='yes'?'<p>历史记录设为已建立。</p>':'')+(h.main?'<p>'+route('F',h.id)+' 的主礼仪为 '+route('L',h.main)+'</p>':'')+
 rs.map(r=>'<p>'+route('L',r.id)+' 归属 '+route('F',h.id)+(r.enabled==='yes'?' · 启用':r.enabled==='no'?' · 停用':'')+'</p>'+r.sets.map(([flags,ts])=>hint(flags.map(k=>db.dlc[k]).join('、')+' 启用时改用')+linkset('T',ts)).join('')).join('')+
 ['permitted','prohibited','known'].filter(x=>h[x].length&&c==='F').map(x=>hint(statusName[x]+'信条 '+h[x].length)+linkset('T',h[x])).join('')+
 '<small class="src">'+esc(h.src)+'</small></div>'
 }).join('')
}
function traitSources(m){
 const all=new Map(),inputs=[['R',m.relig],...m.ten.filter(t=>!T[t].dlc||packs.has(T[t].dlc)).map(t=>['T',t]),...m.docs.map(t=>['D',t])];
 for(const [c,k] of inputs)db[c][k].traits.forEach((rows,i)=>rows.forEach(([n,scale,weight])=>{
  if(!all.has(n))all.set(n,[]);
  all.get(n).push({c,k,i,scale,weight:Number(weight||1)})
 }));
 const items=[...all].map(([n,rows])=>{
  rows.sort((x,y)=>y.weight-x.weight);
  const v=rows[0],equal=rows.some(x=>x.weight===v.weight&&x.i!==v.i);
  return {n,rows,v,equal}
 }).sort((x,y)=>x.v.i-y.v.i||y.v.weight-x.v.weight);
 if(!items.length)return '';
 const lines=items.map(({n,rows,v,equal})=>'<div class="traitline"><b tabindex="0" data-tip="X/'+esc(n)+'" class="'+(equal?'':v.i?'red':'green')+'">'+esc(n)+'</b>　'+(equal?'同权重冲突':(v.i?'罪恶':'美德')+' · 权重 '+v.weight+(Number(v.scale)!==1?' · ×'+v.scale:''))+'<small>'+rows.map(x=>route(x.c,x.k,db[x.c][x.k].n)+(rows.length>1?'（'+x.weight+'）':'')).join('、')+'</small></div>').join('');
 return block('美德与罪恶',items.map(({n,v,equal})=>tag(n,equal?'':v.i?'sin':'virtue').replace('<span ','<span tabindex="0" data-tip="X/'+esc(n)+'" ')).join(' ')+fold('查看来源与权重',hint('同一特质取权重最高的一项，不重复相加。未写权重时按 1。')+lines))
}
function scopeBlocks(a,r){
 const applies=(node)=>{
  const [k,v,op]=node;
  if(k==='OR'||k==='NOR'||k==='NOT'||k==='AND'||k==='NAND'){
   const vals=v.map(applies);
   if(vals.includes(null))return null;
   if(k==='OR')return vals.some(Boolean);
   if(k==='NOR'||k==='NOT')return !vals.some(Boolean);
   return k==='NAND'?!vals.every(Boolean):vals.every(Boolean)
  }
  if(typeof v!=='string')return null;
  const t=v.split(':').at(-1);
  let b;
  if(k==='religion'||k==='religion_tag')b=r.relig===t;
  else if(k==='is_in_family')b=R[r.relig].familyId===t;
  else if(k==='has_doctrine'||k==='rite_has_doctrine')b=r.docs.includes(t);
  else if(k==='always')b=v==='yes';
  else return null;
  return op==='!='?!b:b
 };
 return (a.gates.can_pick||[]).filter(x=>applies(x)===false).map(n=>'<p class="red">未满足 · '+esc(phrase([n]))+'</p>').join('')
}
function siteList(a){
 return ['great','sites'].map((f,i)=>a[f].length?'<h4>'+(i?'普通圣地':'显赫圣地')+'</h4>'+a[f].map(k=>{
 const v=S[k];return label(esc(v.n),esc(uniq([v.county,v.place]).filter(n=>n!==v.n).join(' · '))||'◆').replace('<div ','<div tabindex="0" data-tip="S/'+k+'" ')
 }).join(''):'').join('')
}
function faithPane(c,k){
 const a=db[c][k],m=lookup(c,k),f=c==='L'?m.faith:k,fa=F[f],sf=state.F[f],rel=R[m.relig];
 const ritesHere=sf.rites,origin=c==='L'?k:m.main;
 const status=['permitted','prohibited','known'].map(s=>{const ar=Object.keys(sf.rules).filter(t=>sf.rules[t]===s);return fold(statusName[s]+'信条 · '+ar.length,linkset('T',ar))}).join('');
 const core=m.ten.length?flags(m.ten):hint('该开局尚无本信仰的主礼仪记录。');
 const title=c==='L'?'核心信条':'主礼仪'+(origin?'　'+route('L',origin):'');
 const notes=origin?L[origin]:fa;
 const swaps=notes.switch.map(([flag,t,b])=>'<div class="swap"><small>'+esc(db.dlc[flag])+'</small><div class="'+(packs.has(flag)?'chosen':'')+'">开启　'+route('T',t)+'</div><div class="'+(!packs.has(flag)?'chosen':'')+'">关闭　'+route('T',b)+'</div></div>').join('');
 const when=origin?state.L[origin]?.dated:'';
 const warning=(sf.future?hint('该信仰的历史建制日期是 '+sf.future+'。当前只展示定义资料。'):'')+(sf.infer?hint('未指定主礼仪。根据唯一关联礼仪展示配置。'):'')+(origin&&L[origin]?.src.includes('heresy_rite')?hint('异端礼仪模板，实际出现取决于事件。'):'')+(origin&&!state.L[origin]?.enabled?hint('此礼仪在所选日期没有启用，下面为配置预览。'):'');
 const short=when?hint(when+' 的历史记录覆盖了默认组合。'):m.ten.some(t=>T[t]?.dlc&&!packs.has(T[t].dlc))?hint('灰色旗帜为定义中指定的扩展信条。没有写明替代项时只显示原配置。'):'';
 const rules=fold('扩展包替换规则',when&&swaps?hint('已由历史配置覆盖，以下为原始配对。')+swaps:swaps);
 const left=block(title,warning+core+short+rules,m.ten.length? '核心 '+m.ten.length+' 项':'')+doctrines(m)+
 block('信条地位',status,fa.n)+fold('历史与开局变更',historic(c,k));
 const right=block(c==='F'?'信仰所属':'所属信仰',card(c==='F'?'R':'F',c==='F'?m.relig:f)+
 (c==='L'&&a.founder?label('创立头衔',esc(a.founder)):'')+(sf.head?label('相关领袖头衔',esc(sf.head)):'')+
 (fa.origin?label('源流',route('F',fa.origin)):'')+
 (a.cultures?.length?label('相关文化',esc(uniq(a.cultures).join('、'))):''))+
 block('相关礼仪',ritesHere.filter(r=>c!=='L'||r!==k).map(r=>card('L',r)).join(''))+
 block('圣地',siteList(fa),String(fa.sites.length+fa.great.length))+
 traitSources(m)+fold('直接列出的教义',linkset('D',a.d));
 return cols(left,right)
}
const cols=(a,b)=>'<div class="cols"><div>'+a+'</div><div>'+b+'</div></div>';
function religionPane(k){
 const a=R[k],fs=faiths(k),ls=rites(k);
 const left=block('所属信仰',tiles('F',fs),fs.length+' 个')+doctrines(a,true);
 const right=block('宗教传统',label('宗教组',esc(a.family))+label('关联礼仪',String(ls.length))+(a.pagan?hint('具有原始宗教根源。'):'')+traits(a))+block('礼仪目录',ls.map(i=>card('L',i)).join(''));
 return cols(left,right)
}
const spNames={hostility_level_override:'敌对等级覆盖',parameter_opinion_override:'好感修正',hostility_levels:'敌对等级',heresy_threshold:'异端阈值',same_hof_hostility_override:'同一信仰领袖下的敌对等级',number_of_spouses:'配偶上限',hostility_towards_us_mult:'他方对我方的敌意倍率',unreformed:'未改革',divine_marriage_opinion:'神圣婚姻好感',piety_from_long_peace:'统治者长期和平',fervor_per_holy_site:'每处圣地的宗教热情',increased_dynasty_prestige_birth_mult:'出生宗族威望增幅',increased_dynasty_prestige_marriage_mult:'婚姻宗族威望增幅',increased_dynasty_prestige_long_reign_mult:'长期统治宗族威望增幅',warmonger:'战争狂',number_of_consorts:'侍妾上限',allowed_holding_types:'许可地产',bonus_fervor_gain:'额外宗教热情',bonus_heresy_protection:'额外异端防护',minimum_fervor:'最低宗教热情'};
const gloss={righteous:'正信',astray:'迷途',hostile:'敌对',evil:'邪恶',yes:'是',no:'否',same_religion:'同宗教',same_family:'同宗教组',unrelated:'不同宗教组',church_holding:'神殿地产',pacifist:'和平主义',religious_head:'信仰领袖',always:'恒定',female_only_inheritance:'仅女性继承',male_only_inheritance:'仅男性继承',content:'安于现状',full_gender_equality:'完全性别平等',household_gods_tenet_unlocked:'家神信条已解锁',government_uses_meritocratic_bureaucracy:'采用贤能官僚体系'};
function human(x){
 const key=x.split(':').at(-1),c=locate(key);
 if(c)return title(c,key);
 return gloss[key]||G[key]?.n||Y[key]||db.paramNames[key]||x
}
function special(a){
 return a.sp.map(([k,v])=>{
 if(k==='piety_from_long_peace')return label('统治者连续和平 ≥ '+db.peaceDays+' 天','虔诚 +'+esc(v)+'／月');
 if(k==='parameter_opinion_override'&&a.duration)return label('和平主义者之间好感','+10');
 const val=Array.isArray(v)?v.map(([x,z])=>esc(human(x))+(z?'　'+esc(human(z)):'')).join('<br>'):esc(human(v));
 return label(spNames[k]||esc(k),val)
 }).join('')
}
const labels={character_modifier:'角色',personal_tenet_modifier:'个人信条持有者',county_modifier:'伯爵领',clergy_modifier:'神职人员'};
function effects(v,personal=false,hidden=false){
 return E(v.fx).filter(([s])=>(s==='personal_tenet_modifier')===personal).map(([s,rows])=>{
 const h=rows.filter(x=>!!x[4]===hidden).map(([n,x,k,rev])=>{
 const sign=parseFloat(x)*(rev?-1:1);
 return '<div class="stat mod" data-tip="M/'+esc(k)+'"><button class="fx" data-find="'+esc(n)+'">'+esc(n)+' ↗</button><b class="'+(sign<0?'red':sign>0?'green':'')+'">'+esc(x)+'</b></div>'
 }).join('');
 return h?'<h4>'+labels[s]+'</h4>'+h:''
 }).join('')
}
function params(a,person=false){
 const rows=a.params[person?'personal_tenet_parameters':'parameters']||[];
 return rows.length?'<ul>'+uniq(rows.map(([k,text])=>k==='mendicant_preachers_conversion_active'?'<li>伯爵领改信进度 · 基础改信量的 +33%（原版提示写作 +33）</li>':text?'<li data-term="'+esc(k)+'">'+atlasTips.rich(text,k)+'</li>':'')).join('')+'</ul>':''
}

const verbs={has_tenet:'持有信条',has_personal_tenet:'个人信条',has_doctrine:'拥有教义',religion:'宗教',rite_religion_tag:'宗教',religion_tag:'宗教',faith:'信仰',this:'当前对象',is_in_family:'宗教组',rite_has_tenet:'原礼仪有信条',rite_has_doctrine:'原礼仪有教义',rite_has_parameter:'原礼仪具有',has_trait:'具备特质',has_game_rule:'游戏规则',has_variable:'已接纳食人',has_global_variable:'已解锁家神信条',exists:'存在',government_has_flag:'政体',has_cultural_parameter:'文化',has_doctrine_group:'教义组'};
const booleans={is_ai:'电脑角色',has_particular_personal_deity_group:'设有个人神祇组',has_pam_dlc_trigger:'启用 By God Alone',has_tgp_dlc_trigger:'启用 All Under Heaven',has_fp1_dlc_trigger:'启用 Northern Lords',has_ach_dlc_trigger:'启用相关扩展',unique_christology_trigger:'须符合基督论唯一性限制',unique_christology_personal_trigger:'须符合个人基督论唯一性限制',unique_syncretism_trigger:'须符合综摄信条唯一性限制',pam_ai_mountain_capital_actor_trigger:'电脑角色的山地首府条件',pam_ai_armenian_actor_trigger:'电脑角色的亚美尼亚条件',pam_ai_pentarchy_christian_actor_trigger:'电脑角色的五大牧首区条件',pam_ai_oriental_christian_actor_trigger:'电脑角色的东方基督教条件'};
const aiNames={sinitic:'华夏',christian:'基督教',unreformed:'未改革',eastern:'东方',islamic:'伊斯兰教',jewish:'犹太教'};
for(const [k,v]of E(aiNames)){
 booleans['pam_ai_meaningful_'+k+'_presence_trigger']='电脑角色周边的'+v+'信仰分布要求';
 for(const s of ['recipient','actor'])gloss[k+'_syncretic_'+s]=v+'综摄'+(s==='recipient'?'接收方':'发起方')
}
function phrase(rules,join=' 且 '){
 return rules.map(([k,v,op])=>{
  if(['text','is_in_list'].includes(k))return '';
  if(k==='always')return v==='yes'?'无额外限制':'不开放';
  if(booleans[k])return (v==='no'?'不满足 · ':'')+booleans[k];
  if(k.startsWith('tenet:')||k.startsWith('doctrine:'))return '已选「'+human(k)+'」';
  if(Array.isArray(v)){
   if(k==='trigger_if')return '若'+phrase(v.find(t=>t[0]==='limit')?.[1]||[])+'，则'+phrase(v.filter(t=>t[0]!=='limit'));
   if(k==='OR'||k==='NOR')return (k==='NOR'?'排除':'任选')+'（'+phrase(v,' / ')+'）';
   if(k==='NOT'||k==='NAND')return (k==='NOT'?'不能满足':'不能同时满足')+'（'+phrase(v)+'）';
   const p={'scope:actor.rite':'角色礼仪 · ','scope:actor':'角色 · ','religious_head.culture':'信仰领袖的文化 · '}[k]||'';
   return p+phrase(v)
  }
  if(['has_global_variable','has_variable'].includes(k))return verbs[k];
  return (verbs[k]||'条件')+(op==='!='?'不为':' · ')+human(v)
 }).filter(Boolean).join(join)
}
const gateNames={can_pick:'选择条件',is_shown:'显示条件',can_pick_as_personal_tenet:'个人信条条件'};
function gates(v){
 const g=E(v.gates);if(v.grp&&G[v.grp].lock.length)g.push(['group',G[v.grp].lock]);
 return g.map(([key,nodes])=>{
 const lines=uniq(nodes.map(x=>phrase([x])));
 return lines.length?'<h4>'+(gateNames[key]||'创建时的教义组条件')+'</h4><ul>'+lines.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':''
 }).join('')
}
function priceRows(nodes,where=''){
 const lines=[];
 for(const [k,v]of nodes){
  if(['if','else_if','else'].includes(k)){
   const cond=k==='else'?'其他情况':phrase(v.find(t=>t[0]==='limit')?.[1]||[]);
   lines.push(...priceRows(v,[where,cond].filter(Boolean).join(' · ')))
  }else if(k!=='limit'){
   let x=db.nums[v]??v;
   lines.push([where||'基础',k==='value'?x+' 虔诚':k==='multiply'?'× '+x:k==='divide'?'÷ '+x:k==='ceiling'?'向上取整':'四舍五入'])
  }
 }
 return lines
}
function costRows(v){return priceRows(v.cost).map(([n,x])=>label(esc(n),esc(x))).join('')}
function baseCost(a){
 const vals=uniq(priceRows(a.cost).map(x=>x[1]).filter(v=>v.includes('虔诚')).map(v=>Number.parseFloat(v)).filter(v=>isFinite(v)));
 return vals.length?Math.min(...vals)+(vals.length>1?'–'+Math.max(...vals):'')+' 虔诚':'未单列'
}
function conflicts(k){
 const v=T[k]||D[k];return uniq([...v.conf,...Object.keys({...T,...D}).filter(t=>(T[t]||D[t]).conf.includes(k))]).filter(t=>t!==k)
}
function source(a){return fold('游戏文件与数据依据','<div class="src">'+[a.src,a.grp?G[a.grp]?.src:''].filter(Boolean).map(esc).join('<br>')+'</div>')}
function deep(k){
 const x=extras.includes(k.replace(/^tenet_/,''))?k.slice(6):k.startsWith('doctrine_monasticism_')?'monastic':'';
 return x?'<button class="wide" data-special="'+x+'">打开专项解析与试算　↗</button>':''
}
function rulePane(c,k){
 const v=db[c][k],ten=c==='T',cf=conflicts(k),related=refs(c,k),dark=effects(v,false,true)+effects(v,true,true);
 const branch=ten?block('个人信条',effects(v,true)+params(v,true),'个人采用时'):''; 
 const extrasInfo=fold('游戏隐藏的修正',dark)+(v.duration?'':fold('附加规则与参数',special(v)));
 const core=block(ten?'核心信条效果':'教义效果',effects(v)+params(v)+peacePane(v)+(!ten?special(v):''),ten?'礼仪采用时':'')+branch;
 const other=ten?null:Object.keys(D).filter(x=>D[x].grp===v.grp&&x!==k);
 const variants=v.names.filter(Boolean);
 const history=ten?Object.keys(F).filter(f=>state.F[f].rules[k]):[];
 return cols(
   deep(k)+core+provision.html(k)+block('美德与罪恶',traits(v))+block('选择与限制',gates(v)+
   (cf.length?'<h4>明确互斥 · 含反向限制</h4>'+linkset('T',cf.filter(t=>T[t]))+linkset('D',cf.filter(t=>D[t])):''))+
   (ten?extrasInfo:fold('游戏隐藏的修正',dark))+
   fold('历史背景',v.histText?'<p>'+esc(v.histText)+'</p>':''),
   contextBox(c,k)+block('规则摘要',label('基础花费',baseCost(v))+(v.div!==''?label(ten?'分歧倍率':'分歧值',(ten?'× ':'')+esc(v.div)):'')+(ten?'':label('教义组',esc(G[v.grp].n)))+label('礼仪配置引用',related.length+' 套')+
    fold('基础花费与变动条件',costRows(v))+(variants.length?fold('其他名称',hint(variants.map(esc).join(' · '))):''))+
    (!ten?block('同组教义',other.map(x=>card('D',x,D[x].desc.slice(0,30))).join('')):'')+
    block(ten?'采用该信条的礼仪':'采用该教义的礼仪',referenceList(related),dates[year])+
    (history.length?fold('信仰的信条地位 · '+history.length,history.map(f=>card('F',f,statusName[state.F[f].rules[k]])).join('')):'')
 )
}
function referenceList(ar){
 const display=k=>card('L',k,F[state.L[k].faith].n+' · '+(L[k].hist?'历史模板':state.L[k].enabled?'礼仪配置':'未启用'));
 return ar.length?ar.slice(0,6).map(display).join('')+fold('其余 '+Math.max(0,ar.length-6)+' 套礼仪',ar.slice(6).map(display).join('')):hint('当前开局配置未直接采用。')
}
function indexWords(c,k){
 const a=db[c][k],m=lookup(c,k);
 const parts=[a.n,k,a.desc,types[c],a.products||'',a.duration||''];
 if(c==='T'||c==='D')parts.push(...a.names,a.grp?G[a.grp].n:'',...V(a.params).flat().flat(),...V(a.fx).flat().map(t=>t[0]),...a.traits.flat().map(t=>t[0]));
 if(c==='F'||c==='L'){
  parts.push(...m.ten.map(x=>T[x].n),...m.docs.map(x=>D[x].n),R[m.relig].n);
  if(c==='F')parts.push(...[...a.sites,...a.great].map(x=>S[x].n),...m.rites.map(x=>L[x].n));else parts.push(F[m.faith].n)
 }
 if(c==='R')parts.push(a.family,...a.traits.flat().map(t=>t[0]));
 return parts.join(' ').toLowerCase()
}
function rebuild(){
 resolve();searchIdx=Object.fromEntries(items.map(x=>[x,indexWords(cat(x),part(x))]))
}

const matches=(c,k,s)=>{
 const a=db[c][k],m=lookup(c,k);
 if(c==='T')return (!filter||filter==='base'&&!a.dlc||filter===a.dlc)&&(!filter2||filter2==='personal'&&(a.fx.personal_tenet_modifier||a.params.personal_tenet_parameters)||filter2==='core'&&refs(c,k).length||filter2==='deep'&&deep(k));
 if(c==='D')return (!filter||a.category===filter)&&(!filter2||a.grp===filter2);
 if(c==='R')return !filter||a.familyId===filter;
 return (!filter||m.relig===filter)&&(!filter2||c==='L'&&m.faith===filter2||c==='F'&&filter2==='history'&&a.hist||c==='F'&&filter2==='multi'&&m.rites.length>1)
};
function renderFilters(){
 const c=cat(id),options=(table,def)=>Object.fromEntries(E(table).filter(([k,a])=>!def||def(k,a)).map(([k,a])=>[k,a.n]));
 const sel=(i,t,entries,chosen)=>'<select id="'+i+'" aria-label="'+t+'">'+opt('',t,chosen)+E(entries).map(([k,v])=>opt(k,v,chosen)).join('')+'</select>';
 let out='';
 if(q)out=sel('area','全部分类',types,scope);
 else if(c==='T')out=sel('cat','全部来源',{base:'无信条扩展锁',...db.dlc},filter)+sel('sub','全部信条',{personal:'个人效果',core:'已被礼仪采用',deep:'有专项解析'},filter2);
 else if(c==='D')out=sel('cat','全部类别',Object.fromEntries(E(G).map(([k,v])=>[D[Object.keys(D).find(j=>D[j].grp===k)]?.category,v.cat]).filter(x=>x[0])),filter)+sel('sub','全部教义组',options(G,k=>V(D).some(v=>v.grp===k&&(!filter||v.category===filter))),filter2);
 else if(c==='R')out=sel('cat','全部宗教组',Y,filter);
 else out=sel('cat','全部宗教',options(R),filter)+(c==='F'?sel('sub','全部信仰',{multi:'多个礼仪',history:'历史信仰'},filter2):sel('sub','全部信仰',options(F,(k,a)=>!filter||a.parent===filter),filter2));
 $('filter').innerHTML='<div class="filterrow">'+out+'</div>'+contextControls()
}
function results(){
 const c=cat(id),term=q.toLowerCase().trim();
 let all=term?items.filter(x=>(scope==='all'||!scope||cat(x)===scope)&&term.split(/\s+/).every(t=>searchIdx[x].includes(t))):rowIds[c].filter(x=>matches(c,part(x)));
 const rank=x=>name(x)===term?-12:obj(x)?.names?.includes(term)?-10:name(x).includes(term)?-5:0;
 const featured=['F/catholic','F/orthodox','F/sunni','R/christianity_religion','R/islam_religion','L/roman_rite','L/byzantine_rite','T/tenet_pacifism','T/tenet_communal_identity','T/tenet_mendicant_preachers','T/tenet_armed_pilgrimages','D/special_doctrine_nothing_of_the_slain','D/doctrine_monasticism_encouraged','D/doctrine_monogamy'];
 const priority=x=>featured.includes(x)?featured.indexOf(x):100;
 all.sort((x,y)=>rank(x)-rank(y)||priority(x)-priority(y)||name(x).localeCompare(name(y),'zh-CN'));
 $('catalog').textContent=term?'搜索结果':types[c]+'目录';$('count').textContent=all.length+' 项';
 $('list').innerHTML=all.map(x=>{
  const b=cat(x),k=part(x),v=obj(x);
  return '<a class="item kind'+b+' '+(x===id?'picked':'')+'" href="#'+x+'" '+(x===id?'aria-current="page"':'')+'>'+img(v)+'<span><b>'+esc(v.n)+'</b><small>'+esc((term?types[b]+' · ':'')+brief(b,k))+'</small></span><i>›</i></a>'
 }).join('')||hint('没有匹配的条目。请换个关键词或重置筛选。')
}
function scrollList(){
 const row=$('list').querySelector('.picked');if(row){if(innerWidth<=820){$('list').scrollLeft=row.offsetLeft-$('list').offsetLeft;return}const a=row.getBoundingClientRect(),b=$('list').getBoundingClientRect();if(a.top<b.top||a.bottom>b.bottom)$('list').scrollTop+=a.top-b.top-75}
}
function redraw(){
 const c=cat(id),k=part(id),a=obj(id);
 $('tabs').innerHTML=E(types).map(([t,n])=>'<button data-tab="'+t+'" class="'+(c===t?'on':'')+'">'+n+'<small>'+rowIds[t].length+'</small></button>').join('');
 $('bread').innerHTML=pathFor(c,k)+'<i>›</i><strong data-tip="'+id+'">'+esc(a.n)+'</strong>';
 $('packtitle').textContent='扩展包 '+packs.size+'/4';
 $('pair').textContent=pin?'对比 · '+name(pin):'条目对比';
 $('year').value=year;
 $('detail').innerHTML=hero(c,k)+(c==='R'?religionPane(k):'FL'.includes(c)?faithPane(c,k):rulePane(c,k))+source(a);
 document.title=a.n+' · '+types[c]+' · CK3 图鉴';
 renderFilters();results();if(!q)scrollList();
}
function resetFilters(){filter='';filter2='';q='';$('search').value='';scope='all'}
function go(x,via=''){
 if(!obj(x))return;
 if(id!==x){if(cat(id)==='L')originRite=part(id);if(cat(id)==='F'&&state.F[part(id)]?.main)originRite=state.F[part(id)].main;if(via&&L[via]&&'TD'.includes(cat(x)))originRite=via;history.pushState({id:x,originRite},'','#'+x)}
 if(cat(id)!==cat(x)){filter=filter2='';if(!q)scope='all'}
 id=x;group='核心教义';redraw();window.scrollTo(0,0);
 if(innerWidth<=820)$('detail').scrollIntoView({block:'start'})
}
function modal(t,h,mode=''){
 $('dlgTitle').textContent=t;$('inside').innerHTML=h;$('panel').className=mode;
 if(!$('panel').open)$('panel').showModal();$('inside').scrollTop=0
}
function compare(){
 const c=cat(id);if(!pin||cat(pin)!==c)pin=id;
 if(!peek||cat(peek)!==c||peek===pin)peek=id!==pin?id:rowIds[c].find(x=>x!==pin&&(c!=='D'||obj(x).grp===obj(pin).grp))||rowIds[c].find(x=>x!==pin);
 const opts=(v,tag)=>'<select id="'+tag+'" aria-label="对比条目">'+rowIds[c].map(x=>opt(x,title(c,part(x)),v)).join('')+'</select>';
 const a=part(pin),b=part(peek),A=obj(pin),B=obj(peek),m=lookup(c,a),n=lookup(c,b);
 const row=(t,x,y,cl='')=>'<tr class="'+cl+'"><th>'+esc(t)+'</th><td>'+(x||'—')+'</td><td>'+(y||'—')+'</td></tr>';
 let rows=row('条目',opts(pin,'left'),opts(peek,'right'))+row('分类',esc(brief(c,a)),esc(brief(c,b)));
 if('FLR'.includes(c)){
  const defs=x=>Object.fromEntries(R[x].d.map(i=>[D[i].grp,i]));
  const x=m?m.values:defs(a),y=n?n.values:defs(b);
  if(m)rows+=row('核心信条',linkset('T',m.ten),linkset('T',n.ten));
  else rows+=row('信仰',linkset('F',faiths(a)),linkset('F',faiths(b)));
  if(c==='F')rows+=row('显赫圣地',...[A,B].map(o=>o.great.map(i=>'<span tabindex="0" data-tip="S/'+i+'">'+esc(S[i].n)+'</span>').join('、')));
  const gs=uniq([...Object.keys(x),...Object.keys(y)]).sort((u,v)=>Number(x[u]===y[u])-Number(x[v]===y[v]));
  rows+=gs.map(g=>row(G[g].n,route('D',x[g],D[x[g]]?.n),route('D',y[g],D[y[g]]?.n),x[g]!==y[g]?'diff':'equal')).join('')
 }else{
  const role=(x,p)=>effects(x,p)+params(x,p);
  rows+=row('试算 · '+L[originRite].n,(estimate(A).cost??'—')+' 虔诚',(estimate(B).cost??'—')+' 虔诚','diff')+row('基础花费',baseCost(A),baseCost(B))+row(c==='T'?'核心效果':'教义效果',role(A,false)+special(A),role(B,false)+special(B));
  if(c==='T')rows+=row('个人效果',role(A,true),role(B,true));
  rows+=row('特质',traits(A),traits(B))+row('条件',gates(A),gates(B))
 }
 modal(types[c]+'对比','<div class="cmpBar"><span>'+dates[year]+'　'+('FLR'.includes(c)?'金色行表示教义不同':'同一开局与扩展包设置')+'</span><button id="unpin">清空对比</button></div><table class="cmp"><tbody>'+rows+'</tbody></table>');
 $('pair').textContent='对比 · '+name(pin)
}
function specialPage(x){
 modal(x==='calc'?'改信试算 · 专项场景':x==='compare'?'信条专项对比':'信条专项解析','<iframe title="原版六信条试算"></iframe>','special');
 const frame=$('inside').querySelector('iframe');
 frame.onload=()=>{atlasTips.bind(frame.contentDocument,frame);frame.contentWindow.postMessage({open:x},'*')};frame.srcdoc=readLegacy()
}
$('packset').innerHTML='<b>按拥有的扩展包试算</b>'+E(db.dlc).map(([k,v])=>'<label><input checked type="checkbox" value="'+k+'">'+esc(v)+'</label>').join('')+'<small>默认为全部启用。开关仅影响图鉴。</small>';
$('search').oninput=e=>{q=e.target.value.trim();scope='all';renderFilters();results();$('list').scrollTop=0};
$('search').onkeydown=e=>{if(e.key==='Enter')$('list').querySelector('a')?.click()};
$('clear').onclick=$('searchClear').onclick=()=>{resetFilters();renderFilters();results();scrollList()};
$('year').onchange=e=>{year=e.target.value;rebuild();redraw()};
$('filter').onchange=e=>{if(e.target.id==='baseline'){originRite=e.target.value;redraw();return}if(e.target.id==='accepted'){cannibal=e.target.checked;redraw();return}if(e.target.id==='cat'){filter=e.target.value;filter2=''}else if(e.target.id==='sub')filter2=e.target.value;else scope=e.target.value;renderFilters();results();$('list').scrollTop=0};
$('packset').onchange=e=>{if(e.target.checked)packs.add(e.target.value);else packs.delete(e.target.value);rebuild();redraw()};
$('inside').onchange=e=>{if(e.target.id==='left')pin=e.target.value;else if(e.target.id==='right')peek=e.target.value;else return;compare()};
$('close').onclick=()=>$('panel').close();
$('panel').onclose=()=>$('inside').replaceChildren();
$('help').onclick=()=>modal('数据说明',`<div class="help"><h3>本机游戏 · Build ${db.build}</h3><p>按原版定义收录 49 个宗教、104 个信仰、152 套礼仪、97 个信条与 142 项教义。含历史模板、事件礼仪与隐藏规则，数量表示资料覆盖，不等于当局可选数量。</p><h3>关系与日期</h3><p>信仰隶属宗教，礼仪隶属信仰。历史文件按日期覆盖归属、启用、主礼仪与核心组合。礼仪直接指定的教义优先，宗教提供基础，信仰补充尚未指定的组。定义冲突会另列。信条地位来自开局历史，受扩展包影响。配置引用数包含历史与暂未启用的模板。</p><h3>悬浮提示</h3><p>鼠标停在条目、旗面、教义或圣地上即可查看。移入浮窗，再指向金色文字、信条或特质可继续查看。按 Esc 逐层关闭。触屏长按查看，轻点仍打开条目。</p><p>信条地位按当前信仰、礼仪或试算基准推算。特质显示单个来源的灵性满足，角色与多个来源合并后的结果由当局决定。领袖人选、热情、偏离度和流行度等实时信息需要存档。</p><h3>效果与试算</h3><p>点击修正名的箭头可以反查。基础成本和规则按定义列出，最终花费还取决于角色与改革过程。未读取存档，也未推演事件或完整的可改革资格。图标取自本机原版，个别条目沿用组别图标或所属信仰图标。</p><p>信条、教义页的试算基准可以在目录下方修改。列出虔诚成本不表示已符合选择条件，部分条件涉及当局角色或事件。</p><p>专项解析和改信试算保留六信条首稿的独立参数，请在该页单独调整宗教和条件。关闭后返回当前条目。</p><button data-special="compare">打开原有信条对比</button></div>`);
document.addEventListener('click',e=>{
 if(!e.target.closest('#packs'))$('packs').open=false;
 const a=e.target.closest('a[href^="#"]'),el=e.target.closest('button');
 if(a){e.preventDefault();const via=a.closest('.ckTip')?.dataset.rite;if($('panel').open)$('panel').close();go(a.hash.slice(1),via);return}
 if(!el)return;
 const z=el.dataset;
 if(z.tab){resetFilters();go(key(z.tab,hot[z.tab]));if(innerWidth<=820)$('rail').scrollIntoView();return}
 if(z.group){const y=el.getBoundingClientRect().top;group=z.group;redraw();const active=$('detail').querySelector('.switch .on');if(active)scrollBy(0,active.getBoundingClientRect().top-y);return}
 if(z.find){$('panel').close();$('search').value=z.find;$('search').dispatchEvent(new Event('input'));$('search').focus();$('rail').scrollIntoView({block:'nearest'});return}
 if(z.special){specialPage(z.special);return}
 if(z.pin!==undefined){
  if(pin===id)pin='';else if(pin&&cat(pin)===cat(id)){peek=id;compare();return}else pin=id;
  redraw();return
 }
 if(el.id==='pair')compare();
 if(el.id==='unpin'){pin=peek='';$('panel').close();redraw()}
});
window.onpopstate=()=>{if($('panel').open)$('panel').close();originRite=history.state?.originRite||'roman_rite';id=obj(location.hash.slice(1))?location.hash.slice(1):'F/catholic';resetFilters();redraw()};
// Faith-view tooltips. Data comes from tip_export.py, presentation from the local GUI.
const atlasTips=(()=>{
 const info=tipTable;
 const {traits,sites,concepts,terms,mult}=info;
 const trigger='a[href^="#"],[data-tip],[data-trait],[data-id],[data-action="group"],select#left,select#right,select#baseline';
 const stack=[];
 let openTimer,leaveTimer,pressTimer,candidate,hold,ignoreClick,serial=0;
 for(const n of ['tooltip_bg','tooltip_frame'])document.documentElement.style.setProperty('--'+n,'url('+art[n]+')');
 const token=(code,text,cls='')=>'<span data-tip="'+esc(code)+'" tabindex="0" class="ttToken '+cls+'">'+text+'</span>';
 const concept=(k,t)=>concepts[k]?token('C/'+k,esc(t||concepts[k].n)):esc(t||'');
 const groupTitle=t=>'<div class="ttGroup">'+t+'</div>';
 const note=s=>s?'<div class="ttNote">'+s+'</div>':'';
 const flavor=(s,plain=false)=>s?'<div class="'+(plain?'ttProse':'ttFlavor')+'">'+esc(s)+'</div>':'';
 const sign=(v)=>v>0?'+'+v:String(v);
 const line=(k,v,cl='')=>'<div class="ttRow"><span>'+k+'</span><b class="'+cl+'">'+v+'</b></div>';
 const baseEffect=(rows=[])=>rows.filter(r=>!r[4]).map(([n,x,k,rev])=>{
  const a=parseFloat(x)*(rev?-1:1);
  return line(esc(n),esc(x),a>0?'green':a<0?'red':'')
 }).join('');
 const bullet=s=>s?'<div class="ttBullet">'+s+'</div>':'';
 // Only game-facing parameter descriptions go in the hover. Internal switches remain in the full entry.
 function rich(s,k){
  const chunks=s===terms[k]?info.spans[k]:null;
  const highlight=x=>esc(x).replace(/([+\-‑−][0-9.]+%?)/g,'<b>$1</b>');
  return chunks?chunks.map(([tag,text])=>tag.startsWith('@')?img({art:tag.slice(1)},'ttInline'+(tag==='@piety'?' ttPiety':tag==='@./tax_types'?' ttRelTax':'')):tag?concept(tag,text):highlight(text)).join(''):highlight(s)
 }
 function benefits(v,personal=false){
  const mods=E(v.fx).filter(([k])=>(k==='personal_tenet_modifier')===personal).map(([k,r])=>{
   const msg=baseEffect(r);return msg?(personal?'':groupTitle(labels[k]))+msg:''
  }).join('');
  const text=uniq((v.params[personal?'personal_tenet_parameters':'parameters']||[]).map(([k])=>terms[k]&&rich(terms[k],k)));
  const extra=!personal&&v.sp.length?'<div class="ttRules">'+special(v)+'</div>':'';
  return mods+(text.length?'<div class="ttBullets">'+text.map(bullet).join('')+'</div>':'')+extra
 }
 function basis(ref){
  const c=cat(ref),k=part(ref);
  const rite=c==='L'?k:c==='F'?state.F[k].main:c==='R'||!ref?'':originRite;
  const f=c==='F'?k:state.L[rite]?.faith;
  return {rite,f,r:state.L[rite],faith:state.F[f],relig:c==='R'?k:state.F[f]?.relig}
 }
 function standing(k,ctx){
  if(T[k].dlc&&!packs.has(T[k].dlc))return 'off';
  if((ctx.r||ctx.faith)?.ten.includes(k))return 'core';
  if(ctx.faith?.ten.includes(k))return 'permitted';
  return ctx.faith?.rules[k]||''
 }
 function reading(c,k,ctx){
  const status=c==='T'?standing(k,ctx):'';
  const factor=status==='core'?mult.CORE_TENET:status==='permitted'?mult.PERMITTED_TENET:1;
  return {status,factor,unit:status==='core'?'核心':status==='permitted'?'允许':c==='R'?'宗教':c==='D'?'教义':'基础'}
 }
 function traitColumns(v,c,k,ctx){
  if(c!=='T'&&!v.traits.flat().length)return '';
  const {unit,factor}=reading(c,k,ctx);
  return '<div class="ttTraits">'+[1,0].map(i=>{
   const rows=v.traits[i],what=i?'罪恶':'美德';
   const head='<div class="ttCap">'+img({art:i?'sin':'virtue'},'ttTiny')+concept(i?'sin':'virtue',what)+'</div>';
   return '<div>'+head+(rows.map(([n,s,w])=>{
    const val=(i?-1:1)*Number(w||1)*factor;
    const code='X/'+[n,i,w||1,factor,unit].join('|');
    return token(code,img(traits[n],'ttTrait')+'<span>'+esc(n)+'<b class="'+(i?'red':'green')+'">'+img({art:i?'fulfill02':'fulfill06'},'ttTiny')+sign(val)+'</b></span>','ttT')
   }).join('')||note('该'+types[c]+'不会使任何特质成为'+what))+'</div>'
  }).join('')+'</div>'
 }
 function chips(ts){
  if(!ts.length)return '';
  return '<div class="ttCore">'+ts.map(t=>'<a href="#T/'+t+'" class="ttCoreItem">'+img(T[t],'ttSeal')+'<span>'+esc(T[t].n)+'</span></a>').join('')+'</div>'
 }
 function render(code,ref){
  const c=cat(code),k=part(code),v=obj(code),ctx=basis(ref);
  let head='',sub='',body='',foot='',pic='',action='',scope=ref;
  if(c==='T'||c==='D'){
   head=esc(v.n);pic=img(c==='D'&&info.groupIcons[v.grp]?{art:info.groupIcons[v.grp]}:v,c==='T'?'ttFlag':'ttIcon');
   const personal=benefits(v,true);
   if(c==='T'){
    const s=standing(k,ctx);
    const anchor=ctx.rite?route('L',ctx.rite):ctx.f?route('F',ctx.f):'';
    const named=s==='off'?'扩展包未启用':s?concept(s+'_tenet_status'):'未列地位';
    sub=anchor?anchor+' · '+named:s==='off'?named:'';
    const sf=ctx.faith,rule=sf?.rules[k];
    if(s!=='off'&&sf&&!sf.future&&!sf.ten.includes(k)&&rule){
     const raw=info.div[rule],factor=Number(v.div||1);
     body+=line(concept('rite_divergence','礼仪偏离度')+' · 单项试算',sign(raw*factor)+(factor!==1?'（'+raw+' × '+factor+'）':''),'red')
    }
    if(personal)action=token('P/'+k,'作为个人信条的效果','ttMore');
    foot=concept('tenet');
   }else{
    sub=esc(G[v.grp].n);foot=concept('doctrine');
   }
   if(v.histText)foot+=token('H/'+code,'历史背景');
   body=traitColumns(v,c,k,ctx)+body+benefits(v)+provision.summary(k)+flavor(v.desc);
  }else if(c==='F'||c==='L'){
   scope=code;
   const a=state[c][k],isF=c==='F',f=isF?k:a.faith,m=state.F[f],h=D[a.values.doctrine_head_of_faith];
   head=esc(v.n);pic=img(v,'ttIcon');
   if(isF){
    const un=a.docs.some(d=>d.endsWith('unreformed_faith_doctrine'));
    sub=(un?'未改革的':concept('organized','组织化'))+route('R',a.relig)+'信仰';
   }else sub=route('F',f)+(a.main?'的主流礼仪':'的礼仪');
   if(m.future)body+=note('历史建制于 '+m.future+'，当前展示定义。');
   if(isF&&h)body+=line(concept('head_of_faith'),a.values.doctrine_head_of_faith==='doctrine_no_head'?'无信仰领袖':route('D',a.values.doctrine_head_of_faith,h.n));
   if(isF&&m.head)body+=line('相关头衔',esc(m.head));
   if(!isF&&v.founder)body+=line('创立头衔',esc(v.founder));
   body+=flavor(v.desc);
   if(a.ten.length)body+=groupTitle(isF&&a.main?route('L',a.main)+' · 核心信条':'核心信条')+chips(a.ten);
   body+=note((isF?concept('fervor'):'礼仪'+concept('rite_divergence'))+'、领袖人选与双方态度随存档变化。');
   foot=concept(isF?'faith':'rite');
  }else if(c==='R'){
   scope=code;head=esc(v.n);sub=esc(v.family);pic=img(v,'ttIcon');
   body=traitColumns(v,c,k,ctx)+flavor(v.desc);foot=concept('religion')
  }else if(c==='P'){
   head='作为个人信条的效果';sub=esc(T[k].n);pic=img(T[k],'ttFlag');body=benefits(T[k],true);foot=concept('personal_tenet')
  }else if(c==='H'){
   const a=obj(k);head=esc(a.n);sub='历史背景';body=flavor(a.histText,true)
  }else if(c==='C'){
   head=esc(concepts[k].n);body=flavor(concepts[k].desc,true)
  }else if(c==='X'){
   const [n,i,w,factor,unit]=k.split('|'),a=traits[n];
   if(!a)return null;
   head=esc(n);pic=img(a,'ttIcon');sub=concept('trait');
   if(w){
    sub=unit+' · '+concept(+i?'sin':'virtue');
    body+=line(concept('spiritual_fulfillment')+' · 单项',sign((+i?-1:1)*w*factor),+i?'red':'green');
    body+=note('基础权重 '+w+(+factor!==1?' × '+factor:'')+'。角色合计另计其他来源。')
   }
   if(!w){
    const C=cat(ref),K=part(ref);
    const sources='TDR'.includes(C)?[[C,K]]:[['R',ctx.relig],...(ctx.r||ctx.faith)?.ten?.filter(t=>standing(t,ctx)!=='off').map(t=>['T',t])||[],...((ctx.r||ctx.faith)?.docs||[]).map(d=>['D',d])];
    const details=sources.filter(([c,x])=>db[c]?.[x]).map(([c,x])=>db[c][x].traits.map((ls,j)=>ls.filter(row=>row[0]===n).map(([,scale,weight])=>{
     const {unit,factor}=reading(c,x,ctx);
     return line(route(c,x,db[c][x].n)+' · '+(j?'罪恶':'美德'),sign((j?-1:1)*Number(weight||1)*factor),j?'red':'green')
    }).join('')).join('')).join('');
    if(details)body+=groupTitle(concept('spiritual_fulfillment')+' · 各项来源')+details
   }
   body+=flavor(a.desc);foot=concept('virtue_weight')
  }else if(c==='S'){
   const a=sites[k],major=F[ctx.f]?.great.includes(k);
   head=esc(v.n);sub=esc(uniq([v.county,v.place]).filter(n=>n!==v.n).join(' · '));pic=img(F[ctx.f],'ttIcon');
   const group=(key,t)=>a.fx[key]?groupTitle(t)+baseEffect(a.fx[key]):'';
   body=group('county_holder_character_modifier','同信仰的伯爵领持有者')+group('county_modifier_scaled','伯爵领 · 每点圣物稀有度');
   if(major)body+=group('faith_character_modifier','同信仰者控制时 · 全体信徒')+group('faith_character_modifier_scaled','全体信徒 · 每点圣物稀有度');
   body+=a.p.map(t=>bullet(rich(t))).join('');
   if(a.fx.county_modifier_scaled||major&&a.fx.faith_character_modifier_scaled)body+=note(concept('holy_relic')+'稀有度按品质计 1、2、3、4 点。');
   foot=concept(major?'eminent_holy_site':'holy_site',major?'显赫圣地':'圣地')
  }else if(c==='M'){
   const src=effectsIndex.get(k);if(!src)return null;
   head=esc(src.name);sub='相关条目';body=src.ids.slice(0,8).map(x=>'<div>'+route(cat(x),part(x))+'</div>').join('')+note('点击效果名反查全部 '+src.ids.length+' 个条目。')
  }else return null;
  const h='<div class="ttHead">'+pic+'<div><div class="ttName">'+head+'</div>'+(sub?'<div class="ttSub">'+sub+'</div>':'')+'</div><button type="button" class="ttClose" aria-label="关闭提示">×</button></div>';
  const bottom=action||foot?'<div class="ttFoot">'+action+foot+'</div>':'';
  return {scope,html:h+'<div class="ttBody">'+body+'</div>'+bottom}
 }
 const effectsIndex=new Map();
 for(const [c,table] of [['T',T],['D',D]])for(const [k,v] of E(table))for(const [n,,x] of V(v.fx).flat()){
  if(!effectsIndex.has(x))effectsIndex.set(x,{name:n,ids:[]});
  const a=effectsIndex.get(x).ids;if(!a.includes(key(c,k)))a.push(key(c,k))
 }

 function trim(depth=0){
  clearTimeout(leaveTimer);cancel();
  while(stack.length>depth){
   const t=stack.pop();clearTimeout(t.timer);t.node.remove();t.el.removeAttribute('aria-describedby');t.el.classList.remove('ttSource')
  }
 }
 function cancel(){clearTimeout(openTimer);candidate=null}
 function locateAnchor(el,frame){
  if(el.matches('select#left,select#right'))return el.value;
  if(el.matches('select#baseline'))return 'L/'+el.value;
  if(el.dataset.tip)return el.dataset.tip;
  if(el.hash&&el.hash.startsWith('#'))return el.hash.slice(1);
  if(frame){
   if(el.dataset.trait){
    const match=V(traits).find(t=>t.key===el.dataset.trait);
    return match?'X/'+match.n:''
   }
   const raw=el.dataset.id;
   if(raw==='monastic'||el.dataset.action==='group'){
    const choice=el.dataset.val||frame.contentDocument.querySelector('[data-action="group"][aria-pressed=true]')?.dataset.val||frame.dataset.monastic;
    return D['doctrine_monasticism_'+choice]?'D/doctrine_monasticism_'+choice:''
   }
   if(T['tenet_'+raw])return 'T/tenet_'+raw
  }
  return ''
 }
 function describe(el,frame){
  if(!el)return;
  let code=locateAnchor(el,frame);
  if(!code)return;
  const panel=el.closest('.ckTip'),depth=panel?stack.findIndex(t=>t.node===panel)+1:0;
  const col=el.closest('td')?.cellIndex;
  const ref=depth?stack[depth-1].scope:col?(col===1?pin:peek):frame?'':id;
  if(depth>0&&stack.slice(0,depth).some(t=>t.code===code))return;
  return {code,depth,ref,frame,el}
 }
 function position(t,point){
  const {el,frame,node,depth}=t;
  const W=innerWidth,H=innerHeight,pad=9,gap=6;
  const offset=frame?.getBoundingClientRect();
  let box=el.getBoundingClientRect();
  if(el.getClientRects().length>1&&point)box=[...el.getClientRects()].find(r=>r.top<=point.y&&r.bottom>=point.y)||box;
  const dx=(offset?.left||0)+(frame?.clientLeft||0),dy=(offset?.top||0)+(frame?.clientTop||0);
  let left=box.left+dx,right=box.right+dx,top=box.top+dy,bottom=box.bottom+dy;
  const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
  let w=node.offsetWidth,h=node.offsetHeight;
  const parent=depth?stack[depth-1].node.getBoundingClientRect():null;
  const row=el.closest('.flags,.ttCore');
  if(row&&!frame&&row.children.length>1){
   const first=row.firstElementChild.getBoundingClientRect(),last=row.lastElementChild.getBoundingClientRect();
   const room=Math.floor(Math.max(first.left,W-last.right)-pad-gap);
   if(room>=306&&room<w){
    node.style.width=room+'px';w=node.offsetWidth;h=node.offsetHeight
   }
   if(el===row.firstElementChild&&first.left>=w+pad+gap)right=W;
   else if(W-last.right>=w+pad+gap)right=last.right;
   else if(first.left>=w+pad+gap){left=first.left;right=W}
   else if(!depth&&!t.held){
    const available=Math.max(top-pad-gap,H-pad-gap-bottom);
    if(available>=236){
     left=0;right=W;
     if(h>available){node.style.maxHeight=Math.floor(available)+'px';h=node.offsetHeight}
    }
   }
  }
  if(parent&&parent.left>=w+pad+gap&&W-parent.right<w+gap+pad&&left-parent.left<160){left=parent.left;right=W}

  let x,y;
  if(parent&&parent.right+gap+w<=W-pad&&parent.right-right<100)right=parent.right;
  if(parent&&parent.left-gap-w>=pad&&left-parent.left<100)left=parent.left;
  const px=(point?.x??(left+right)/2)+(!point?0:dx),py=(point?.y??(top+bottom)/2)+(!point?0:dy);
  if(W-pad-right>=w+gap||left-pad>=w+gap){
   x=W-pad-right>=w+gap?right+gap:left-w-gap;
   y=clamp(top-12,pad,H-pad-h)
  }else{
   x=clamp(px-w*.45,pad,W-w-pad);
   const above=top-pad,below=H-pad-bottom;
   if(Math.max(above,below)<h+gap&&W>=700){
    if(px>pad+w+14||W-pad-px>=w+14){
     x=px>pad+w+14?px-w-13:px+13;y=clamp(py-40,pad,H-pad-h)
    }else{
     const placeAbove=py>H/2;
     node.style.maxHeight=Math.max(120,(placeAbove?py:H-py)-pad-13)+'px';
     y=placeAbove?py-node.offsetHeight-12:py+12
    }
   }else y=below>=h+gap||below>=above?bottom+gap:top-gap-h;
   y=clamp(y,pad,H-node.offsetHeight-pad)
  }
  node.style.left=Math.round(x)+'px';node.style.top=Math.round(y)+'px';
  const area=node.querySelector('.ttBody');
  if(area.scrollHeight>area.clientHeight+2)node.classList.add('ttScroll')
 }
 function show(t,point,held=false){
  if(!t.el.isConnected||t.frame&&!t.frame.isConnected||t.depth>stack.length)return;
  if(stack[t.depth]?.el===t.el)return;
  const out=render(t.code,t.ref);if(!out)return;
  trim(t.depth);
  const node=document.createElement('div');
  node.id='ck-tip-'+(++serial);node.className='ckTip'+(held?' ttLocked':'');
  node.setAttribute('role','tooltip');node.dataset.for=t.code;
  const view=basis(out.scope);
  if(view.rite)node.dataset.rite=view.rite;
  node.innerHTML=out.html;
  const root=$('panel').open?$('panel'):document.body;
  root.append(node);
  t.node=node;t.scope=out.scope;t.held=held;
  stack.push(t);position(t,point);
  if(!t.frame)t.el.setAttribute('aria-describedby',node.id);
  t.el.classList.add('ttSource');
  t.timer=setTimeout(()=>node.classList.add('ttLocked'),950);
  node.querySelector('.ttClose').onclick=e=>{e.stopPropagation();trim(t.depth)}
 }
 function near(target){
  if(!target?.closest)return 0;
  const panel=target.closest('.ckTip');
  if(panel)return stack.findIndex(t=>t.node===panel)+1;
  return stack.findIndex(t=>t.el.contains(target))+1
 }
 function enter(e,frame,now=false){
  if(e.pointerType==='touch'||hold)return;
  const el=e.target.closest?.(trigger),d=near(e.target);
  clearTimeout(leaveTimer);
  if(el&&candidate?.el===el)return;
  cancel();
  const t=describe(el,frame);
  if(t&&stack[t.depth]?.el===el){
   if(stack.length>t.depth+1)leaveTimer=setTimeout(()=>trim(t.depth+1),170);
   return
  }
  if(!t){
   if(d>0)stack[d-1].node.classList.add('ttLocked');
   if(stack.length>d)leaveTimer=setTimeout(()=>trim(d),d?190:160);
   return
  }
  const point=now?null:{x:e.clientX,y:e.clientY};
  if(now){show(t,point);return}
  candidate=t;
  openTimer=setTimeout(()=>show(t,point),t.depth||stack[t.depth]?.node.classList.contains('ttLocked')?250:100)
 }
 function bind(doc,frame=null){
  if(frame){
   const css=doc.createElement('style');css.textContent='#tip{display:none!important}';doc.head.append(css);
   frame.dataset.monastic=frame.dataset.monastic||'encouraged';
   doc.addEventListener('pointerover',e=>{e.target.closest('[data-trait][title],[data-id][title]')?.removeAttribute('title')},true);
   doc.addEventListener('click',e=>{const a=e.target.closest('[data-action="group"]');if(a)frame.dataset.monastic=a.dataset.val},true)
  }
  doc.addEventListener('pointerover',e=>enter(e,frame),true);
  doc.addEventListener('pointerout',e=>{
   if(e.pointerType==='touch')return;
   if(!e.relatedTarget){cancel();clearTimeout(leaveTimer);leaveTimer=setTimeout(()=>trim(),190)}
  },true);
  doc.addEventListener('focusin',e=>{
   if(e.target.matches(':focus-visible'))enter(e,frame,true)
  },true);
  doc.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&(candidate||stack.length)){
    e.preventDefault();e.stopImmediatePropagation();trim(Math.max(0,stack.length-1))
   }
  },true);
  doc.addEventListener('pointerdown',e=>{
   ignoreClick=null;
   const t=describe(e.target.closest?.(trigger),frame);
   if(!e.target.closest?.('.ckTip'))trim();
   if(e.pointerType!=='touch'||!t)return;
   const pt={x:e.clientX,y:e.clientY};hold=pt;
   pressTimer=setTimeout(()=>{
    if(hold!==pt)return;
    show(t,pt,true);ignoreClick=t.el
   },430)
  },true);
  function release(){clearTimeout(pressTimer);hold=null}
  doc.addEventListener('pointermove',e=>{if(hold&&Math.hypot(hold.x-e.clientX,hold.y-e.clientY)>9)release()},true);
  doc.addEventListener('pointerup',release,true);doc.addEventListener('pointercancel',release,true);
  doc.addEventListener('contextmenu',e=>{if((hold||ignoreClick)&&e.target.closest?.(trigger))e.preventDefault()},true);
  doc.addEventListener('click',e=>{
   if(ignoreClick&&ignoreClick.contains(e.target)){ignoreClick=null;e.preventDefault();e.stopImmediatePropagation();return}
   ignoreClick=null;
   if(!e.target.closest?.('.ckTip')||e.target.closest('a'))trim()
  },true);
  doc.addEventListener('scroll',e=>{
   const t=e.target.closest?.('.ckTip');
   if(!t)trim();
   else if(t!==stack.at(-1)?.node)trim(near(t))
  },true);
  for(const evt of ['input','change'])doc.addEventListener(evt,()=>trim(),true)
 }
 bind(document);
 window.addEventListener('resize',()=>trim());window.addEventListener('popstate',()=>trim());
 $('panel').addEventListener('close',()=>trim());
 return {bind,render,rich,concept}
})();

if(obj(location.hash.slice(1)))id=location.hash.slice(1);
rebuild();redraw();


$('up').onclick=()=>scrollTo(0,0);
window.addEventListener('scroll',()=>{$('up').hidden=scrollY<Math.min(innerHeight*.65,500)},{passive:true});


}
