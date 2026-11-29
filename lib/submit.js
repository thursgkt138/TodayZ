import {createClient} from '@supabase/supabase-js';
const sectors=['AI & Technology','Consumer & Retail','Climate & Energy','Healthcare','Fintech','Industrial & Logistics'];
export function handler(table){return async(req,res)=>{res.setHeader('Cache-Control','no-store');if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});try{const origin=req.headers.origin;if(origin&&origin!==`https://${req.headers.host}`&&origin!==`http://${req.headers.host}`)return res.status(403).json({error:'Invalid origin'});const b=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!b||typeof b!=='object'||JSON.stringify(b).length>24000||b.website||b.consent!==true)return res.status(400).json({error:'Invalid submission'});const field=(k,max=160)=>{if(b[k]==null)return '';if(typeof b[k]!=='string'||b[k].length>max)throw Error('Invalid '+k);return b[k].trim();};const row={full_name:field('full_name',120),email:field('email',254),linkedin_url:field('linkedin_url',500),organisation:field('organisation'),consent:true};if(!row.full_name||!/^\S+@\S+\.\S+$/.test(row.email))throw Error('Enter a valid name and email.');let u;try{u=new URL(row.linkedin_url)}catch{}if(!u||u.protocol!=='https:'||!['linkedin.com','www.linkedin.com'].includes(u.hostname)||!u.pathname.startsWith('/in/'))throw Error('Enter a valid LinkedIn profile URL.');if(table==='research_requests'){Object.assign(row,{client_type:field('client_type'),research_type:field('research_type'),industry:field('industry'),research_brief:field('research_brief',5000),expected_timeline:field('expected_timeline')});if(!row.client_type||!row.research_type||!row.research_brief)throw Error('Complete all required fields.');}else{Object.assign(row,{location:field('location'),experience_level:field('experience_level'),motivation:field('motivation',5000),portfolio_url:field('portfolio_url',500),weekly_availability:field('weekly_availability')});if(!row.motivation||!Array.isArray(b.preferred_sectors)||!b.preferred_sectors.length||!b.preferred_sectors.every(x=>sectors.includes(x)))throw Error('Enter your motivation and select sectors.');row.preferred_sectors=[...new Set(b.preferred_sectors)];
    const expertise = field('expertise', 300);
    const photoUrl = field('photo_url', 2048);
    let photo;
    try { photo = new URL(photoUrl); } catch {}
    if (!expertise || !photo || photo.protocol !== 'https:' || photo.username || photo.password) {
      throw Error('Enter your expertise and a valid HTTPS photo URL.');
    }
    if (b.profile_consent !== true) throw Error('Complete the profile publication consent.');
    Object.assign(row, {
      expertise,
      photo_url: photo.href,
      profile_consent: true,
      approval_status: 'pending'
    });
}const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)return res.status(503).json({error:'Submission service is not configured.'});const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});const {error}=await db.from(table).insert(row);if(error){console.error('Database insert failed',error.code);return res.status(503).json({error:'Unable to save your submission. Please try again later.'});}return res.status(201).json({ok:true});}catch(e){return res.status(400).json({error:e.message?.startsWith('Invalid ')||/^(Enter|Complete)/.test(e.message)?e.message:'Invalid submission.'});}};}
