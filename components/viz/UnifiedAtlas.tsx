'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { scaleLinear, range, min, max, group } from 'd3';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronUp,
  Code2,
  Compass,
  Download,
  Eye,
  GitBranch,
  Heart,
  Layers,
  ListFilter,
  MoveHorizontal,
  Quote,
  RotateCcw,
  Search,
  SkipForward,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { EnrichedPaper } from '@/lib/open-atlas';
import { ATLAS_UPDATE_META, getDomainEntry, type AtlasDomainSlug } from '@/lib/domains';
import { useOpenAtlas } from '@/components/layout/open-context';
import {
  colorAt,
  hierarchy,
  paperDirections,
  pretty,
  short,
} from '@/lib/visualization/model';
import { useWidth, ZoomBar } from './shared';
import { DomainSelector } from './DomainSelector';
import { KnowledgeObservatory } from './KnowledgeObservatory';
import { InstitutionAnalytics } from './InstitutionAnalytics';
import { AnimatedNumber, EASE_OUT_EXPO } from '@/components/shared/Motion';
import { useLocale } from '@/components/shared/Language';
import './viz.css';

type TierFilter = 'all' | 'ccf-a' | 'cas-q1' | 'code' | 'seminal';
type LaneMode = 'directions' | 'venues' | 'methods' | 'subdirections';

interface LaneDef {
  id: string;
  name: string;
  color: string;
  badge?: string;
}

interface MarkCluster {
  x: number;
  row: number;
  items: EnrichedPaper[];
  year: number;
}

const arcColors: Record<string, string> = {
  EXTENDS: '#38bdf8',
  IMPROVES: '#34d399',
  CHALLENGES: '#f43f5e',
  ADAPTS_FROM: '#fb923c',
  INSPIRED_BY: '#a78bfa',
  OUTPERFORMS: '#fbbf24',
  COMPARES_WITH: '#eab308',
  BENCHMARKS: '#22d3ee',
  SAME_FAMILY: '#2dd4bf',
  RELATED_TO: '#f472b6',
  CITES: '#64748b',
};

const TOP_VENUE_LANES: { acronym: string; color: string; tier: string }[] = [
  { acronym: 'CVPR', color: '#38bdf8', tier: 'CCF-A' },
  { acronym: 'ICCV', color: '#60a5fa', tier: 'CCF-A' },
  { acronym: 'ECCV', color: '#38bdf8', tier: 'Top Venue' },
  { acronym: 'NeurIPS', color: '#818cf8', tier: 'CCF-A' },
  { acronym: 'ICML', color: '#38bdf8', tier: 'CCF-A' },
  { acronym: 'AAAI', color: '#a78bfa', tier: 'CCF-A' },
  { acronym: 'IJCAI', color: '#c084fc', tier: 'CCF-A' },
  { acronym: 'KDD', color: '#60a5fa', tier: 'CCF-A' },
  { acronym: 'VLDB', color: '#34d399', tier: 'CCF-A' },
  { acronym: 'WWW', color: '#f472b6', tier: 'CCF-A' },
  { acronym: 'ICDE', color: '#fbbf24', tier: 'CCF-A' },
  { acronym: 'SIGMOD', color: '#2dd4bf', tier: 'CCF-A' },
  { acronym: 'ACM MM', color: '#f472b6', tier: 'CCF-A' },
  { acronym: 'ICLR', color: '#38bdf8', tier: 'Top Venue' },
  { acronym: 'TPAMI', color: '#fbbf24', tier: 'CCF-A · Q1' },
  { acronym: 'TKDE', color: '#f59e0b', tier: 'CCF-A · Q1' },
  { acronym: 'IJCV', color: '#f59e0b', tier: 'CCF-A · Q1' },
  { acronym: 'TIP', color: '#fb923c', tier: 'CCF-A · Q1' },
  { acronym: 'JMLR', color: '#fbbf24', tier: 'CCF-A · Q1' },
  { acronym: 'ISPRS JPRS', color: '#2dd4bf', tier: 'CAS Q1' },
  { acronym: 'IEEE TGRS', color: '#14b8a6', tier: 'CAS Q1' },
  { acronym: 'RSE', color: '#34d399', tier: 'CAS Q1' },
  { acronym: 'JAG', color: '#10b981', tier: 'CAS Q1' },
  { acronym: 'IEEE GRSM', color: '#06b6d4', tier: 'CAS Q1' },
  { acronym: 'GISci & RS', color: '#22d3ee', tier: 'CAS Q1' },
  { acronym: 'GSIS', color: '#38bdf8', tier: 'CAS Q1' },
  { acronym: 'TCSVT', color: '#818cf8', tier: 'CAS Q1' },
  { acronym: 'TMM', color: '#f472b6', tier: 'CAS Q1' },
  { acronym: 'IEEE TVCG', color: '#a78bfa', tier: 'CCF-A · Q1' },
  { acronym: 'IEEE TAES', color: '#22d3ee', tier: 'CAS Q1' },
  { acronym: 'COMPAG', color: '#4ade80', tier: 'CAS Q1' },
  { acronym: 'Nature', color: '#fbbf24', tier: 'CAS Q1' },
  { acronym: 'Science', color: '#f59e0b', tier: 'CAS Q1' },
  { acronym: 'Nat. Commun.', color: '#fb923c', tier: 'CAS Q1' },
  { acronym: 'Nat. Mach. Intell.', color: '#fbbf24', tier: 'CAS Q1' },
  { acronym: 'ESSD', color: '#34d399', tier: 'CAS Q1' },
  { acronym: 'JAMES', color: '#38bdf8', tier: 'CAS Q1' },
  { acronym: 'GRL', color: '#60a5fa', tier: 'CAS Q1' },
  { acronym: 'IEEE TITS', color: '#2dd4bf', tier: 'CAS Q1' },
  { acronym: 'IEEE TSG', color: '#14b8a6', tier: 'CAS Q1' },
  { acronym: 'IEEE TII', color: '#06b6d4', tier: 'CAS Q1' },
  { acronym: 'Applied Energy', color: '#34d399', tier: 'CAS Q1' },
  { acronym: 'IJF', color: '#fbbf24', tier: 'CAS Q1' },
  { acronym: 'KBS', color: '#60a5fa', tier: 'CAS Q1' },
  { acronym: 'ESWA', color: '#a78bfa', tier: 'CAS Q1' },
  { acronym: 'InfoSci', color: '#93c5fd', tier: 'CAS Q1' },
  { acronym: 'Neural Netw.', color: '#c084fc', tier: 'CAS Q1' },
  { acronym: 'InfoFusion', color: '#67e8f9', tier: 'CAS Q1' },
  { acronym: 'PR', color: '#93c5fd', tier: 'CAS Q1' },
  { acronym: 'TNNLS', color: '#818cf8', tier: 'CAS Q1' },
  { acronym: 'CIKM', color: '#94a3b8', tier: 'Top Venue' },
];

function wrapText(text: string, limit: number): string[] {
  if (/\p{Script=Han}/u.test(text)) {
    // Tokenize into ASCII words/runs vs individual Han characters so English terms like "Transformer" never split mid-word
    const tokens = text.match(/[A-Za-z0-9+/\-–]+|\s+|./gu) || [];
    const lines: string[] = [];
    let cur = '';
    let curW = 0;
    const maxW = Math.max(8, limit);
    for (const tok of tokens) {
      const w = /[\p{Script=Han}]/u.test(tok) ? 1.85 : tok.length;
      if (tok.trim() === '') {
        if (cur && curW + 0.6 <= maxW) {
          cur += ' ';
          curW += 0.6;
        }
        continue;
      }
      if (cur && curW + w > maxW) {
        lines.push(cur.trim());
        cur = tok;
        curW = w;
      } else {
        cur += tok;
        curW += w;
      }
    }
    if (cur.trim()) lines.push(cur.trim());
    return lines.length ? lines : [text];
  }
  const lines = [''];
  for (const w of text.split(' ')) {
    const i = lines.length - 1;
    if (lines[i] && (lines[i] + ' ' + w).length > limit) lines.push(w);
    else lines[i] = (lines[i] + ' ' + w).trim();
  }
  return lines;
}

function paradigmBucket(
  p: EnrichedPaper,
  domainSlug: AtlasDomainSlug,
): 'p1' | 'p2' | 'p3' | 'p4' {
  const txt = [p.title, p.shortTitle, ...(p.keywords || [])].filter(Boolean).join(' ');
  if (domainSlug === 'time-series-forecasting') {
    if (/foundation model|large time[- ]series|large language|\bllm\b|zero[- ]shot|timesfm|moirai|chronos|moment|timer|time-moe|sundial|visionts|units|one fits all|time-llm/i.test(txt)) {
      return 'p4';
    }
    if (/linear|dlinear|mlp|mixer|timemixer|softs|fourier|frequency|spectral|koopman|mamba|state[- ]space|diffusion|score[- ]based|n[- ]beats|n[- ]hits|cyclenet|fits\b|frets/i.test(txt)) {
      return 'p3';
    }
    if (/transformer|attention|informer|autoformer|fedformer|patchtst|itransformer|crossformer|tft\b|pdformer|staeformer/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'remote-sensing-object-detection') {
    if (/open[- ]vocabulary|open[- ]world|zero[- ]shot|weakly[- ]supervised|point[- ]supervised|semi[- ]supervised|few[- ]shot|h2rbox|point2rbox|sood\b|castdet|lae-dino|\bclip\b|foundation/i.test(txt)) {
      return 'p4';
    }
    if (/detr\b|transformer|mamba|state[- ]space|rgb[- ]infrared|rgb[- ]t\b|multimodal|cross[- ]modal|\bsar\b/i.test(txt)) {
      return 'p3';
    }
    if (/gaussian|wasserstein|kullback|kfiou|equivariant|phase[- ]shift|circular smooth|angle|gwd\b|kld\b|csl\b|redet|psc\b|nwd\b|rfla\b/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'remote-sensing-vlm-foundation-models') {
    if (/multimodal large language|large vision[- ]language|\bmllm\b|\bllm\b|geochat|earthgpt|lhrs-bot|skyeye|earthdial|rsgpt|diffusion|generation|synthesis|metaearth|agent|instruction/i.test(txt)) {
      return 'p4';
    }
    if (/\bclip\b|remoteclip|georsclip|skyclip|satclip|geoclip|vision[- ]language|open[- ]vocabulary|zero[- ]shot/i.test(txt)) {
      return 'p3';
    }
    if (/foundation model|masked autoencoder|masked image|\bmae\b|\bmim\b|self[- ]supervised|contrastive|pre[- ]train|satmae|scale-mae|croma|skysense|dofa|anysat|seco\b|gassl/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'hyperspectral-image-analysis') {
    if (/foundation model|spectralgpt|hypersigma|pre[- ]train|self[- ]supervised|few[- ]shot|cross[- ]scene|domain generalization/i.test(txt)) {
      return 'p4';
    }
    if (/mamba|state[- ]space|unfolding|diffusion|compressive|cassi|lidar|multimodal|fusion/i.test(txt)) {
      return 'p3';
    }
    if (/transformer|spectralformer|attention|\bvit\b|graph|\bgcn\b|\bgnn\b|superpixel/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'remote-sensing-image-restoration-fusion') {
    if (/diffusion|score[- ]based|mamba|state[- ]space|foundation/i.test(txt)) {
      return 'p4';
    }
    if (/transformer|swin|\bvit\b|self[- ]supervised|unsupervised|noise2noise|unfolding|zero[- ]shot|merlin|sar2sar/i.test(txt)) {
      return 'p3';
    }
    if (/gan\b|adversarial|multi[- ]temporal|multi[- ]frame|uncertainty|sar[- ]guided|sar[- ]to[- ]optical|cloud/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'remote-sensing-change-detection') {
    if (/mamba|state[- ]space|\bsam\b|segment anything|foundation|zero[- ]shot|open[- ]vocabulary|vision[- ]language|anychange|\bban\b/i.test(txt)) {
      return 'p4';
    }
    if (/heterogeneous|optical[- ]sar|cross[- ]sensor|semantic change|\bscd\b|damage|3d/i.test(txt)) {
      return 'p3';
    }
    if (/transformer|attention|swin|\bvit\b|\bbit\b|changeformer|stanet/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'remote-sensing-3d-photogrammetry-lidar') {
    if (/gaussian splatting|3dgs\b|nerf\b|neural radiance|novel view|digital twin|neural surface/i.test(txt)) {
      return 'p4';
    }
    if (/3d building|roof|lod[23]|fusion|registration|individual tree|forest/i.test(txt)) {
      return 'p3';
    }
    if (/point cloud|lidar|laser scanning|als\b|mls\b|randla|sensaturban|dales/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'sar-polsar-insar-intelligence') {
    if (/foundation|self[- ]supervised|jepa|few[- ]shot|open[- ]set|sim[- ]to[- ]real|saratr-x|contrastive/i.test(txt)) {
      return 'p4';
    }
    if (/insar|interferometr|phase unwrapping|deformation|subsidence|scattering|physics[- ]guided/i.test(txt)) {
      return 'p3';
    }
    if (/complex[- ]valued|cvnn|polsar|polarimetric|graph|gcn\b|superpixel/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'remote-sensing-geolocalization-scene') {
    if (/contrastive|infonce|hard negative|sample4geo|geoclip|\bclip\b|zero[- ]shot|few[- ]shot|foundation/i.test(txt)) {
      return 'p4';
    }
    if (/transformer|\bvit\b|swin|mamba|cross[- ]modal|text[- ]image/i.test(txt)) {
      return 'p3';
    }
    if (/polar|bev\b|pose|orientation|part|lpn\b|fsra\b|drone|uav|cross[- ]view|geo[- ]?locali/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'satellite-image-time-series-agriculture') {
    if (/foundation|self[- ]supervised|pre[- ]train|masked autoencoder|presto|croma|anysat|sits-bert|sits-former/i.test(txt)) {
      return 'p4';
    }
    if (/sentinel[- ]?1.*sentinel[- ]?2|optical.*sar|yield|boundary|parcel|phenology|spatio[- ]?temporal.*fusion/i.test(txt)) {
      return 'p3';
    }
    if (/transformer|temporal attention|u-tae|l-tae|tsvit|self[- ]attention/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'quantitative-remote-sensing-retrieval') {
    if (/physics[- ]informed|physics[- ]guided|physics[- ]constrained|transformer|\bvit\b|self[- ]supervised|foundation/i.test(txt)) {
      return 'p4';
    }
    if (/gedi|biomass|canopy height|carbon|flux|gpp\b/i.test(txt)) {
      return 'p3';
    }
    if (/land surface temperature|\blst\b|soil moisture|smap|methane|aerosol|pm2\.5|water quality/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'satellite-video-uav-tracking') {
    if (/transformer|\bvit\b|mamba|vision[- ]language|\bsam\b|adaptive|hift\b|tctrack|avtrack/i.test(txt)) {
      return 'p4';
    }
    if (/anti[- ]uav|rgb[- ]t|thermal|night|low[- ]light|multi[- ]drone|collaborative/i.test(txt)) {
      return 'p3';
    }
    if (/satellite video|viso\b|satsot|tracklet|multi[- ]object track|\bmot\b/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (domainSlug === 'weather-ocean-disaster-eo') {
    if (/diffusion|foundation|gencast|prediff|climax|aurora|neuralgcm|aardvark|probabilistic/i.test(txt)) {
      return 'p4';
    }
    if (/global.*weather|pangu|graphcast|fourcastnet|fengwu|fuxi|weatherbench|assimilation/i.test(txt)) {
      return 'p3';
    }
    if (/nowcast|dgmr|nowcastnet|earthformer|sevir|metnet|cyclone|storm|cloud/i.test(txt)) {
      return 'p2';
    }
    return 'p1';
  }
  if (/open[- ]vocabulary|vision[- ]language|referring|zero[- ]shot|\bclip\b/i.test(txt)) return 'p4';
  if (/foundation|masked autoencoder|masked image|\bsam\b|promptable|pre[- ]train|satmae|spectralgpt|ringmo|scale-mae|crossearth/i.test(txt))
    return 'p3';
  if (/transformer|swin|mamba|state space|\bvit\b|attention|setr|segformer|unetformer|\bbit\b/i.test(txt))
    return 'p2';
  return 'p1';
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

async function exportSvg(svg: SVGSVGElement, format: 'svg' | 'png') {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.querySelector('[data-fixed-lane-labels]')?.removeAttribute('transform');
  const blob = new Blob([new XMLSerializer().serializeToString(copy)], {
    type: 'image/svg+xml;charset=utf-8',
  });
  if (format === 'svg') {
    downloadBlob(blob, 'research-atlas-timeline.svg');
    return;
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(2, 8192 / img.naturalWidth, 8192 / img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.floor(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
    if (png) downloadBlob(png, 'research-atlas-timeline.png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function UnifiedAtlas() {
  const { t, term, number: formatNumber } = useLocale();
  const {
    data,
    requestedDirection,
    domainSlug,
    setDomainSlug,
    switchingDomain,
    openPaper,
    engagement,
    toggleLike,
    liking,
  } = useOpenAtlas();
  const domainEntry = getDomainEntry(domainSlug);
  const eraBands = domainEntry.eras;
  const paradigms = domainEntry.paradigms;

  // Global coupled filter state
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState<TierFilter>('all');
  const [venueFilter, setVenueFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [methodFamilyFilter, setMethodFamilyFilter] = useState('');
  const [institutionFilter, setInstitutionFilter] = useState('');
  const [selectedDir, setSelectedDir] = useState('');
  const [bridgeFilter, setBridgeFilter] = useState<[string, string] | null>(null);
  const [hoveredDir, setHoveredDir] = useState('');
  const [showLandscape, setShowLandscape] = useState(true);

  // Timeline interactive state
  const [laneMode, setLaneMode] = useState<LaneMode>('directions');
  const [zoom, setZoom] = useState(1);
  const [showArcs, setShowArcs] = useState(true);
  const [selectedPaperId, setSelectedPaperId] = useState('');
  const [hoveredPaper, setHoveredPaper] = useState<{
    paper: EnrichedPaper;
    x: number;
    y: number;
  } | null>(null);
  const [dirTip, setDirTip] = useState<{
    title: string;
    meta: string;
    desc?: string;
    badge?: string;
    x: number;
    y: number;
  } | null>(null);
  const [activeCluster, setActiveCluster] = useState<{
    laneName: string;
    year: number;
    items: EnrichedPaper[];
  } | null>(null);
  const [briefSort, setBriefSort] = useState<'citations' | 'newest'>('citations');

  const timelineBox = useRef<HTMLDivElement>(null);
  const timelineSvg = useRef<SVGSVGElement>(null);
  const laneLabelsRef = useRef<SVGGElement>(null);
  const dragRef = useRef<{ start: number; scroll: number } | null>(null);
  const viewport = useWidth(timelineBox, 1180);

  // Reset domain-scoped filters whenever the active domain switches
  useEffect(() => {
    setQuery('');
    setTier('all');
    setVenueFilter('');
    setMethodFilter('');
    setMethodFamilyFilter('');
    setInstitutionFilter('');
    setSelectedDir('');
    setBridgeFilter(null);
    setHoveredDir('');
    setSelectedPaperId('');
    setHoveredPaper(null);
    setDirTip(null);
    setActiveCluster(null);
  }, [domainSlug]);

  // Read optional ?direction=... query param on mount or when selected from search
  useEffect(() => {
    const dir =
      requestedDirection?.id ||
      new URLSearchParams(window.location.search).get('direction');
    if (dir && data.directions.some((d) => d.id === dir)) {
      setSelectedDir(dir);
    }
  }, [data.directions, requestedDirection]);

  const tree = useMemo(() => hierarchy(data.directions), [data.directions]);
  const primaryDirs = useMemo(
    () =>
      data.directions
        .filter((d) => !d.parentId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [data.directions],
  );

  // Stage 1 filter: global filters (query, tier, venue, method, methodFamily, institution) — drives Landscape + Timeline + Institutions!
  const baseFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const instAliases = new Set<string>(institutionFilter ? [institutionFilter] : []);
    if (institutionFilter === 'Wuhan University') {
      instAliases.add(
        'State Key Laboratory of Information Engineering in Surveying Mapping and Remote Sensing',
      );
    } else if (institutionFilter === 'Chinese Academy of Sciences') {
      instAliases.add('Aerospace Information Research Institute');
      instAliases.add('University of Chinese Academy of Sciences');
      instAliases.add('Institute of Remote Sensing and Digital Earth');
      instAliases.add('Institute of Geographic Sciences and Natural Resources Research');
      instAliases.add('Institute of Automation');
      instAliases.add('Shanghai Institute of Technical Physics');
    }

    return data.papers.filter((p) => {
      if (tier === 'ccf-a' && !p.isCcfA) return false;
      if (tier === 'cas-q1' && !p.isCasQ1) return false;
      if (tier === 'code' && !p.codeUrl) return false;
      if (tier === 'seminal' && (p.citationCount || 0) < 200) return false;
      if (venueFilter && p.venueAcronym !== venueFilter) return false;
      if (methodFilter && !p.methodIds.includes(methodFilter)) return false;
      if (methodFamilyFilter && p.methodFamily !== methodFamilyFilter) return false;
      if (
        institutionFilter &&
        !(p.institutions || []).some((inst) => instAliases.has(inst.name))
      ) {
        return false;
      }
      if (q) {
        const hay = [
          p.title,
          p.shortTitle,
          p.abstract,
          p.venue,
          p.venueAcronym,
          p.doi,
          ...p.authors,
          ...(p.institutions || []).map((i) => i.name),
          ...(p.keywords || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.papers, query, tier, venueFilter, methodFilter, methodFamilyFilter, institutionFilter]);

  // Direction membership index on baseFiltered (so Landscape orbs reflect current CCF-A / Q1 / Search filter!)
  const dirMatches = useMemo(() => {
    const map = new Map<string, EnrichedPaper[]>();
    for (const p of baseFiltered) {
      for (const id of paperDirections(p, tree)) {
        if (!map.has(id)) map.set(id, []);
        map.get(id)!.push(p);
      }
    }
    return map;
  }, [baseFiltered, tree]);

  // Stage 2 filter: direction focus OR cross-discipline bridge intersection from Landscape → Timeline
  const timelinePapers = useMemo(() => {
    if (bridgeFilter) {
      const [a, b] = bridgeFilter;
      const setA = new Set((dirMatches.get(a) || []).map((p) => p.id));
      const directInter = (dirMatches.get(b) || []).filter((p) => setA.has(p.id));
      if (directInter.length > 0) return directInter;
      // Fallback: papers connected by a cross-direction citation between A and B
      const setB = new Set((dirMatches.get(b) || []).map((p) => p.id));
      const citedIds = new Set<string>();
      for (const r of data.relations) {
        if (
          (setA.has(r.sourcePaperId) && setB.has(r.targetPaperId)) ||
          (setB.has(r.sourcePaperId) && setA.has(r.targetPaperId))
        ) {
          citedIds.add(r.sourcePaperId);
          citedIds.add(r.targetPaperId);
        }
      }
      return baseFiltered.filter((p) => citedIds.has(p.id));
    }
    if (!selectedDir) return baseFiltered;
    return dirMatches.get(selectedDir) || [];
  }, [baseFiltered, selectedDir, bridgeFilter, dirMatches, data.relations]);

  // Interdisciplinary cross-links between the 6 primary directions (shared classification + cross-direction citation flow)
  const { crossLinks, crossCitationLinks } = useMemo(() => {
    const pIds = new Set(primaryDirs.map((d) => d.id));
    const sharedCounts = new Map<string, number>();
    const primaryOfPaper = new Map<string, string[]>();
    for (const p of baseFiltered) {
      const roots = [...paperDirections(p, tree)]
        .filter((id) => pIds.has(id))
        .sort();
      primaryOfPaper.set(p.id, roots);
      for (let i = 0; i < roots.length; i++) {
        for (let j = i + 1; j < roots.length; j++) {
          const k = `${roots[i]}|${roots[j]}`;
          sharedCounts.set(k, (sharedCounts.get(k) || 0) + 1);
        }
      }
    }
    const citeCounts = new Map<string, number>();
    for (const r of data.relations) {
      const sr = primaryOfPaper.get(r.sourcePaperId)?.[0];
      const tr = primaryOfPaper.get(r.targetPaperId)?.[0];
      if (!sr || !tr || sr === tr) continue;
      const k = sr < tr ? `${sr}|${tr}` : `${tr}|${sr}`;
      citeCounts.set(k, (citeCounts.get(k) || 0) + 1);
    }
    const toList = (m: Map<string, number>) =>
      [...m.entries()].map(([k, count]) => {
        const [a, b] = k.split('|');
        return { a, b, count };
      });
    return {
      crossLinks: toList(sharedCounts),
      crossCitationLinks: toList(citeCounts),
    };
  }, [baseFiltered, primaryDirs, tree, data.relations]);

  // Top venue counts in current baseFiltered scope
  const venueStats = useMemo(() => {
    const map = new Map<string, { count: number; isCcfA: boolean; isCasQ1: boolean }>();
    for (const p of baseFiltered) {
      if (!p.venueAcronym) continue;
      const cur = map.get(p.venueAcronym) || {
        count: 0,
        isCcfA: p.isCcfA,
        isCasQ1: p.isCasQ1,
      };
      cur.count++;
      map.set(p.venueAcronym, cur);
    }
    return [...map.entries()].sort((a, b) => b[1].count - a[1].count);
  }, [baseFiltered]);

  // Paradigm evolution mini-stream data for right briefing panel
  const paradigmStream = useMemo(() => {
    const byYear = new Map<
      number,
      { year: number; p1: number; p2: number; p3: number; p4: number }
    >();
    for (let y = 2015; y <= 2026; y++) {
      byYear.set(y, { year: y, p1: 0, p2: 0, p3: 0, p4: 0 });
    }
    for (const p of timelinePapers) {
      if (!p.publicationYear || !byYear.has(p.publicationYear)) continue;
      byYear.get(p.publicationYear)![paradigmBucket(p, domainSlug)]++;
    }
    return [...byYear.values()];
  }, [timelinePapers, domainSlug]);

  // Build Timeline lanes based on laneMode AND selectedDir coupling!
  const { lanes, laneGroups } = useMemo(() => {
    const defs: LaneDef[] = [];
    const grouped = new Map<string, EnrichedPaper[]>();
    const addTo = (laneId: string, paper: EnrichedPaper) => {
      if (!grouped.has(laneId)) grouped.set(laneId, []);
      grouped.get(laneId)!.push(paper);
    };

    const selectedObj = selectedDir ? tree.byId.get(selectedDir) : null;
    const selectedChildren = selectedDir ? tree.children.get(selectedDir) || [] : [];

    if (laneMode === 'venues') {
      for (const v of TOP_VENUE_LANES) {
        const hits = timelinePapers.filter((p) => p.venueAcronym === v.acronym);
        if (hits.length > 0) {
          defs.push({ id: 'v:' + v.acronym, name: v.acronym, color: v.color, badge: v.tier });
          for (const p of hits) addTo('v:' + v.acronym, p);
        }
      }
      const covered = new Set(TOP_VENUE_LANES.map((v) => v.acronym));
      const others = timelinePapers.filter((p) => !covered.has(p.venueAcronym));
      if (others.length) {
        defs.push({ id: 'v:other', name: 'Other venues', color: '#94a3b8' });
        for (const p of others) addTo('v:other', p);
      }
    } else if (laneMode === 'methods') {
      data.methods.forEach((m, i) => {
        const hits = timelinePapers.filter((p) => p.methodIds.includes(m.id));
        if (hits.length) {
          defs.push({ id: m.id, name: m.name, color: colorAt(i) });
          for (const p of hits) addTo(m.id, p);
        }
      });
    } else if (laneMode === 'subdirections' || (selectedObj && selectedChildren.length > 0)) {
      const targetDirs =
        selectedObj && selectedChildren.length > 0
          ? selectedChildren
          : data.directions.filter((d) => d.parentId);
      targetDirs.forEach((d, i) => {
        const hits = timelinePapers.filter((p) => paperDirections(p, tree).has(d.id));
        if (hits.length) {
          defs.push({ id: d.id, name: d.name, color: colorAt(i, d.color) });
          for (const p of hits) addTo(d.id, p);
        }
      });
    } else {
      const roots = selectedObj ? [selectedObj] : primaryDirs;
      roots.forEach((d, i) => {
        const hits = timelinePapers.filter((p) => paperDirections(p, tree).has(d.id));
        if (hits.length || !selectedObj) {
          defs.push({ id: d.id, name: d.name, color: colorAt(i, d.color) });
          for (const p of hits) addTo(d.id, p);
        }
      });
    }

    // Sort papers inside each lane by year asc, citation desc
    for (const list of grouped.values()) {
      list.sort(
        (a, b) =>
          (a.publicationYear || 0) - (b.publicationYear || 0) ||
          (b.citationCount || 0) - (a.citationCount || 0),
      );
    }

    return { lanes: defs, laneGroups: grouped };
  }, [laneMode, selectedDir, tree, timelinePapers, data.methods, data.directions, primaryDirs]);

  // Compute Timeline geometry & smart density clustering
  const datedPapers = useMemo(
    () => timelinePapers.filter((p) => p.publicationYear != null),
    [timelinePapers],
  );
  const firstYear = min(datedPapers, (p) => p.publicationYear!) ?? 2015;
  const lastYear = max(datedPapers, (p) => p.publicationYear!) ?? 2026;
  const labelWidth = viewport < 640 ? 136 : 186;
  const cardW = 148;
  const rowH = 98;
  const topPad = 86;
  const svgWidth = Math.round(Math.max(960, viewport) * zoom);
  const svgHeight = topPad + Math.max(1, lanes.length) * rowH + 22;

  const xScale = useMemo(
    () => scaleLinear([firstYear, lastYear + 1], [labelWidth + 28, svgWidth - 88]),
    [firstYear, lastYear, labelWidth, svgWidth],
  );

  const paperTimeVal = (p: EnrichedPaper): number => {
    if (p.publicationDate) {
      const ms = Date.parse(p.publicationDate);
      if (Number.isFinite(ms)) {
        const d = new Date(ms);
        const y = d.getUTCFullYear();
        const start = Date.UTC(y, 0, 1);
        return y + (ms - start) / (Date.UTC(y + 1, 0, 1) - start);
      }
    }
    return (p.publicationYear || 2020) + 0.35;
  };

  const timelineLayout = useMemo(() => {
    const minGap = cardW + 8;
    return lanes.map((lane) => {
      const items = (laneGroups.get(lane.id) || []).filter((p) => p.publicationYear != null);
      const marks: MarkCluster[] = [];
      const tracks = [-Infinity, -Infinity];

      // Group same-year dense entries if needed, always placing highest-cited paper as lead!
      const byYear = [...group(items, (p) => p.publicationYear!).entries()].sort(
        (a, b) => a[0] - b[0],
      );

      for (const [year, yearItems] of byYear) {
        const sorted = [...yearItems].sort(
          (a, b) => (b.citationCount || 0) - (a.citationCount || 0),
        );
        for (const paper of sorted) {
          const pos = xScale(paperTimeVal(paper));
          const track =
            tracks[0] + minGap < pos ? 0 : tracks[1] + minGap < pos ? 1 : -1;
          if (track >= 0) {
            marks.push({ x: pos, row: track, items: [paper], year });
            tracks[track] = pos;
          } else {
            // Merge into nearest mark in the same year/track
            const candidate = marks
              .slice()
              .reverse()
              .find((m) => Math.abs(m.x - pos) < minGap * 1.15);
            if (candidate) {
              candidate.items.push(paper);
            } else {
              marks[marks.length - 1]?.items.push(paper);
            }
          }
        }
      }

      return { lane, marks, totalCount: items.length };
    });
  }, [lanes, laneGroups, xScale]);

  // Coordinates map for drawing curved technical & citation lineage arcs across lanes
  const coordsMap = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    timelineLayout.forEach(({ marks }, i) => {
      const y = topPad + i * rowH;
      for (const m of marks) {
        const py = y + (m.row ? 68 : 26);
        for (const p of m.items) {
          if (!map.has(p.id)) map.set(p.id, { x: m.x, y: py });
        }
      }
    });
    return map;
  }, [timelineLayout]);

  const paperById = useMemo(
    () => new Map(data.papers.map((p) => [p.id, p])),
    [data.papers],
  );
  const relationsByPaper = useMemo(() => {
    const map = new Map<string, typeof data.relations>();
    for (const r of data.relations) {
      if (r.sourcePaperId === r.targetPaperId) continue;
      if (!map.has(r.sourcePaperId)) map.set(r.sourcePaperId, []);
      if (!map.has(r.targetPaperId)) map.set(r.targetPaperId, []);
      map.get(r.sourcePaperId)!.push(r);
      map.get(r.targetPaperId)!.push(r);
    }
    return map;
  }, [data.relations]);

  const activeFocusPaperId = hoveredPaper?.paper.id || selectedPaperId;

  const { activeArcs, neighborIds } = useMemo(() => {
    if (!showArcs || !activeFocusPaperId || !coordsMap.has(activeFocusPaperId)) {
      return { activeArcs: [], neighborIds: new Set<string>() };
    }
    const candidates = relationsByPaper.get(activeFocusPaperId) || [];
    const matching = candidates
      .filter(
        (r) =>
          coordsMap.has(r.sourcePaperId) &&
          coordsMap.has(r.targetPaperId) &&
          r.sourcePaperId !== r.targetPaperId,
      )
      .sort((a, b) => {
        const techA = a.relationType !== 'CITES' ? 1 : 0;
        const techB = b.relationType !== 'CITES' ? 1 : 0;
        if (techA !== techB) return techB - techA;
        const otherA =
          a.sourcePaperId === activeFocusPaperId ? a.targetPaperId : a.sourcePaperId;
        const otherB =
          b.sourcePaperId === activeFocusPaperId ? b.targetPaperId : b.sourcePaperId;
        return (
          (paperById.get(otherB)?.citationCount || 0) -
          (paperById.get(otherA)?.citationCount || 0)
        );
      })
      .slice(0, 20);

    const neighbors = new Set<string>();
    const arcs = matching.map((r) => {
      neighbors.add(r.sourcePaperId);
      neighbors.add(r.targetPaperId);
      const a = coordsMap.get(r.sourcePaperId)!;
      const b = coordsMap.get(r.targetPaperId)!;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const lift = Math.min(82, Math.max(24, dist * 0.22));
      const mx = (a.x + b.x) / 2;
      const my = Math.min(a.y, b.y) - lift;
      return {
        id: r.id,
        type: r.relationType,
        color: arcColors[r.relationType] || '#64748b',
        d: `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`,
        isTechnical: r.relationType !== 'CITES',
      };
    });
    return { activeArcs: arcs, neighborIds: neighbors };
  }, [showArcs, activeFocusPaperId, coordsMap, relationsByPaper, paperById]);

  const yearTicks = range(firstYear, lastYear + 1, 1);
  const yearHistogram = useMemo(() => {
    const map = new Map<number, number>();
    for (const p of datedPapers) {
      map.set(p.publicationYear!, (map.get(p.publicationYear!) || 0) + 1);
    }
    return map;
  }, [datedPapers]);
  const maxYearCount = Math.max(1, ...yearHistogram.values());

  // Constellation geometry (6 primary orbs around central hub — overflow-safe, matched to KnowledgeObservatory)
  const cw = 760;
  const ch = 468;
  const cx = cw / 2;
  const cy = ch / 2;
  const orbPlaces = useMemo(
    () =>
      primaryDirs.map((d, i) => {
        const angle = (2 * Math.PI * i) / primaryDirs.length - Math.PI / 2;
        return {
          dir: d,
          angle,
          x: cx + Math.cos(angle) * 242,
          y: cy + Math.sin(angle) * 136,
          color: colorAt(i, d.color),
          papers: dirMatches.get(d.id) || [],
          children: tree.children.get(d.id) || [],
        };
      }),
    [primaryDirs, dirMatches, tree, cx, cy],
  );

  const focusedDirObj = selectedDir ? tree.byId.get(selectedDir) : null;
  const focusedDirPapers = useMemo(() => {
    const list = selectedDir ? dirMatches.get(selectedDir) || [] : timelinePapers;
    return [...list].sort((a, b) =>
      briefSort === 'citations'
        ? (b.citationCount || 0) - (a.citationCount || 0)
        : (b.publicationYear || 0) - (a.publicationYear || 0) ||
          (b.citationCount || 0) - (a.citationCount || 0),
    );
  }, [selectedDir, dirMatches, timelinePapers, briefSort]);

  const ccfACount = useMemo(
    () => timelinePapers.filter((p) => p.isCcfA).length,
    [timelinePapers],
  );
  const casQ1Count = useMemo(
    () => timelinePapers.filter((p) => p.isCasQ1).length,
    [timelinePapers],
  );
  const totalCitations = useMemo(
    () => timelinePapers.reduce((s, p) => s + (p.citationCount || 0), 0),
    [timelinePapers],
  );

  const selectedPaperObj = selectedPaperId
    ? paperById.get(selectedPaperId) || null
    : null;

  const hasFilters = Boolean(
    query ||
      tier !== 'all' ||
      venueFilter ||
      methodFilter ||
      methodFamilyFilter ||
      selectedDir ||
      bridgeFilter ||
      institutionFilter,
  );
  const clearAll = () => {
    setQuery('');
    setTier('all');
    setVenueFilter('');
    setMethodFilter('');
    setMethodFamilyFilter('');
    setInstitutionFilter('');
    setSelectedDir('');
    setBridgeFilter(null);
    setSelectedPaperId('');
    setActiveCluster(null);
  };

  const changeZoom = (factor: number) => {
    const old = timelineBox.current?.scrollLeft || 0;
    const next = Math.min(8, Math.max(1, Math.round(zoom * factor * 100) / 100));
    setZoom(next);
    requestAnimationFrame(() => {
      if (timelineBox.current) {
        timelineBox.current.scrollLeft = Math.max(
          0,
          ((old + viewport / 2) * next) / zoom - viewport / 2,
        );
      }
    });
  };

  const jumpLatest = () => {
    const newest = [...datedPapers].sort(
      (a, b) =>
        (b.publicationYear || 0) - (a.publicationYear || 0) ||
        (b.citationCount || 0) - (a.citationCount || 0),
    )[0];
    if (newest) {
      setSelectedPaperId(newest.id);
      const pos = xScale(paperTimeVal(newest));
      timelineBox.current?.scrollTo({
        left: Math.max(0, pos - viewport / 2),
        behavior: 'smooth',
      });
    }
  };

  const filteredExportHref =
    '/api/export?' +
    new URLSearchParams({
      format: 'bibtex',
      ...(query ? { q: query } : {}),
      ...(selectedDir ? { directionId: selectedDir } : {}),
      ...(methodFilter ? { methodId: methodFilter } : {}),
      ...(venueFilter ? { venue: venueFilter } : {}),
      ...(tier === 'ccf-a' || tier === 'cas-q1' ? { tier } : {}),
    });

  const activeInstCount = useMemo(() => {
    const s = new Set<string>();
    for (const p of timelinePapers) {
      for (const inst of p.institutions || []) s.add(inst.name);
    }
    return s.size;
  }, [timelinePapers]);

  return (
    <div className="unified-atlas">
      {/* Observatory Hero Command Deck: Prominent Domain Selector + Live Telemetry */}
      <section className="atlas-hero-strip atlas-hero-deck">
        <div className="atlas-hero-left">
          <DomainSelector
            activeSlug={domainSlug}
            onSelectDomain={setDomainSlug}
            domainSummaries={data.meta?.domainSummaries}
            switching={switchingDomain}
            paperCount={data.papers.length}
            datasetCount={data.datasets.length}
            benchmarkCount={data.benchmarks.length}
            institutionCount={data.meta?.institutionCount || activeInstCount}
            lastUpdated={data.meta?.lastUpdated || ATLAS_UPDATE_META.lastUpdated}
          />
          <div className="atlas-jump-row" aria-label={t('Jump to section')}>
            <a href="#knowledge-stage" className="atlas-jump-pill">
              <Compass size={12} /> {t('Knowledge graph')}
            </a>
            <a href="#timeline-stage" className="atlas-jump-pill">
              <GitBranch size={12} /> {t('Evolution timeline')}
            </a>
            <a href="#institutions-section" className="atlas-jump-pill">
              <Building2 size={12} /> {t('Institution analytics')}
            </a>

            {engagement && (
              <div className="engage-bar hero-engage-bar" aria-label={t('Community stats')}>
                <span
                  className="engage-stat"
                  data-testid="visitor-count"
                  title={t('Unique visitors (permanently recorded without duplicates)')}
                >
                  <Users size={18} />
                  <span>{t('Visitors')}</span>
                  <b>{formatNumber(engagement.visitors)}</b>
                </span>
                <span
                  className="engage-stat engage-stat-visits"
                  data-testid="visit-count"
                  title={t('Total visits (permanently recorded)')}
                >
                  <Eye size={18} />
                  <span>{t('Visits')}</span>
                  <b>{formatNumber(engagement.visits ?? engagement.visitors)}</b>
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  className={'engage-like-btn ' + (engagement.liked ? 'is-liked' : '')}
                  data-testid="like-button"
                  aria-pressed={engagement.liked}
                  disabled={liking}
                  title={
                    engagement.liked
                      ? t('Click to remove your like (1 per unique visitor)')
                      : t('Like this research atlas (permanently recorded, 1 per visitor)')
                  }
                  onClick={() => void toggleLike()}
                >
                  <Heart
                    size={18}
                    fill={engagement.liked ? 'currentColor' : 'none'}
                  />
                  <span>{engagement.liked ? t('Liked') : t('Like')}</span>
                  <b data-testid="like-count">{formatNumber(engagement.likes)}</b>
                </motion.button>
              </div>
            )}
          </div>
        </div>

        <div className="atlas-kpi-row">
          <div className="atlas-kpi">
            <small>{t('In view')}</small>
            <strong>
              <AnimatedNumber value={timelinePapers.length} format={formatNumber} />
            </strong>
            <span>{t('verified papers')}</span>
          </div>
          <div className="atlas-kpi">
            <small>{t('CCF-A')}</small>
            <strong style={{ color: '#7dd3fc' }}>
              <AnimatedNumber value={ccfACount} format={formatNumber} />
            </strong>
            <span>{domainEntry.venueHighlightCcfA}</span>
          </div>
          <div className="atlas-kpi">
            <small>{t('CAS Q1')}</small>
            <strong style={{ color: '#5eead4' }}>
              <AnimatedNumber value={casQ1Count} format={formatNumber} />
            </strong>
            <span>{domainEntry.venueHighlightCasQ1}</span>
          </div>
          <div className="atlas-kpi">
            <small>{t('Citations & Orgs')}</small>
            <strong style={{ color: '#fcd34d' }}>
              <AnimatedNumber value={totalCitations} format={formatNumber} />
            </strong>
            <span>
              {formatNumber(activeInstCount)} {t('Institutions')} · {formatNumber(data.relations.length)} {t('links')}
            </span>
          </div>
        </div>
      </section>

      {/* Unified Command & Filter Ribbon (Coupled to Landscape + Timeline) */}
      <section className="atlas-filter-ribbon">
        <label className="atlas-search-box">
          <Search size={15} />
          <input
            aria-label={t('Search visualization')}
            placeholder={t(domainEntry.searchPlaceholder)}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label={t('Clear search')}
              onClick={() => setQuery('')}
            >
              <X size={14} />
            </button>
          )}
        </label>

        <div className="tier-pills" role="group" aria-label={t('Filter by tier')}>
          {(
            [
              ['all', 'All'],
              ['ccf-a', 'CCF-A'],
              ['cas-q1', 'CAS Q1'],
              ['code', 'Has code'],
              ['seminal', 'Seminal (200+)'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={'tier-pill ' + (tier === key ? 'active' : '')}
              aria-pressed={tier === key}
              onClick={() => setTier(key)}
            >
              {t(label)}
            </button>
          ))}
        </div>

        <select
          aria-label={t('Venue')}
          value={venueFilter}
          onChange={(e) => setVenueFilter(e.target.value)}
        >
          <option value="">{t('All venues')}</option>
          {venueStats.map(([acronym, info]) => (
            <option key={acronym} value={acronym}>
              {acronym} ({info.count})
            </option>
          ))}
        </select>

        <select
          aria-label={t('Method')}
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
        >
          <option value="">{t('All methods')}</option>
          {data.methods.map((m) => (
            <option key={m.id} value={m.id}>
              {term(m.name)}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button type="button" className="btn" onClick={clearAll}>
            <RotateCcw size={13} />
            {t('Reset')}
          </button>
        )}

        <button
          type="button"
          className="btn"
          style={{ marginLeft: 'auto' }}
          onClick={() => setShowLandscape((v) => !v)}
        >
          {showLandscape ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {showLandscape ? t('Focus timeline') : t('Show landscape')}
        </button>
      </section>

      {/* Active Direction, Bridge, Method Family, or Institution Focus Breadcrumb */}
      {(focusedDirObj || bridgeFilter || methodFamilyFilter || institutionFilter) && (
        <div className="focus-banner">
          <Compass size={15} color="#2dd4bf" />
          <span>
            {focusedDirObj && (
              <>
                {t('Focused on direction:')}{' '}
                <strong>{term(focusedDirObj.name)}</strong>
              </>
            )}
            {bridgeFilter && (
              <>
                {focusedDirObj ? ' · ' : ''}
                {t('Interdisciplinary bridge:')}{' '}
                <strong>
                  {term(tree.byId.get(bridgeFilter[0])?.name || '')} ↔{' '}
                  {term(tree.byId.get(bridgeFilter[1])?.name || '')}
                </strong>
              </>
            )}
            {methodFamilyFilter && (
              <>
                {focusedDirObj || bridgeFilter ? ' · ' : ''}
                {t('Method family:')}{' '}
                <strong>{methodFamilyFilter}</strong>
              </>
            )}
            {institutionFilter && (
              <>
                {focusedDirObj || bridgeFilter || methodFamilyFilter ? ' · ' : ''}
                {t('Focused institution:')}{' '}
                <strong>{term(institutionFilter)}</strong>
              </>
            )}{' '}
            ({formatNumber(timelinePapers.length)} {t('Papers')})
          </span>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 12 }}>
            {bridgeFilter && (
              <button
                type="button"
                className="text-link"
                onClick={() => setBridgeFilter(null)}
              >
                {t('Clear bridge')} ×
              </button>
            )}
            {methodFamilyFilter && (
              <button
                type="button"
                className="text-link"
                onClick={() => setMethodFamilyFilter('')}
              >
                {t('Clear method')} ×
              </button>
            )}
            {institutionFilter && (
              <button
                type="button"
                className="text-link"
                onClick={() => setInstitutionFilter('')}
              >
                {t('Clear institution')} ×
              </button>
            )}
            {focusedDirObj && (
              <button
                type="button"
                className="text-link"
                onClick={() => setSelectedDir('')}
              >
                {t('Back to all directions')} ×
              </button>
            )}
          </div>
        </div>
      )}

      {/* UPPER STAGE: Upgraded Knowledge Graph Observatory + Intelligence Briefing */}
      <AnimatePresence initial={false}>
        {showLandscape && (
          <motion.section
            id="knowledge-stage"
            className="unified-upper-grid"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
          >
            <KnowledgeObservatory
              orbPlaces={orbPlaces}
              crossLinks={crossLinks}
              crossCitationLinks={crossCitationLinks}
              dirMatches={dirMatches}
              baseFiltered={baseFiltered}
              timelinePapers={timelinePapers}
              relations={data.relations}
              datasets={data.datasets}
              directions={data.directions}
              tree={tree}
              selectedDir={selectedDir}
              hoveredDir={hoveredDir}
              selectedPaperId={selectedPaperId}
              bridgeFilter={bridgeFilter}
              methodFamilyFilter={methodFamilyFilter}
              onSelectDir={setSelectedDir}
              onHoverDir={setHoveredDir}
              onSelectBridge={(pair) => {
                setBridgeFilter(pair);
                if (pair) setSelectedDir('');
              }}
              onSelectMethodFamily={setMethodFamilyFilter}
              onSelectInstitution={setInstitutionFilter}
              onSelectPaper={setSelectedPaperId}
              onOpenPaper={openPaper}
              onSwitchDomain={setDomainSlug}
              onTip={setDirTip}
              wrapText={wrapText}
            />

            {/* Right: Live Context Intelligence Briefing Card */}
            <aside className="panel briefing-panel">
              <AnimatePresence mode="wait">
                {focusedDirObj ? (
                  <motion.div
                    key={focusedDirObj.id}
                    className="briefing-inner"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  >
                    <div className="viz-eyebrow">
                      <i style={{ background: focusedDirObj.color || '#38bdf8' }} />
                      {t('DIRECTION BRIEFING')}
                    </div>
                    <h2 style={{ marginTop: 6 }}>{term(focusedDirObj.name)}</h2>
                    {focusedDirObj.description && (
                      <p className="briefing-desc">
                        {term(focusedDirObj.description)}
                      </p>
                    )}

                    {(tree.children.get(focusedDirObj.id) || []).length > 0 && (
                      <div className="briefing-block">
                        <div className="briefing-label">
                          {t('Sub-directions')}
                        </div>
                        <div className="tag-row" style={{ gap: 6 }}>
                          {(tree.children.get(focusedDirObj.id) || []).map((c) => {
                            const cnt = dirMatches.get(c.id)?.length || 0;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                className="briefing-chip"
                                onClick={() => setSelectedDir(c.id)}
                              >
                                {term(c.name)} <b>{cnt}</b>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="briefing-block" style={{ flex: 1 }}>
                      <div className="briefing-head-row">
                        <span className="briefing-label">
                          {t('Key literature')} ({formatNumber(focusedDirPapers.length)})
                        </span>
                        <div className="segments">
                          <button
                            aria-pressed={briefSort === 'citations'}
                            onClick={() => setBriefSort('citations')}
                          >
                            {t('Most cited')}
                          </button>
                          <button
                            aria-pressed={briefSort === 'newest'}
                            onClick={() => setBriefSort('newest')}
                          >
                            {t('Newest')}
                          </button>
                        </div>
                      </div>
                      <div className="briefing-paper-list">
                        {focusedDirPapers.slice(0, 6).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSelectedPaperId(p.id);
                              openPaper(p.id);
                            }}
                          >
                            <div className="briefing-p-title">
                              <strong>{p.shortTitle || p.title}</strong>
                              <span className="briefing-p-meta">
                                {p.publicationYear} · {p.venueAcronym}
                              </span>
                            </div>
                            {typeof p.citationCount === 'number' && (
                              <span className="cite-pill">
                                <Quote size={9} /> {formatNumber(p.citationCount)}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="domain-briefing"
                    className="briefing-inner"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                  >
                    <div className="viz-eyebrow">
                      <Sparkles size={12} /> {t('PARADIGM & VENUE INTELLIGENCE')}
                    </div>

                    <div className="briefing-block">
                      <div className="briefing-label">
                        {t('Paradigm shift (2015–2026)')}
                      </div>
                      <div style={{ height: 112, marginTop: 4 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart
                            data={paradigmStream}
                            margin={{ left: 16, right: 16, top: 8, bottom: 2 }}
                          >
                            <XAxis
                              dataKey="year"
                              axisLine={false}
                              tickLine={false}
                              padding={{ left: 6, right: 6 }}
                              tick={{ fontSize: 10, fill: '#64748b' }}
                              interval={2}
                            />
                            <Tooltip
                              contentStyle={{
                                background: 'rgba(13,21,36,0.95)',
                                border: '1px solid rgba(56,189,248,0.3)',
                                borderRadius: 8,
                                fontSize: 11,
                              }}
                            />
                            <Area
                              stackId="1"
                              type="monotone"
                              dataKey="p1"
                              name={t(paradigms.p1.name)}
                              stroke={paradigms.p1.color}
                              fill={paradigms.p1.color}
                              fillOpacity={0.28}
                              animationDuration={400}
                            />
                            <Area
                              stackId="1"
                              type="monotone"
                              dataKey="p2"
                              name={t(paradigms.p2.name)}
                              stroke={paradigms.p2.color}
                              fill={paradigms.p2.color}
                              fillOpacity={0.34}
                              animationDuration={400}
                            />
                            <Area
                              stackId="1"
                              type="monotone"
                              dataKey="p3"
                              name={t(paradigms.p3.name)}
                              stroke={paradigms.p3.color}
                              fill={paradigms.p3.color}
                              fillOpacity={0.4}
                              animationDuration={400}
                            />
                            <Area
                              stackId="1"
                              type="monotone"
                              dataKey="p4"
                              name={t(paradigms.p4.name)}
                              stroke={paradigms.p4.color}
                              fill={paradigms.p4.color}
                              fillOpacity={0.45}
                              animationDuration={400}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="mini-legend">
                        <span><i style={{ background: paradigms.p1.color }} />{t(paradigms.p1.legend)}</span>
                        <span><i style={{ background: paradigms.p2.color }} />{t(paradigms.p2.legend)}</span>
                        <span><i style={{ background: paradigms.p3.color }} />{t(paradigms.p3.legend)}</span>
                        <span><i style={{ background: paradigms.p4.color }} />{t(paradigms.p4.legend)}</span>
                      </div>
                    </div>

                    <div className="briefing-block">
                      <div className="briefing-label">
                        {t('Top CCF-A & CAS Q1 venues (click to filter)')}
                      </div>
                      <div className="venue-chip-grid">
                        {venueStats.slice(0, 12).map(([acronym, info]) => (
                          <button
                            key={acronym}
                            type="button"
                            className={
                              'briefing-chip ' +
                              (venueFilter === acronym ? 'active' : '')
                            }
                            onClick={() =>
                              setVenueFilter(venueFilter === acronym ? '' : acronym)
                            }
                          >
                            <span>{acronym}</span>
                            <b>{info.count}</b>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="briefing-block">
                      <div className="briefing-head-row">
                        <span className="briefing-label">
                          <Award size={11} style={{ display: 'inline', marginRight: 4 }} />
                          {t('Milestone & seminal works')}
                        </span>
                      </div>
                      <div className="briefing-paper-list">
                        {focusedDirPapers.slice(0, 5).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSelectedPaperId(p.id);
                              openPaper(p.id);
                            }}
                          >
                            <div className="briefing-p-title">
                              <strong>{p.shortTitle || p.title}</strong>
                              <span className="briefing-p-meta">
                                {p.publicationYear} · {p.venueAcronym}
                              </span>
                            </div>
                            {typeof p.citationCount === 'number' && (
                              <span className="cite-pill seminal">
                                <Quote size={9} />{' '}
                                {p.citationCount >= 1000
                                  ? `${(p.citationCount / 1000).toFixed(1)}k`
                                  : formatNumber(p.citationCount)}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </aside>
          </motion.section>
        )}
      </AnimatePresence>

      {/* LOWER MAIN STAGE: Coupled Multi-Lane Evolution Timeline */}
      <section id="timeline-stage" className="atlas-viz viz-timeline" aria-label={t('Timeline explorer')}>
        <div className="viz-controlbar">
          <div className="segments" role="group" aria-label={t('Group by')}>
            {(
              [
                ['directions', 'Research directions'],
                ['venues', 'CCF-A & CAS Q1 venues'],
                ['methods', 'Method families'],
                ['subdirections', 'Sub-directions'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                aria-pressed={laneMode === m}
                onClick={() => {
                  setLaneMode(m);
                  setActiveCluster(null);
                }}
              >
                {t(label)}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={'viz-tool' + (showArcs ? ' is-active' : '')}
            aria-pressed={showArcs}
            onClick={() => setShowArcs((v) => !v)}
          >
            <GitBranch size={14} /> {t('Lineage arcs')}
          </button>

          <div className="viz-controls-end">
            <button
              type="button"
              className="viz-tool"
              disabled={!datedPapers.length}
              onClick={jumpLatest}
            >
              <SkipForward size={14} /> {t('Latest')}
            </button>
            <button
              type="button"
              className="viz-tool"
              disabled={!datedPapers.length}
              onClick={() => timelineSvg.current && void exportSvg(timelineSvg.current, 'svg')}
            >
              <Download size={14} /> SVG
            </button>
            <button
              type="button"
              className="viz-tool"
              disabled={!datedPapers.length}
              onClick={() => timelineSvg.current && void exportSvg(timelineSvg.current, 'png')}
            >
              <Download size={14} /> PNG
            </button>
            <a className="viz-tool" href={filteredExportHref} download>
              <BookOpen size={14} /> BibTeX
            </a>
          </div>
        </div>

        <div className="viz-timeline-wrap">
          <div className="viz-figure-head">
            <div>
              <div className="viz-eyebrow">
                <i /> {t('MULTI-LANE EVOLUTION TIMELINE')}
              </div>
              <strong>
                {firstYear} — {lastYear} ·{' '}
                {t('{count} papers in view', {
                  count: formatNumber(timelinePapers.length),
                })}
              </strong>
            </div>
            <ZoomBar
              plus={() => changeZoom(1.45)}
              minus={() => changeZoom(1 / 1.45)}
              fit={() => {
                setZoom(1);
                timelineBox.current?.scrollTo({ left: 0, behavior: 'smooth' });
              }}
            />
          </div>

          {/* Fixed-height status strip (always mounted -> 0px layout shift on hover!) */}
          <div className={'viz-arc-bar ' + (activeArcs.length > 0 ? 'is-live' : 'is-idle')}>
            <GitBranch size={13} color={activeArcs.length > 0 ? '#38bdf8' : '#64748b'} />
            {activeArcs.length > 0 ? (
              <>
                <span>
                  {t('{count} lineage links highlighted', {
                    count: formatNumber(activeArcs.length),
                  })}
                </span>
                {[...new Set(activeArcs.map((a) => a.type))].map((type) => (
                  <span key={type} className="viz-arc-pill">
                    <i style={{ background: arcColors[type] || '#94a3b8' }} />
                    {t(pretty(type))}
                  </span>
                ))}
                {selectedPaperId && (
                  <button
                    type="button"
                    className="viz-text-action"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => setSelectedPaperId('')}
                  >
                    {t('Clear selection')}
                  </button>
                )}
              </>
            ) : (
              <span className="viz-arc-idle-hint">
                {t(
                  'Hover or click any paper card below to trace cross-lane citation & technical evolution arcs without layout shift.',
                )}
              </span>
            )}
          </div>

          <div
            className="viz-timeline-scroll"
            ref={timelineBox}
            onScroll={(e) =>
              laneLabelsRef.current?.setAttribute(
                'transform',
                `translate(${e.currentTarget.scrollLeft} 0)`,
              )
            }
            onWheel={(e) => {
              if (e.ctrlKey || e.altKey) {
                e.preventDefault();
                changeZoom(e.deltaY < 0 ? 1.2 : 1 / 1.2);
              }
            }}
            onPointerDown={(e) => {
              if (
                (e.target as Element).closest('[role="button"]') ||
                e.pointerType === 'touch'
              )
                return;
              dragRef.current = {
                start: e.clientX,
                scroll: timelineBox.current!.scrollLeft,
              };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (dragRef.current && timelineBox.current) {
                timelineBox.current.scrollLeft =
                  dragRef.current.scroll - (e.clientX - dragRef.current.start);
              }
            }}
            onPointerUp={() => {
              dragRef.current = null;
            }}
            onPointerCancel={() => {
              dragRef.current = null;
            }}
          >
            <svg
              ref={timelineSvg}
              data-testid="timeline-svg"
              aria-label={t('Publication chronology by research lane')}
              width={svgWidth}
              height={svgHeight}
              style={{ display: 'block' }}
              fontFamily="Inter, Arial, Microsoft YaHei, sans-serif"
            >
              <defs>
                {Object.entries(arcColors).map(([type, color]) => (
                  <marker
                    key={type}
                    id={`u-arrow-${type}`}
                    viewBox="0 0 10 10"
                    refX="7"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 1 2 L 8 5 L 1 8 z" fill={color} />
                  </marker>
                ))}
              </defs>
              <rect width={svgWidth} height={svgHeight} fill="#080d18" />

              {/* Paradigm Era Header Bands */}
              {eraBands.map((era) => {
                const x1 = Math.max(labelWidth + 10, xScale(Math.max(firstYear, era.start)));
                const x2 = Math.min(svgWidth - 16, xScale(Math.min(lastYear + 1, era.end)));
                if (x2 - x1 < 75) return null;
                return (
                  <g key={era.label}>
                    <rect
                      x={x1}
                      y={6}
                      width={x2 - x1 - 4}
                      height={18}
                      rx={4}
                      fill={era.color}
                      fillOpacity={0.11}
                      stroke={era.color}
                      strokeOpacity={0.28}
                    />
                    <text
                      x={(x1 + x2) / 2}
                      y={18.5}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontWeight={650}
                      fill={era.color}
                    >
                      {t(era.label)}
                    </text>
                  </g>
                );
              })}

              {/* Year Grid & Histogram */}
              {yearTicks.map((year) => {
                const count = yearHistogram.get(year) || 0;
                const barH = (count / maxYearCount) * 24;
                return (
                  <g key={year}>
                    <line
                      x1={xScale(year)}
                      y1={36}
                      x2={xScale(year)}
                      y2={svgHeight}
                      stroke="#1b2940"
                      strokeDasharray="2 5"
                    />
                    <text
                      x={xScale(year)}
                      y={42}
                      textAnchor="middle"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      fontSize={11}
                      fontWeight={600}
                      fill="#94a3b8"
                    >
                      {year}
                    </text>
                    {count > 0 && (
                      <rect
                        x={xScale(year) - 2}
                        y={76 - barH}
                        width={Math.max(
                          6,
                          Math.min(44, (xScale(year + 1) - xScale(year)) * 0.62),
                        )}
                        height={barH}
                        rx={3}
                        fill="#38bdf8"
                        fillOpacity={0.36}
                        stroke="#38bdf8"
                        strokeOpacity={0.4}
                      >
                        <title>
                          {year} · {formatNumber(count)} {t('Papers')}
                        </title>
                      </rect>
                    )}
                  </g>
                );
              })}

              {/* Swimlanes & Paper Cards */}
              {timelineLayout.map(({ lane, marks }, i) => {
                const y = topPad + i * rowH;
                const isLaneHighlighted = hoveredDir === lane.id || selectedDir === lane.id;
                return (
                  <g key={lane.id} data-lane={lane.id}>
                    <rect
                      x={0}
                      y={y}
                      width={svgWidth}
                      height={rowH}
                      fill={
                        isLaneHighlighted
                          ? '#132844'
                          : i % 2
                            ? '#0d182b'
                            : '#0a1322'
                      }
                      opacity={isLaneHighlighted ? 0.92 : 0.78}
                    />
                    <line x1={0} x2={svgWidth} y1={y} y2={y} stroke="#1a273c" />
                    <line
                      x1={labelWidth + 10}
                      x2={svgWidth - 10}
                      y1={y + rowH / 2}
                      y2={y + rowH / 2}
                      stroke={lane.color}
                      opacity={0.18}
                      strokeDasharray="3 5"
                    />

                    {marks.map((mark, j) => {
                      const lead = mark.items[0];
                      const many = mark.items.length > 1;
                      const isSel = mark.items.some((p) => p.id === activeFocusPaperId);
                      const isNear = mark.items.some((p) => neighborIds.has(p.id));
                      const py = y + (mark.row ? 68 : 26);
                      const px = mark.x;
                      const cites = lead.citationCount || 0;
                      const isSeminal = cites >= 500;
                      const pillW = Math.min(cardW, svgWidth - px + 4);
                      const dotR = many
                        ? 7.2
                        : Math.min(6.4, 3.8 + Math.log10(cites + 10) * 0.62);

                      const handleClick = () => {
                        if (many) {
                          setActiveCluster({
                            laneName: term(lane.name),
                            year: mark.year,
                            items: mark.items,
                          });
                          setSelectedPaperId(lead.id);
                          setHoveredPaper(null);
                        } else {
                          setSelectedPaperId(lead.id);
                          setActiveCluster(null);
                        }
                      };

                      return (
                        <g
                          key={j}
                          className="viz-tl-mark"
                          data-testid="timeline-mark"
                          role="button"
                          tabIndex={0}
                          style={{ cursor: 'pointer' }}
                          aria-label={
                            many
                              ? `${lead.shortTitle || lead.title} +${mark.items.length - 1}`
                              : lead.shortTitle || lead.title
                          }
                          onClick={handleClick}
                          onDoubleClick={() => openPaper(lead.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleClick();
                            }
                          }}
                          onPointerEnter={(e) => {
                            if (e.pointerType !== 'touch') {
                              const rect = e.currentTarget.getBoundingClientRect();
                              const preferRight = rect.right + 12 + 320 < window.innerWidth;
                              setHoveredPaper({
                                paper: lead,
                                x: preferRight ? rect.right + 12 : Math.max(12, rect.left - 322),
                                y: Math.max(70, Math.min(rect.top - 6, window.innerHeight - 190)),
                              });
                            }
                          }}
                          onPointerLeave={() => setHoveredPaper(null)}
                          opacity={
                            activeFocusPaperId && !isSel && !isNear ? 0.34 : 1
                          }
                        >
                          {selectedPaperId &&
                            mark.items.some((p) => p.id === selectedPaperId) && (
                              <rect
                                className="viz-pulse-ring"
                                pointerEvents="none"
                                x={px - 10}
                                y={py - 16}
                                width={pillW + 6}
                                height={44}
                                rx={8}
                                fill="none"
                                stroke={lane.color}
                                strokeWidth={1.6}
                              />
                            )}
                          <rect
                            className="viz-tl-card"
                            x={px - 8}
                            y={py - 13}
                            width={pillW}
                            height={38}
                            rx={7}
                            fill={isSel ? '#163358' : isNear ? '#122642' : '#0f1a2d'}
                            fillOpacity={0.96}
                            stroke={isSel ? '#f8fafc' : lane.color}
                            strokeWidth={isSel ? 1.65 : isNear ? 1.25 : 0.95}
                            strokeOpacity={isSel ? 0.96 : isNear ? 0.88 : 0.3}
                          />
                          {(isSel || isNear) && (
                            <rect
                              x={px - 8}
                              y={py - 13}
                              width={3.5}
                              height={38}
                              rx={2}
                              fill={lane.color}
                              fillOpacity={0.95}
                            />
                          )}
                          {isSeminal && (
                            <circle
                              cx={px}
                              cy={py}
                              r={dotR + 2.8}
                              fill="none"
                              stroke="#fbbf24"
                              strokeOpacity={0.7}
                              strokeWidth={1.15}
                            />
                          )}
                          <circle
                            cx={px}
                            cy={py}
                            r={dotR}
                            fill={lane.color}
                            fillOpacity={many ? 0.25 : 1}
                            stroke={isSel ? '#fff' : lane.color}
                            strokeWidth={isSel ? 1.7 : 1.2}
                          />
                          {many && (
                            <circle cx={px} cy={py} r={2.6} fill={lane.color} />
                          )}
                          {lead.codeUrl && (
                            <circle
                              cx={px - 8 + pillW - 7}
                              cy={py - 6}
                              r={2.4}
                              fill="#2dd4bf"
                            />
                          )}
                          {many && (
                            <g>
                              <rect
                                x={px - 8 + pillW - 30}
                                y={py - 10}
                                width={26}
                                height={14}
                                rx={4}
                                fill={lane.color}
                                fillOpacity={0.22}
                              />
                              <text
                                x={px - 8 + pillW - 17}
                                y={py}
                                textAnchor="middle"
                                fontSize={8.8}
                                fontWeight={700}
                                fill={lane.color}
                              >
                                +{mark.items.length - 1}
                              </text>
                            </g>
                          )}
                          <text
                            x={px + 11}
                            y={py + 2.5}
                            fill={isSel ? '#ffffff' : '#e2edf7'}
                            fontWeight={600}
                            fontSize={11.2}
                          >
                            {short(
                              lead.shortTitle || lead.title,
                              many ? 13 : 18,
                            )}
                          </text>
                          <text
                            x={px + 11}
                            y={py + 16.5}
                            fill="#94a3b8"
                            fontSize={9.3}
                          >
                            {short(
                              [
                                lead.publicationYear,
                                lead.venueAcronym,
                                cites >= 1000
                                  ? `${(cites / 1000).toFixed(1)}k`
                                  : cites > 0
                                    ? String(cites)
                                    : null,
                              ]
                                .filter(Boolean)
                                .join(' · '),
                              23,
                            )}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {/* Animated curved lineage arcs */}
              {activeArcs.length > 0 && (
                <g pointerEvents="none">
                  {activeArcs.map((arc) => (
                    <path
                      key={arc.id}
                      d={arc.d}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth={arc.isTechnical ? 2.2 : 1.3}
                      strokeOpacity={arc.isTechnical ? 0.94 : 0.48}
                      className={arc.isTechnical ? 'viz-arc-flow' : undefined}
                      markerEnd={`url(#u-arrow-${arc.type})`}
                    />
                  ))}
                </g>
              )}

              {/* Sticky left lane column */}
              <g ref={laneLabelsRef} data-fixed-lane-labels="">
                <rect width={labelWidth} height={topPad} fill="#0b1322" />
                <line
                  x1={labelWidth}
                  x2={labelWidth}
                  y1={0}
                  y2={svgHeight}
                  stroke="#1f2f47"
                />
                <text
                  x={16}
                  y={48}
                  fontSize={9.5}
                  fontWeight={700}
                  fill="#64748b"
                  letterSpacing="1.3"
                >
                  {laneMode === 'venues'
                    ? t('CCF-A / CAS Q1')
                    : t('RESEARCH LANES')}
                </text>
                {timelineLayout.map(({ lane, totalCount }, i) => {
                  const y = topPad + i * rowH;
                  const words = wrapText(term(lane.name), viewport < 640 ? 15 : 22);
                  return (
                    <g key={lane.id}>
                      <rect
                        x={0}
                        y={y + 1}
                        width={labelWidth}
                        height={rowH - 1}
                        fill="#0b1322"
                      />
                      <rect
                        x={12}
                        y={y + 18}
                        width={3.5}
                        height={Math.min(50, words.length * 14 + 12)}
                        rx={2}
                        fill={lane.color}
                      />
                      <text
                        x={23}
                        y={y + 28}
                        fill="#e2edf7"
                        fontWeight={600}
                        fontSize={11.8}
                      >
                        {words.slice(0, 3).map((line, k) => (
                          <tspan key={k} x={23} dy={k ? 14 : 0}>
                            {line}
                          </tspan>
                        ))}
                      </text>
                      <text
                        x={23}
                        y={
                          y +
                          Math.min(76, 46 + 14 * (Math.min(3, words.length) - 1))
                        }
                        fill="#7c93aa"
                        fontSize={10}
                      >
                        {formatNumber(totalCount)} {t('Papers')}
                        {lane.badge ? ` · ${lane.badge}` : ''}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          <div className="viz-foot">
            <span>
              <MoveHorizontal size={13} />{' '}
              {t(
                'Drag to pan · Ctrl+Wheel to zoom · Click a card to inspect lineage, double-click for full paper drawer',
              )}
            </span>
            <span>
              {formatNumber(lanes.length)} {t('Lanes')} · {Math.round(zoom * 100)}%
            </span>
          </div>
        </div>

        {/* Selected Paper Spotlight Bar */}
        {selectedPaperObj && (
          <motion.aside
            key={selectedPaperObj.id}
            className="viz-paper-detail"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          >
            <div className="viz-detail-icon">
              <BookOpen size={19} />
            </div>
            <div className="viz-detail-content">
              <div className="viz-eyebrow">
                <i /> {t('Selected publication')}
                {selectedPaperObj.venueTier && (
                  <span
                    className={
                      'tier-badge ' +
                      (selectedPaperObj.isCcfA && selectedPaperObj.isCasQ1
                        ? 'tier-dual'
                        : selectedPaperObj.isCcfA
                          ? 'tier-ccfa'
                          : selectedPaperObj.isCasQ1
                            ? 'tier-cas'
                            : '')
                    }
                  >
                    {t(selectedPaperObj.venueTier)}
                  </span>
                )}
              </div>
              <h3>{selectedPaperObj.title}</h3>
              <p>
                {selectedPaperObj.authors.slice(0, 6).join(', ')}
                {selectedPaperObj.authors.length > 6 ? ' et al.' : ''} ·{' '}
                {selectedPaperObj.publicationYear} · {selectedPaperObj.venue}
                {typeof selectedPaperObj.citationCount === 'number'
                  ? ` · ${formatNumber(selectedPaperObj.citationCount)} ${t('Citations')}`
                  : ''}
              </p>
              {selectedPaperObj.abstract && (
                <div className="viz-detail-abstract">{selectedPaperObj.abstract}</div>
              )}
              <div className="viz-detail-actions">
                <button
                  type="button"
                  onClick={() => openPaper(selectedPaperObj.id)}
                >
                  {t('Open full paper & lineage')} <ArrowUpRight size={13} />
                </button>
                {selectedPaperObj.codeUrl && (
                  <a
                    href={selectedPaperObj.codeUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Code2 size={13} /> {t('Code')}
                  </a>
                )}
              </div>
            </div>
            <button
              type="button"
              className="viz-icon-button"
              aria-label={t('Close paper details')}
              onClick={() => setSelectedPaperId('')}
            >
              <X size={16} />
            </button>
          </motion.aside>
        )}

        {/* Inline Dense Cluster Explorer */}
        {activeCluster && (
          <motion.div
            className="viz-expanded-list"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          >
            <div className="viz-list-title">
              <ListFilter size={15} color="#38bdf8" />
              <strong>
                {activeCluster.laneName} · {activeCluster.year} (
                {formatNumber(activeCluster.items.length)} {t('Papers')})
              </strong>
              <button
                type="button"
                aria-label={t('Close publication group')}
                onClick={() => setActiveCluster(null)}
              >
                <X size={15} />
              </button>
            </div>
            <div>
              {activeCluster.items.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedPaperId(p.id);
                    openPaper(p.id);
                  }}
                >
                  <span style={{ flex: 1 }}>
                    <strong style={{ color: '#f1f5f9', fontWeight: 550 }}>
                      {p.shortTitle ? `${p.shortTitle} · ` : ''}
                      {p.title}
                    </strong>
                  </span>
                  <small>
                    {p.venueAcronym}
                    {typeof p.citationCount === 'number'
                      ? ` · ${formatNumber(p.citationCount)} cit.`
                      : ''}
                  </small>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </section>

      {/* STAGE 3: Institutional Year-by-Year Output & Quality Observatory */}
      <InstitutionAnalytics
        key={domainSlug}
        domainSlug={domainSlug}
        papers={timelinePapers}
        focusedInstitution={institutionFilter}
        onFocusInstitution={setInstitutionFilter}
        onOpenPaper={openPaper}
      />

      {/* Floating Fixed Glass Hover Tooltips (pointer-events: none -> zero flicker) */}
      {hoveredPaper && (
        <div
          className="viz-tooltip"
          style={{
            left: hoveredPaper.x,
            top: hoveredPaper.y,
          }}
        >
          <strong>{hoveredPaper.paper.title}</strong>
          <div className="viz-tooltip-meta">
            <span>
              {hoveredPaper.paper.publicationYear} · {hoveredPaper.paper.venueAcronym}
            </span>
            {hoveredPaper.paper.venueTier && (
              <span>· {t(hoveredPaper.paper.venueTier)}</span>
            )}
            {typeof hoveredPaper.paper.citationCount === 'number' && (
              <span>
                · {formatNumber(hoveredPaper.paper.citationCount)} {t('Citations')}
              </span>
            )}
          </div>
          {hoveredPaper.paper.abstract && (
            <div className="viz-tooltip-desc">{hoveredPaper.paper.abstract}</div>
          )}
        </div>
      )}

      {dirTip && (
        <div
          className="viz-tooltip"
          style={{
            left: Math.max(12, Math.min(dirTip.x + 16, window.innerWidth - 332)),
            top: Math.max(70, Math.min(dirTip.y + 18, window.innerHeight - 170)),
          }}
        >
          <div className="viz-tooltip-head">
            <strong>{dirTip.title}</strong>
            {dirTip.badge && <span className="viz-tooltip-badge">{dirTip.badge}</span>}
          </div>
          <div className="viz-tooltip-meta">
            <span>{dirTip.meta}</span>
          </div>
          {dirTip.desc && <div className="viz-tooltip-desc">{dirTip.desc}</div>}
        </div>
      )}
    </div>
  );
}
