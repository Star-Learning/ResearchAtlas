import { NextResponse } from 'next/server';
import {
  buildShieldsEndpointJson,
  parseBadgeMetric,
  renderEngagementBadgeSvg,
} from '@/lib/badge';
import { getEngagementTotals } from '@/lib/server/engagement';
import { handle } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req) => {
  const url = new URL(req.url);
  const metric = parseBadgeMetric(url.searchParams.get('metric'));
  const format = url.searchParams.get('format');
  const totals = await getEngagementTotals();

  if (format === 'json') {
    return NextResponse.json(buildShieldsEndpointJson(metric, totals), {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
      },
    });
  }

  const svg = renderEngagementBadgeSvg(metric, totals);
  return new Response(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
      Pragma: 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});
