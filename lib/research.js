import {createClient} from '@supabase/supabase-js';
import {createHash} from 'node:crypto';
export const db=()=>createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
export const hash=s=>createHash('sha256').update(s).digest('hex');
export const base=()=>process.env.PUBLIC_SITE_URL||'https://www.todayz.in';
export const statuses=['pending','clarification','accepted','in_progress','reviewing','completed','declined'];
export async function notify(row,subject,message){if(!process.env.RESEND_API_KEY||!process.env.RESEARCH_FROM_EMAIL)return 'not_configured';try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.RESEARCH_FROM_EMAIL,to:[row.email],subject,text:message})});return r.ok?'submitted_to_provider':'failed';}catch{return 'failed';}}
