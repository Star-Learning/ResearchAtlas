export type VenueTier = 'CCF-A & CAS Q1' | 'CCF-A' | 'CAS Q1' | 'Top Venue';

export interface VenueMeta {
  acronym: string;
  tier: VenueTier;
  isCcfA: boolean;
  isCasQ1: boolean;
  category: 'conference' | 'journal';
}

const RULES: [RegExp, VenueMeta][] = [
  [
    /pattern analysis and machine intelligence|\btpami\b/i,
    { acronym: 'TPAMI', tier: 'CCF-A & CAS Q1', isCcfA: true, isCasQ1: true, category: 'journal' },
  ],
  [
    /international journal of computer vision|\bijcv\b/i,
    { acronym: 'IJCV', tier: 'CCF-A & CAS Q1', isCcfA: true, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on image processing|\btip\b/i,
    { acronym: 'TIP', tier: 'CCF-A & CAS Q1', isCcfA: true, isCasQ1: true, category: 'journal' },
  ],
  [
    /computer vision and pattern recognition|\bcvpr\b/i,
    { acronym: 'CVPR', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /international conference on computer vision|\biccv\b/i,
    { acronym: 'ICCV', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /neural information processing systems|\bneurips\b|\bnips\b/i,
    { acronym: 'NeurIPS', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /aaai conference|\baaai\b/i,
    { acronym: 'AAAI', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /international joint conference on artificial intelligence|\bijcai\b/i,
    { acronym: 'IJCAI', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /acm.*multimedia|\bacm mm\b/i,
    { acronym: 'ACM MM', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /international conference on machine learning|\bicml\b/i,
    { acronym: 'ICML', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /isprs journal of photogrammetry|\bisprs\b/i,
    { acronym: 'ISPRS JPRS', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /remote sensing of environment|\brse\b/i,
    { acronym: 'RSE', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on geoscience and remote sensing|\btgrs\b/i,
    { acronym: 'IEEE TGRS', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /geoscience and remote sensing magazine|\bgrsm\b|\bmgrs\b/i,
    { acronym: 'IEEE GRSM', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /applied earth observation and geoinformation|\bjag\b/i,
    { acronym: 'JAG', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /giscience\s*&\s*remote sensing|giscience and remote sensing/i,
    { acronym: 'GISci & RS', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /geo-spatial information science|geospatial information science/i,
    { acronym: 'GSIS', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /circuits and systems for video technology|\btcsvt\b/i,
    { acronym: 'TCSVT', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on multimedia|\btmm\b/i,
    { acronym: 'TMM', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /information fusion/i,
    { acronym: 'InfoFusion', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /^pattern recognition$/i,
    { acronym: 'PR', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /neural networks and learning systems|\btnnls\b/i,
    { acronym: 'TNNLS', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on knowledge and data engineering|\btkde\b/i,
    { acronym: 'TKDE', tier: 'CCF-A & CAS Q1', isCcfA: true, isCasQ1: true, category: 'journal' },
  ],
  [
    /journal of machine learning research|\bjmlr\b/i,
    { acronym: 'JMLR', tier: 'CCF-A & CAS Q1', isCcfA: true, isCasQ1: true, category: 'journal' },
  ],
  [
    /knowledge discovery and data mining|\bsigkdd\b|\bkdd\b/i,
    { acronym: 'KDD', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /proceedings of the vldb endowment|\bpvldb\b|\bvldb\b/i,
    { acronym: 'VLDB', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /management of data|\bsigmod\b/i,
    { acronym: 'SIGMOD', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /international conference on data engineering|\bicde\b/i,
    { acronym: 'ICDE', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /acm web conference|world wide web|\bwww\b/i,
    { acronym: 'WWW', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /research and development in information retrieval|\bsigir\b/i,
    { acronym: 'SIGIR', tier: 'CCF-A', isCcfA: true, isCasQ1: false, category: 'conference' },
  ],
  [
    /nature machine intelligence/i,
    { acronym: 'Nat. Mach. Intell.', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /nature communications/i,
    { acronym: 'Nat. Commun.', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /nature geoscience/i,
    { acronym: 'Nat. Geosci.', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /nature ecology\s*&\s*evolution/i,
    { acronym: 'Nat. Ecol. Evol.', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /^nature$/i,
    { acronym: 'Nature', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /^science$/i,
    { acronym: 'Science', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /earth system science data|\bessd\b/i,
    { acronym: 'ESSD', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /journal of advances in modeling earth systems|\bjames\b/i,
    { acronym: 'JAMES', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /geophysical research letters|\bgrl\b/i,
    { acronym: 'GRL', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /computers and electronics in agriculture|\bcompag\b/i,
    { acronym: 'COMPAG', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on aerospace and electronic systems|\btaes\b/i,
    { acronym: 'IEEE TAES', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on visualization and computer graphics|\btvcg\b/i,
    { acronym: 'IEEE TVCG', tier: 'CCF-A & CAS Q1', isCcfA: true, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on intelligent transportation systems|\btits\b/i,
    { acronym: 'IEEE TITS', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on smart grid|\btsg\b/i,
    { acronym: 'IEEE TSG', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on industrial informatics|\btii\b/i,
    { acronym: 'IEEE TII', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on cybernetics|\btcyb\b/i,
    { acronym: 'IEEE TCYB', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on systems,? man,? and cybernetics/i,
    { acronym: 'IEEE TSMC', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /^applied energy$/i,
    { acronym: 'Applied Energy', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /^knowledge-based systems$/i,
    { acronym: 'KBS', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /^expert systems with applications$/i,
    { acronym: 'ESWA', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /^information sciences$/i,
    { acronym: 'InfoSci', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /^neural networks$/i,
    { acronym: 'Neural Netw.', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /international journal of forecasting|\bijf\b/i,
    { acronym: 'IJF', tier: 'CAS Q1', isCcfA: false, isCasQ1: true, category: 'journal' },
  ],
  [
    /transactions on machine learning research|\btmlr\b/i,
    { acronym: 'TMLR', tier: 'Top Venue', isCcfA: false, isCasQ1: false, category: 'journal' },
  ],
  [
    /information and knowledge management|\bcikm\b/i,
    { acronym: 'CIKM', tier: 'Top Venue', isCcfA: false, isCasQ1: false, category: 'conference' },
  ],
  [
    /artificial intelligence and statistics|\baistats\b/i,
    { acronym: 'AISTATS', tier: 'Top Venue', isCcfA: false, isCasQ1: false, category: 'conference' },
  ],
  [
    /european conference on computer vision|\beccv\b/i,
    { acronym: 'ECCV', tier: 'Top Venue', isCcfA: false, isCasQ1: false, category: 'conference' },
  ],
  [
    /learning representations|\biclr\b/i,
    { acronym: 'ICLR', tier: 'Top Venue', isCcfA: false, isCasQ1: false, category: 'conference' },
  ],
  [
    /winter conference on applications of computer vision|\bwacv\b/i,
    { acronym: 'WACV', tier: 'Top Venue', isCcfA: false, isCasQ1: false, category: 'conference' },
  ],
  [
    /geoscience and remote sensing symposium|\bigarss\b/i,
    { acronym: 'IGARSS', tier: 'Top Venue', isCcfA: false, isCasQ1: false, category: 'conference' },
  ],
  [
    /lecture notes in computer science|\blncs\b/i,
    { acronym: 'LNCS', tier: 'Top Venue', isCcfA: false, isCasQ1: false, category: 'conference' },
  ],
];

export function classifyVenue(venue?: string | null): VenueMeta | null {
  if (!venue) return null;
  if (/workshop|cvprw|iccvw|eccvw/i.test(venue)) {
    const base = /cvpr/i.test(venue)
      ? 'CVPRW'
      : /iccv/i.test(venue)
        ? 'ICCVW'
        : 'Workshop';
    return {
      acronym: base,
      tier: 'Top Venue',
      isCcfA: false,
      isCasQ1: false,
      category: 'conference',
    };
  }
  for (const [pattern, meta] of RULES) {
    if (pattern.test(venue)) return meta;
  }
  return null;
}

export function venueAcronym(venue?: string | null): string {
  const meta = classifyVenue(venue);
  if (meta) return meta.acronym;
  if (!venue) return '';
  const parens = venue.match(/\(([A-Z][A-Za-z0-9-]{1,12})\)/);
  if (parens) return parens[1];
  const clean = venue.replace(/^\d{4}\s+/, '');
  return clean.length > 18 ? clean.slice(0, 17).trimEnd() + '…' : clean;
}
