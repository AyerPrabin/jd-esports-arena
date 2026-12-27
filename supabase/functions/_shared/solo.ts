export async function soloReady(db: any, slug: string) {
  if (!slug.startsWith('JD Solo BR 28 · ')) return true;
  const { data, error } = await db.from('registrations').select('player_id')
    .eq('tournament_slug', slug).in('status', ['approved', 'confirmed']);
  if (error || !data) throw Error('Unable to count solo registrations');
  const held = await db.from('tournament_code_withheld').select('player_id').eq('tournament_slug', slug);
  if (held.error || !held.data) throw Error('Unable to verify eligibility');
  const ids = new Set(data.map((r: any) => r.player_id).filter(Boolean));
  for (const row of held.data) ids.delete(row.player_id);
  return ids.size >= 20;
}

export async function releaseReady(db: any, slug: string) {
  if (!slug.startsWith('JD Solo BR 28 · ')) return true;
  const {data,error}=await db.from('site_content').select('content').eq('key','tournaments').single();
  const t=data?.content?.tournaments?.find((x:any)=>x.name===slug);
  if(error||!t||t.winner||!['upcoming','live'].includes(t.status)) return false;
  const until=Date.parse(t.start)-Date.now();
  return until<=300000 && until>=-3600000 && await soloReady(db,slug);
}
