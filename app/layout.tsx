import type { Metadata } from 'next';
import '@fontsource-variable/geist';
import './globals.css';
import { LocaleProvider } from '@/components/shared/Language';
import { MotionProvider } from '@/components/shared/Motion';
import { requestLocale } from '@/lib/i18n/request';
import { translate } from '@/lib/i18n/messages';

export async function generateMetadata(): Promise<Metadata> {
  const t = translate(await requestLocale());
  return {
    title: { default: t('Research Atlas'), template: `%s · ${t('Research Atlas')}` },
    description: t('A research knowledge base and interactive atlas.'),
  };
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const locale = await requestLocale();
  return (
    <html lang={locale}>
      <body>
        <MotionProvider>
          <LocaleProvider initial={locale}>{children}</LocaleProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
