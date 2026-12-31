// Additive Cloudflare Worker module: mount under /api/video-postcards/*.
// FAIL CLOSED: AUTH_SERVICE must validate the real site's session and return {id,role,plan}.
const json = (data,status=200) => new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'}});
const LIMITS = {free:1,premium:5,'premium_plus':7};
async function identity(request,env) {
  if (!env.AUTH_SERVICE) return null;
  const response=await env.AUTH_SERVICE.fetch(new Request('https://auth.internal/session',{headers:{cookie:request.headers.get('cookie')||'',authorization:request.headers.get('authorization')||''}}));
  if (!response.ok) return null;
  const user=await response.json();
  if (!user || typeof user.id!=='string' || !user.id || !['free','premium','premium_plus'].includes(user.plan)) return null;
  return user;
}
function sameOrigin(request){const origin=request.headers.get('origin');return !origin || origin===new URL(request.url).origin;}
function guard(request){return ['POST','PUT','PATCH','DELETE'].includes(request.method) && !sameOrigin(request);}
function cleanText(value,max=100){return typeof value==='string'?value.trim().slice(0,max):'';}
export async function videoPostcardApi(request,env){
 try {
  if (!env.VIDEO_BUCKET || !env.DB) return json({error:'Backend bindings not configured'},503);
  if(guard(request)) return json({error:'Origin mismatch'},403);
  const url=new URL(request.url),path=url.pathname.replace(/^\/api\/video-postcards/,'');
  if(request.method==='GET'&&path==='/templates') {
   const data=await env.DB.prepare('SELECT id,title,category FROM video_templates WHERE active=1 ORDER BY created_at DESC LIMIT 100').all();
   return json({templates:data.results});
  }
  if(request.method==='GET'&&/^\/media\/[a-f0-9-]{36}$/.test(path)) {
   const id=path.split('/').pop();
   const row=await env.DB.prepare('SELECT object_key,mime FROM video_templates WHERE id=? AND active=1').bind(id).first();
   if(!row)return json({error:'Not found'},404);
   const object=await env.VIDEO_BUCKET.get(row.object_key);
   if(!object)return json({error:'Not found'},404);
   return new Response(object.body,{headers:{'content-type':row.mime,'content-length':String(object.size),'cache-control':'public, max-age=300','x-content-type-options':'nosniff','accept-ranges':'none'}});
  }
  const user=await identity(request,env);
  if(!user)return json({error:'Authentication required; configure existing session adapter'},401);
  if(request.method==='GET'&&path==='/allowance') {
   const year=new Date().getUTCFullYear();
   const row=await env.DB.prepare('SELECT used FROM video_usage WHERE member_id=? AND year=?').bind(user.id,year).first();
   const promo=await env.DB.prepare('SELECT COALESCE(SUM(remaining),0) AS n FROM video_promotions WHERE member_id=? AND (expires_at IS NULL OR expires_at>?)').bind(user.id,new Date().toISOString()).first();
   return json({year,plan:user.plan,annualLimit:LIMITS[user.plan],used:row?.used||0,promotionalRemaining:promo?.n||0});
  }
  if(request.method==='POST'&&path==='/redeem') {
   const body=await request.json();
   const id=cleanText(body.templateId,36);
   if(!/^[a-f0-9-]{36}$/.test(id))return json({error:'Invalid template'},400);
   const template=await env.DB.prepare('SELECT id FROM video_templates WHERE id=? AND active=1').bind(id).first();
   if(!template)return json({error:'Template unavailable'},404);
   const year=new Date().getUTCFullYear(), now=new Date().toISOString();
   // Atomic conditional update prevents parallel requests exceeding the allowance.
   await env.DB.prepare('INSERT OR IGNORE INTO video_usage(member_id,year,used) VALUES(?,?,0)').bind(user.id,year).run();
   const result=await env.DB.prepare('UPDATE video_usage SET used=used+1 WHERE member_id=? AND year=? AND used<?').bind(user.id,year,LIMITS[user.plan]).run();
   if(result.meta.changes===0){
     const promos=await env.DB.prepare('UPDATE video_promotions SET remaining=remaining-1 WHERE id=(SELECT id FROM video_promotions WHERE member_id=? AND remaining>0 AND (expires_at IS NULL OR expires_at>?) ORDER BY expires_at LIMIT 1) AND remaining>0').bind(user.id,now).run();
     if(promos.meta.changes===0)return json({error:'Annual allowance exhausted'},409);
   }
   // Credit reservation only: integrate with the existing postcard creation transaction before production.
   return json({reserved:true,templateId:id,warning:'Connect reservation to postcard creation before launch'});
  }
  if(request.method==='POST'&&path==='/admin/upload') {
   if(user.role!=='admin')return json({error:'Admin only'},403);
   const mime=request.headers.get('content-type');
   if(!['video/mp4','video/webm'].includes(mime))return json({error:'MP4 or WebM required'},415);
   const length=Number(request.headers.get('content-length'));
   if(!Number.isFinite(length)||length<1||length>20*1024*1024)return json({error:'File must be 1 byte to 20 MB'},413);
   const title=cleanText(url.searchParams.get('title'),100),category=cleanText(url.searchParams.get('category'),40);
   if(!title)return json({error:'Title required'},400);
   const bytes=await request.arrayBuffer();
   if(bytes.byteLength!==length)return json({error:'Invalid content length'},400);
   const header=new Uint8Array(bytes.slice(0,16));
   const mp4=header.length>=12&&String.fromCharCode(...header.slice(4,8))==='ftyp';
   const webm=header.length>=4&&header[0]===0x1a&&header[1]===0x45&&header[2]===0xdf&&header[3]===0xa3;
   if(!(mime==='video/mp4'?mp4:webm))return json({error:'Video file signature mismatch'},415);
   const id=crypto.randomUUID(),key=`postcard-videos/${id}.${mp4?'mp4':'webm'}`;
   await env.VIDEO_BUCKET.put(key,bytes,{httpMetadata:{contentType:mime}});
   try {await env.DB.prepare('INSERT INTO video_templates(id,title,category,object_key,mime,active,created_at) VALUES(?,?,?,?,?,0,?)').bind(id,title,category,key,mime,new Date().toISOString()).run();}
   catch(e){await env.VIDEO_BUCKET.delete(key);throw e;}
   return json({id,reviewRequired:true,message:'Uploaded privately. Verify duration <=7 seconds and rights before activation.'},201);
  }
  if(request.method==='POST'&&path==='/admin/activate') {
   if(user.role!=='admin')return json({error:'Admin only'},403);
   const body=await request.json();
   if(!/^[a-f0-9-]{36}$/.test(body.id||'')||body.confirmDurationSevenSeconds!==true||body.confirmRights!==true)return json({error:'Verified 7-second duration and rights confirmations required'},400);
   await env.DB.prepare('UPDATE video_templates SET active=1 WHERE id=?').bind(body.id).run();
   return json({activated:true});
  }
  return json({error:'Not found'},404);
 }catch(e){console.error('Video postcards API error',e);return json({error:'Server error'},500);}
}
