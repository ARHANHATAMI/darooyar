const DAY=864e5;
export function tehranNow(date){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(date).map(x=>[x.type,+x.value]));
  return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute);
}
// اعلان‌هایی که در ۳ دقیقه‌ی اخیر موعدشان رسیده و هنوز فرستاده نشده‌اند
export function due(meds,taken,sent,now){
  const out=[];
  for(const m of meds)for(const off of [-1,0,1]){
    const day=new Date(now+off*DAY).toISOString().slice(0,10);
    if(!m.days.includes(new Date(day+'T12:00Z').getUTCDay()))continue;
    for(const t of m.times){
      if(taken[`${day}|${m.id}|${t}`])continue;
      for(const pre of m.pre?[m.pre,0]:[0]){
        const late=now-(Date.parse(`${day}T${t}Z`)-pre*6e4),key=`${day}|${m.id}|${t}|${pre}`;
        if(late>=0&&late<3*6e4&&!sent[key])out.push({key,title:pre?'وقت دارو نزدیک است':'وقت داروی شماست',body:pre?`${m.name}، ${pre} دقیقه‌ی دیگر`:`${m.name}، ${m.dose}`,tag:key});
      }
    }
  }
  return out;
}
