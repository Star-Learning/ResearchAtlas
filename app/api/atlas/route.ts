import { getOpenAtlas } from '@/lib/open-atlas';
import { handle, json } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => json(getOpenAtlas()));
