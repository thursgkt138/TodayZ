import { db } from '../lib/research.js';

export default async function milestones(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }

  try {
    const { count, error } = await db()
      .from('research_requests')
      .select('queue_number', { count: 'exact', head: true })
      .eq('milestone_excluded', false);

    if (error || !Number.isSafeInteger(count) || count < 0) {
      throw new Error('Aggregate unavailable');
    }

    return res.status(200).json({ count });
  } catch {
    return res.status(503).json({ error: 'Milestone count unavailable' });
  }
}
