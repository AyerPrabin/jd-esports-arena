export async function soloReady(db: any, slug: string) {
  if (!slug.startsWith('JD Solo BR 28 · ')) return true;
  const { data, error } = await db.from('registrations').select('player_id')
    .eq('tournament_slug', slug).in('status', ['approved', 'confirmed']);
  if (error || !data) return false;
  const held = await db.from('tournament_code_withheld').select('player_id').eq('tournament_slug', slug);
  if (held.error || !held.data) return false;
  const ids = new Set(data.map((r: any) => r.player_id).filter(Boolean));
  for (const row of held.data) ids.delete(row.player_id);
  return ids.size >= 20;
}
