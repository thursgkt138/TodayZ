import {db} from '../lib/research.js';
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
 if(action==='prospect'){
 const email=s(b.email,254).toLowerCase(),name=s(b.name);
 if(!name||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({error:'Name and valid email required'});
 record=await run(c.from('outreach_prospects').insert({name,email,organisation:s(b.organisation),designation:s(b.designation),category:s(b.category),linkedin_url:s(b.linkedin_url,1000),research:s(b.research,10000)}).select().single());
 }else if(action==='draft'){
 const p=await run(c.from('outreach_prospects').select('*').eq('id',b.prospect_id).single());
 const subject=s(b.subject,250),body=s(b.body,20000);
 if(!subject||!body||p.status==='opted_out')return res.status(400).json({error:'Valid subject, body and eligible prospect required'});
 const blocked=await run(c.from('outreach_suppression').select('email').eq('email',p.email));if(blocked.length)return res.status(400).json({error:'Contact suppressed'});
 record=await run(c.from('outreach_emails').insert({prospect_id:p.id,recipient:p.email,subject,body}).select().single());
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
 await run(c.from('outreach_activity').insert({action,prospect_id:action==='prospect'||action==='suppress'?record.id:record.prospect_id,email_id:action==='draft'||action==='approve'?record.id:null}));
 return res.json({ok:true});
 }catch(e){console.error('Outreach operation failed',e.code||'UNKNOWN');return res.status(500).json({error:'Operation failed. Check configuration or duplicate records.'});}
}
