import nodemailer from 'nodemailer';
import {db} from '../lib/research.js';

export default async function(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST') return res.status(405).end();
  try {
    const token=(req.headers.authorization||'').match(/^Bearer (.+)$/i)?.[1];
    if(!token||!process.env.ADMIN_USER_ID) return res.status(403).json({error:'Administrator access required'});
    const {data:{user},error}=await db().auth.getUser(token);
    if(error||!user||user.id!==process.env.ADMIN_USER_ID) return res.status(403).json({error:'Administrator access required'});
    const {SMTP_HOST,SMTP_PORT,SMTP_SECURE,SMTP_USER,SMTP_PASSWORD,SMTP_TEST_RECIPIENT}=process.env;
    if(!SMTP_HOST||!SMTP_PASSWORD||SMTP_USER!=='admin@todayz.in'||SMTP_TEST_RECIPIENT!=='thursgkt138@gmail.com'||SMTP_PORT!=='465'||SMTP_SECURE!=='true') return res.status(503).json({error:'SMTP test configuration incomplete or unexpected'});
    const transport=nodemailer.createTransport({host:SMTP_HOST,port:465,secure:true,auth:{user:SMTP_USER,pass:SMTP_PASSWORD},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:12000});
    try {
      const info=await transport.sendMail({from:SMTP_USER,to:SMTP_TEST_RECIPIENT,subject:'TodayZ — SMTP Connection Test',text:'This is a test email to verify the TodayZ outreach system SMTP integration.'});
      return res.json({accepted:info.accepted.includes(SMTP_TEST_RECIPIENT)});
    } finally {transport.close();}
  } catch(e) {
    console.error('SMTP test failed',String(e.code||'UNKNOWN').replace(/[^A-Z0-9_]/gi,'').slice(0,40));
    return res.status(502).json({error:'SMTP test failed. Check server logs and mailbox settings.'});
  }
}
