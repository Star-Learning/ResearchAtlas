import { notFound, redirect } from 'next/navigation';
import { OpenShell, type OpenSection } from '@/components/layout/OpenShell';

const OPEN_SECTIONS = new Set<OpenSection>(['papers', 'datasets', 'benchmarks']);
const LEGACY_REDIRECTS = new Set([
  'dashboard',
  'landscape',
  'timeline',
  'graph',
  'insights',
  'ideas',
  'publishing',
  'settings',
  'atlas',
]);

export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (OPEN_SECTIONS.has(section as OpenSection)) {
    return <OpenShell section={section as OpenSection} />;
  }
  if (LEGACY_REDIRECTS.has(section)) {
    redirect('/');
  }
  notFound();
}
