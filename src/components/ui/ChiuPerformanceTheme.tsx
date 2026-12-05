import type { ReactNode } from 'react';
import { defineTheme, generateThemeCSS } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import './chiu-performance.css';

const performanceTheme = defineTheme({
  name: 'team-chiu-performance',
  extends: neutralTheme,
  tokens: {
    '--color-background-body': 'var(--chiu-background)',
    '--color-background-surface': 'var(--chiu-surface)',
    '--color-border': 'var(--chiu-border)',
    '--color-text-primary': 'var(--chiu-text-primary)',
    '--color-text-secondary': 'var(--chiu-text-secondary)',
  },
});

const { prose, component } = generateThemeCSS(performanceTheme);
const themeStyles = `@layer reset, astryx-base, astryx-theme;
@layer reset { ${prose} }
@layer astryx-theme { ${component} }`;

export function ChiuPerformanceTheme({ children }: { children: ReactNode }) {
  return (
    <div className="chiu-performance-theme" data-astryx-theme={performanceTheme.name} data-theme="dark">
      <style>{themeStyles}</style>
      {children}
    </div>
  );
}
