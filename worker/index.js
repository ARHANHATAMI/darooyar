import webpush from 'web-push';
import {due,tehranNow} from './due.js';
const HOSTS=/(\.push\.apple\.com|fcm\.googleapis\.com|\.push\.services\.mozilla\.com)$/;
async function send(env,sub,msg){
  webpush.setVapidDetails(env.VAPID_SUBJECT,env.VAPID_PUBLIC,env.VAPID_PRIVATE);
  const r=webpush.generateRequestDetails(sub,JSON.stringify(msg),{TTL:600,urgency:'high'});
  return fetch(r.endpoint,{method:r.method,headers:r.headers,body:r.body});
}
export default {
  async fetch(req,env){
    const h={'Access-Control-Allow-Origin':env.ORIGIN};
    const reply=s=>new Response(s===200?'ok':'error',{status:s,headers:h});
    if(req.method!=='POST'||req.headers.get('Origin')!==env.ORIGIN)return reply(403);
    try{
      const text=await req.text();if(text.length>50000)return reply(413);
      const {sub,meds,taken}=JSON.parse(text),url=new URL(sub.endpoint);
      if(url.protocol!=='https:'||!HOSTS.test(url.hostname))return reply(400);
      if(new URL(req.url).pathname==='/test'){const r=await send(env,sub,{title:'آزمایش موفق',body:'اعلان‌ها کار می‌کنند.'});return reply(r.ok?200:502)}
      if(!Array.isArray(meds)||meds.length>50)return reply(400);
      await env.DB.prepare('INSERT INTO users(endpoint,sub,meds,taken) VALUES(?1,?2,?3,?4) ON CONFLICT(endpoint) DO UPDATE SET sub=?2,meds=?3,taken=?4')
        .bind(sub.endpoint,JSON.stringify(sub),JSON.stringify(meds),JSON.stringify(taken||{})).run();
      return reply(200);
    }catch(e){console.error(e);return reply(500)}
  },
  async scheduled(event,env){
    const now=tehranNow(new Date(event.scheduledTime));
    const {results}=await env.DB.prepare('SELECT * FROM users').all();
    for(const u of results){
      try{
        const sent=JSON.parse(u.sent),list=due(JSON.parse(u.meds),JSON.parse(u.taken),sent,now);
        if(!list.length)continue;
        for(const msg of list){
          const r=await send(env,JSON.parse(u.sub),msg);
          if(r.status===404||r.status===410){await env.DB.prepare('DELETE FROM users WHERE endpoint=?').bind(u.endpoint).run();break}
          if(r.ok)sent[msg.key]=now;else console.error('push',r.status,await r.text());
        }
        for(const k in sent)if(sent[k]<now-3*864e5)delete sent[k];
        await env.DB.prepare('UPDATE users SET sent=? WHERE endpoint=?').bind(JSON.stringify(sent),u.endpoint).run();
      }catch(e){console.error(e)}
    }
  }
};
