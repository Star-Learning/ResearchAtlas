'use client';
import Link from 'next/link';import {LanguageSwitch,useLocale} from '@/components/shared/Language';import {Brand} from '@/components/shared/Brand';
export default function Missing(){const { t } = useLocale();return <main className="auth-page"><section className="auth-box"><div className="auth-header"><Brand/><LanguageSwitch/></div><h1>{t("Atlas unavailable")}</h1><p>{t("This address may have changed or the publication has been withdrawn.")}</p><Link href="/" className="btn">{t("Workspace")}</Link></section></main>}
