import { getOpenAtlas } from '@/lib/open-atlas';
import { handle, json } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req) => {
  const domain = new URL(req.url).searchParams.get('domain');
  return json(await getOpenAtlas(domain));
});
