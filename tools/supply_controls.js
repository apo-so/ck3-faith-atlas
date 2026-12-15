(items)=>{
 const find=s=>document.querySelector('.stock '+s), clean=x=>x.replace(/\s/g,'').replaceAll('-','−');
 const field=(s,v)=>{const t=find(s);if(!t)throw Error('missing '+s);t.value=v;t.dispatchEvent(new Event('change',{bubbles:true}))};
 const res=[];
 for(const r of items){
  let actual='',err=[],ctrl='';
  try{
   const jump=find('[data-rid="'+r.i+'"] button');if(!jump)throw Error('无目标链接');
   jump.click();
   const chk=find('input[data-pro=used]');
   if(chk&&chk.checked!==r.used)chk.click();
   const flags=Array.from(document.querySelectorAll('.stock input[data-pro=flag]')).map(x=>x.value);
   for(const name of flags){
    const el=Array.from(document.querySelectorAll('.stock input[data-pro=flag]')).find(x=>x.value===name);
    if(el.checked!==r.flags.includes(name))el.click()
   }
   const line=()=>find('[data-branch="'+r.i+'"]');
   if(!line()||line().classList.contains('inactive'))throw Error('触发条件没有激活 '+(line()?.textContent||''));
   if(r.size&&!find('[data-pro=size]')?.value.endsWith(' '+r.size))err.push('规模');
   const place=find('[data-pro=building]').value+' '+find('button[data-pro=level][aria-pressed=true]').value;
   if(place!==r.where&&place!==r.where+' 单级')err.push('建筑 '+place);
   let sel=line().querySelector('.steppers select');
   if(sel.options.length!==r.max+1)err.push('份数范围');
   if(Array.from(sel.options).some((s,i)=>s.value!==String(i)))err.push('份数缺项');
   if(!r.hard&&!line().textContent.includes('未写明重复次数'))err.push('缺单份说明');
   if(r.hard&&!line().textContent.includes('上限 '+r.max+' 份'))err.push('未读到上限');
   const check=(n)=>{sel=line().querySelector('select');sel.value=n;sel.dispatchEvent(new Event('change',{bubbles:true}))};
   check(r.max);
   const row=line(),title=clean(row.querySelector('.arow strong').textContent),each=clean(row.querySelector('.stock-val').textContent),full=clean(row.querySelector('.total').textContent);
   actual=title+' '+each+' '+full;
   if(title!==r.good)err.push('商品');
   if(!each.includes('每份'+r.qty+'单位')||!r.each.every(x=>each.includes(clean(x))))err.push('每份');
   if(!full.includes('当前投入'+(r.max*r.qty)+'单位·'+r.max+'份')||!r.full.every(x=>full.includes(clean(x))))err.push('满配');
   if(!row.querySelector('.steppers button:last-child').disabled)err.push('上界');
   check(0);
   ctrl=clean(line().querySelector('.total').textContent);
   if(!line().querySelector('.steppers button:first-child').disabled||!ctrl.includes('当前投入0单位·0份')||/[+−]\\d/.test(ctrl))err.push('零供货');
  }catch(e){err.push(String(e).slice(0,290))}
  res.push({i:r.i,actual,ctrl,errors:err})
 }
 return res
}
