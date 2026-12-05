import type { ReactNode } from 'react';
import { GOVERNANCE_FLAGS } from '../../constants/governance';
import { todayCopy } from './todayCopy';

export function TodayFrame({ lang, busy, children }: { lang: 'ko' | 'en'; busy?: boolean; children: ReactNode }) {
  const copy = todayCopy[lang];
  return (
    <main className="actor-home-screen actor-vitality-root chiu-performance-today" lang={lang} aria-busy={busy}
      data-legacy-metrics-hidden={!GOVERNANCE_FLAGS.showLegacyDecisionMetrics}>
      <div className="actor-vitality-phone">
        <header className="actor-vitality-header">
          <div className="actor-vitality-brand">
            <span className="actor-vitality-subbrand">ACTOR VITALITY · TEAM CHIU</span>
            <h1 className="actor-vitality-title">{copy.title}</h1>
            <p className="actor-vitality-intro">{copy.intro}</p>
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}

export function TodayAccessLoading({ lang }: { lang: 'ko' | 'en' }) {
  return <section className="actor-vitality-arc-hero">
    <p role="status">{todayCopy[lang].verifying}</p>
  </section>;
}
