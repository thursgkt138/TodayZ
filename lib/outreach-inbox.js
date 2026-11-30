import {ImapFlow} from 'imapflow';
import {simpleParser} from 'mailparser';
export async function syncInbox(c){
 const {IMAP_HOST,IMAP_PORT,IMAP_SECURE,SMTP_USER,SMTP_PASSWORD}=process.env;
 if(!IMAP_HOST||IMAP_PORT!=='993'||IMAP_SECURE!=='true'||SMTP_USER!=='admin@todayz.in'||!SMTP_PASSWORD)throw Error('IMAP_CONFIG');
 const run=async q=>{const {data,error}=await q;if(error)throw error;return data;};
 const client=new ImapFlow({host:IMAP_HOST,port:993,secure:true,auth:{user:SMTP_USER,pass:SMTP_PASSWORD},logger:false,connectionTimeout:8000,greetingTimeout:8000,socketTimeout:15000});
 let imported=0,scanned=0;const pending=[];
 try{
 await client.connect();const lock=await client.getMailboxLock('INBOX',{readOnly:true});
 try{
 const ids=await client.search({since:new Date(Date.now()-30*86400000)},{uid:true});
 const batch=(ids||[]).slice(-100);
 if(batch.length)for await(const item of client.fetch(batch,{envelope:true,headers:['in-reply-to','references','auto-submitted'],size:true},{uid:true})){
 scanned++;const sender=item.envelope?.from?.[0]?.address?.toLowerCase(),mid=item.envelope?.messageId;
 if(!sender||!mid||item.size>500000||!item.headers)continue;
 const headers=await simpleParser(item.headers);const refs=[headers.inReplyTo,...(Array.isArray(headers.references)?headers.references:[headers.references])].filter(Boolean);
 if(!refs.length)continue;
 const matches=await run(c.from('outreach_emails').select('id,prospect_id,recipient,message_id').in('message_id',refs).eq('recipient',sender).eq('status','accepted').limit(1));
 if(!matches.length)continue;
 const existing=await run(c.from('outreach_replies').select('id').eq('message_id',mid));if(existing.length)continue;
 // Fetch body after the header iterator finishes, to avoid nested IMAP commands.
 pending.push({uid:item.uid,mid,sender,m:matches[0]});
 }
 for(const p of pending){const item=await client.fetchOne(p.uid,{source:true},{uid:true});if(!item?.source)continue;const mail=await simpleParser(item.source);
 const auto=String(mail.headers.get('auto-submitted')||'no').toLowerCase()!=='no';
 const result=await c.rpc('outreach_import_reply',{p_email_id:p.m.id,p_message_id:p.mid,p_sender:p.sender,p_subject:String(mail.subject||'').slice(0,250),p_body:String(mail.text||'[No plain text body]').slice(0,20000),p_received:(mail.date||new Date()).toISOString(),p_auto:auto});
 if(result.error)throw result.error;if(result.data)imported++;
 }
 }finally{lock.release();}
 return {imported,scanned};
 }finally{try{await client.logout();}catch{client.close();}}
}
