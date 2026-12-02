export type BadgeMetric = 'visitors' | 'visits' | 'likes';

export interface BadgeCounts {
  visitors: number;
  visits: number;
  likes: number;
}

interface MetricSpec {
  label: string;
  color: string;
  iconColor: string;
  shieldsColor: string;
  iconPath: string;
}

const METRIC_SPECS: Record<BadgeMetric, MetricSpec> = {
  visitors: {
    label: 'Visitors',
    color: '#0284c7',
    iconColor: '#38bdf8',
    shieldsColor: '0284c7',
    // Compact 16x16 Users silhouette
    iconPath:
      'M6 7.2a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8zm4.8-.6a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8zM1.8 12.8c0-2 1.9-3.4 4.2-3.4s4.2 1.4 4.2 3.4v.6H1.8v-.6zm9.2.6v-.6c0-1.1-.4-2-1.1-2.7.3-.1.7-.2 1.1-.2 1.8 0 3.2 1.1 3.2 2.9v.6h-3.2z',
  },
  visits: {
    label: 'Visits',
    color: '#7c3aed',
    iconColor: '#c4b5fd',
    shieldsColor: '7c3aed',
    // Compact 16x16 Eye silhouette
    iconPath:
      'M8 3.2C4.4 3.2 1.5 5.8.6 8c.9 2.2 3.8 4.8 7.4 4.8s6.5-2.6 7.4-4.8C14.5 5.8 11.6 3.2 8 3.2zm0 7.7a2.9 2.9 0 1 1 0-5.8 2.9 2.9 0 0 1 0 5.8zm0-4.6a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z',
  },
  likes: {
    label: 'Likes',
    color: '#e11d48',
    iconColor: '#fda4af',
    shieldsColor: 'e11d48',
    // Compact 16x16 Heart silhouette
    iconPath:
      'M8 13.7l-.9-.8C3.5 9.7 1.2 7.6 1.2 5a3.5 3.5 0 0 1 6.2-2.2L8 3.5l.6-.7A3.5 3.5 0 0 1 14.8 5c0 2.6-2.3 4.7-5.9 7.9l-.9.8z',
  },
};

const numberFmt = new Intl.NumberFormat('en-US');

export function parseBadgeMetric(raw: string | null): BadgeMetric {
  if (raw === 'visits' || raw === 'pageviews' || raw === 'views') return 'visits';
  if (raw === 'likes' || raw === 'like') return 'likes';
  return 'visitors';
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function estimateTextWidth(text: string, charPx: number): number {
  let width = 0;
  for (const ch of text) {
    if (ch === 'i' || ch === 'l' || ch === 'I' || ch === ',' || ch === '.') {
      width += charPx * 0.55;
    } else if (ch === 'W' || ch === 'M') {
      width += charPx * 1.25;
    } else {
      width += charPx;
    }
  }
  return Math.ceil(width);
}

export function buildShieldsEndpointJson(metric: BadgeMetric, counts: BadgeCounts) {
  const spec = METRIC_SPECS[metric];
  const value = Math.max(0, Number(counts[metric]) || 0);
  return {
    schemaVersion: 1,
    label: spec.label,
    message: numberFmt.format(value),
    color: spec.shieldsColor,
  };
}

/**
 * Render a crisp, GitHub-Camo-compatible standalone SVG badge for a live metric.
 * Uses only inline SVG primitives and standard Verdana/DejaVu font stack so it
 * renders identically across GitHub light & dark themes with zero external requests.
 */
export function renderEngagementBadgeSvg(
  metric: BadgeMetric,
  counts: BadgeCounts,
): string {
  const spec = METRIC_SPECS[metric];
  const value = Math.max(0, Number(counts[metric]) || 0);
  const labelText = escapeXml(spec.label);
  const valueText = escapeXml(numberFmt.format(value));

  const height = 28;
  const iconBox = 16;
  const leftPad = 10;
  const iconGap = 6;
  const labelTextWidth = estimateTextWidth(spec.label, 7.6);
  const leftWidth = leftPad + iconBox + iconGap + labelTextWidth + 10;

  const valueTextWidth = estimateTextWidth(valueText, 8.2);
  const rightWidth = Math.max(38, valueTextWidth + 20);
  const totalWidth = leftWidth + rightWidth;

  const labelCenterX = leftPad + iconBox + iconGap + labelTextWidth / 2;
  const valueCenterX = leftWidth + rightWidth / 2;
  const clipId = `r-${metric}`;
  const gradId = `g-${metric}`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${height}" viewBox="0 0 ${totalWidth} ${height}" role="img" aria-label="${labelText}: ${valueText}">`,
    `  <title>${labelText}: ${valueText}</title>`,
    `  <defs>`,
    `    <linearGradient id="${gradId}" x2="0" y2="100%">`,
    `      <stop offset="0" stop-color="#ffffff" stop-opacity="0.14"/>`,
    `      <stop offset="1" stop-color="#000000" stop-opacity="0.16"/>`,
    `    </linearGradient>`,
    `    <clipPath id="${clipId}">`,
    `      <rect width="${totalWidth}" height="${height}" rx="6" fill="#ffffff"/>`,
    `    </clipPath>`,
    `  </defs>`,
    `  <g clip-path="url(#${clipId})">`,
    `    <rect width="${leftWidth}" height="${height}" fill="#0f172a"/>`,
    `    <rect x="${leftWidth}" width="${rightWidth}" height="${height}" fill="${spec.color}"/>`,
    `    <rect width="${totalWidth}" height="${height}" fill="url(#${gradId})"/>`,
    `  </g>`,
    `  <g transform="translate(${leftPad}, 6)" fill="${spec.iconColor}">`,
    `    <path d="${spec.iconPath}"/>`,
    `  </g>`,
    `  <g fill="#ffffff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="12" text-rendering="geometricPrecision">`,
    `    <text x="${labelCenterX}" y="19" fill="#010101" fill-opacity="0.35">${labelText}</text>`,
    `    <text x="${labelCenterX}" y="18" fill="#e2e8f0" font-weight="600">${labelText}</text>`,
    `    <text x="${valueCenterX}" y="19" fill="#010101" fill-opacity="0.35" font-weight="700">${valueText}</text>`,
    `    <text x="${valueCenterX}" y="18" fill="#ffffff" font-weight="700">${valueText}</text>`,
    `  </g>`,
    `</svg>`,
  ].join('\n');
}
