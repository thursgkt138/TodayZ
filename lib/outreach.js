import {syncInbox} from './outreach-inbox.js';
import nodemailer from 'nodemailer';
import {db} from '../lib/research.js';
function outreachHtml(body){
 const safe=String(body).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const paragraphs=safe.split(/\r?\n\s*\r?\n/).map(p=>'<p style="margin:0 0 18px;line-height:1.65">'+p.replace(/\r?\n/g,'<br>')+'</p>').join('');
 return '<!doctype html><html lang="en"><body style="margin:0;background:#f5f6f2"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f6f2"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #dce4dc;font-family:Arial,Helvetica,sans-serif;color:#23352c"><tr><td style="background:#183d30;padding:26px 30px;color:#ffffff"><div style="font-size:30px;font-weight:bold;letter-spacing:-1px">TodayZ.</div><div style="font-size:11px;letter-spacing:2px;margin-top:8px">ANALYST AS A SERVICE</div></td></tr><tr><td style="padding:30px;font-size:15px">'+paragraphs+'<p style="margin:24px 0 0"><a href="https://todayz.in" style="color:#183d30;font-weight:bold;text-decoration:underline">Explore TodayZ</a></p></td></tr><tr><td style="border-top:1px solid #dce4dc;padding:20px 30px;font-size:12px;line-height:1.6;color:#52645a">Independent research. Informed perspectives.<br><a href="https://todayz.in" style="color:#183d30">todayz.in</a> &nbsp;·&nbsp; <a href="https://www.linkedin.com/company/todayz/" style="color:#183d30">LinkedIn</a><br>If you prefer not to receive further outreach, simply reply and let us know.</td></tr></table></td></tr></table></body></html>';
}
export default async function(req,res){
 res.setHeader('Cache-Control','no-store');
 try{
 const c=db(),token=(req.headers.authorization||'').match(/^Bearer (.+)$/i)?.[1];
 if(!token||!process.env.ADMIN_USER_ID)return res.status(403).json({error:'Administrator access required'});
 const {data:{user},error}=await c.auth.getUser(token);
 if(error||!user||user.id!==process.env.ADMIN_USER_ID)return res.status(403).json({error:'Administrator access required'});
 const run=async q=>{const {data,error}=await q;if(error)throw error;return data;};
 if(req.method==='GET'){
 const tables=['prospects','emails','replies','followups','activity','suppression','settings'];
 const data=await Promise.all(tables.map(t=>run(c.from('outreach_'+t).select('*').order(t==='settings'?'id':'created_at',{ascending:false}).limit(500))));
 return res.json(Object.fromEntries(tables.map((t,i)=>[t,data[i]])));
 }
 if(req.method!=='POST')return res.status(405).end();
 const b=req.body||{},s=(v,n=500)=>String(v??'').trim().slice(0,n);
 let record,action=b.action;
 if(action==='sync_inbox'){try{return res.json(await syncInbox(c));}catch(e){console.error('Inbox sync failed',e.code||e.name);return res.status(502).json({error:'Inbox sync failed. Check IMAP configuration and server logs.'});}}else if(action==='settings'){
 const limit=Number(b.daily_limit);if(!Number.isInteger(limit)||limit<1||limit>30||typeof b.paused!=='boolean')return res.status(400).json({error:'Invalid settings'});
 await run(c.from('outreach_settings').update({paused:b.paused,daily_limit:limit,updated_at:new Date().toISOString()}).eq('id',1));
 return res.json({ok:true});
 }else if(action==='send'){
 const {SMTP_HOST,SMTP_USER,SMTP_PASSWORD}=process.env;
 if(!SMTP_HOST||!SMTP_PASSWORD||SMTP_USER!=='admin@todayz.in')return res.status(503).json({error:'SMTP configuration missing'});
 const claim=await c.rpc('outreach_claim_send',{p_id:b.id});
 if(claim.error)return res.status(409).json({error:'Sending blocked: check approval, pause, suppression, duplicate and daily limit.'});
 const m=claim.data?.[0];if(!m)return res.status(409).json({error:'No send claim'});
 const transport=nodemailer.createTransport({host:SMTP_HOST,port:465,secure:true,auth:{user:SMTP_USER,pass:SMTP_PASSWORD},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000});
 let info;try{info=await transport.sendMail({from:{name:'TodayZ',address:SMTP_USER},to:m.recipient,subject:m.subject,text:m.body+'\n\nExplore TodayZ: https://todayz.in\nIf you prefer not to receive further outreach, simply reply and let us know.',html:outreachHtml(m.body),messageId:m.message_id});}catch(e){await run(c.from('outreach_emails').update({status:'unknown',error_code:String(e.code||'UNKNOWN').slice(0,40)}).eq('id',m.id));return res.status(502).json({error:'Send outcome uncertain. Do not retry automatically; check mailbox.'});}finally{transport.close();}
 const accepted=info.accepted?.includes(m.recipient);
 await run(c.from('outreach_emails').update({status:accepted?'accepted':'failed',sent_at:accepted?new Date().toISOString():null}).eq('id',m.id));
 if(accepted)await run(c.from('outreach_prospects').update({status:'contacted'}).eq('id',m.prospect_id).in('status',['discovered','researched']));
 await run(c.from('outreach_activity').insert({action:accepted?'smtp_accepted':'smtp_failed',prospect_id:m.prospect_id,email_id:m.id}));
 return res.json({ok:true});
 }else if(action==='prospect'){
 const email=s(b.email,254).toLowerCase(),name=s(b.name);
 if(!name||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({error:'Name and valid email required'});
 record=await run(c.from('outreach_prospects').insert({name,email,organisation:s(b.organisation),designation:s(b.designation),category:s(b.category),linkedin_url:s(b.linkedin_url,1000),research:s(b.research,10000)}).select().single());
 }else if(action==='draft'){
 const p=await run(c.from('outreach_prospects').select('*').eq('id',b.prospect_id).single());
 const subject=s(b.subject,250),body=s(b.body,20000);
 if(!subject||!body||p.status==='opted_out')return res.status(400).json({error:'Valid subject, body and eligible prospect required'});
 const blocked=await run(c.from('outreach_suppression').select('email').eq('email',p.email));if(blocked.length)return res.status(400).json({error:'Contact suppressed'});
 record=await run(c.from('outreach_emails').insert({prospect_id:p.id,recipient:p.email,subject,body}).select().single());
 }else if(action==='edit_draft'){
 const subject=s(b.subject,250),body=s(b.body,20000);
 if(!subject||!body||/[\r\n]/.test(subject))return res.status(400).json({error:'Valid subject and message required'});
 record=await run(c.from('outreach_emails').update({subject,body,status:'draft',approved_at:null}).eq('id',b.id).in('status',['draft','approved']).is('attempted_at',null).select().maybeSingle());
 if(!record)return res.status(409).json({error:'Only unsent drafts or approved emails can be edited. Refresh and try again.'});
 }else if(action==='approve'){
 record=await run(c.from('outreach_emails').update({status:'approved',approved_at:new Date().toISOString()}).eq('id',b.id).eq('status','draft').select().single());
 }else if(action==='reply'){
 const p=await run(c.from('outreach_prospects').select('*').eq('id',b.prospect_id).single());
 if(!s(b.body,20000))return res.status(400).json({error:'Reply text required'});
 record=await run(c.from('outreach_replies').insert({prospect_id:p.id,message_id:'manual-'+crypto.randomUUID(),sender:p.email,subject:s(b.subject,250),body:s(b.body,20000),received_at:new Date().toISOString(),classification:'manual'}).select().single());
 if(p.status!=='opted_out')await run(c.from('outreach_prospects').update({status:'replied'}).eq('id',p.id));
 }else if(action==='followup'){
 const due=new Date(b.due_at);if(!Number.isFinite(due.getTime()))return res.status(400).json({error:'Valid date required'});
 record=await run(c.from('outreach_followups').insert({prospect_id:b.prospect_id,due_at:due.toISOString(),notes:s(b.notes,2000)}).select().single());
 }else if(action==='suppress'){
 const p=await run(c.from('outreach_prospects').select('*').eq('id',b.prospect_id).single());
 await run(c.from('outreach_suppression').upsert({email:p.email,reason:s(b.reason)||'Opt out'}));
 record=await run(c.from('outreach_prospects').update({status:'opted_out'}).eq('id',p.id).select().single());
 }else return res.status(400).json({error:'Unsupported action'});
 await run(c.from('outreach_activity').insert({action,prospect_id:action==='prospect'||action==='suppress'?record.id:record.prospect_id,email_id:action==='draft'||action==='approve'||action==='edit_draft'?record.id:null}));
 return res.json({ok:true});
 }catch(e){console.error('Outreach operation failed',e.code||'UNKNOWN');return res.status(500).json({error:'Operation failed. Check configuration or duplicate records.'});}
}
