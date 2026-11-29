import { createClient } from '@supabase/supabase-js';

export default async function analysts(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const profiles = [];
    const pageSize = 250;

    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await db.from('analyst_applications')
        .select('full_name, expertise, photo_url, linkedin_url')
        .eq('approval_status', 'approved')
        .eq('profile_consent', true)
        .not('expertise', 'is', null)
        .not('photo_url', 'is', null)
        .order('full_name')
        .order('linkedin_url')
        .range(offset, offset + pageSize - 1);

      if (error) throw error;
      profiles.push(...data);
      if (data.length < pageSize) break;
    }

    return res.status(200).json({ profiles });
  } catch {
    return res.status(503).json({ error: 'Analyst profiles are temporarily unavailable.' });
  }
}
