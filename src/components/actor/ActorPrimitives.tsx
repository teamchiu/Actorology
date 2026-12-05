import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';

export function PageShell({ children, lang = 'ko' }: { children: ReactNode; lang?: 'ko' | 'en' }) {
  return <main className="actor-pilot" lang={lang}><div className="actor-pilot__page">{children}</div></main>;
}
export function TopBar({ context, lang = 'ko' }: { context?: string; lang?: 'ko' | 'en' }) {
  const bootstrap = useAuthStore(state => state.offlineContext);
  const source = useAuthStore(state => state.contextSource);
  return (
    <>
      <header className="actor-pilot__top">
        <Link to="/me/today" className="actor-pilot__wordmark">
          ACTOR VITALITY
          <span>TEAM CHIU</span>
        </Link>
        <span className="actor-pilot__context">
          {bootstrap?.productionLabel || context || (lang === 'ko' ? '나의 촬영일' : 'My shooting day')}
        </span>
      </header>
      {source === 'OFFLINE_VERIFIED_CONTEXT' && (
        <p className="actor-pilot__notice" role="status">
          {lang === 'ko' ? '연결 없이 작성할 수 있어요. 전송 전에 다시 확인합니다.'
            : 'You can answer offline. The app will verify your submission when you reconnect.'}
        </p>
      )}
    </>
  );
}
export function PrimaryButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} type={props.type ?? 'button'} className={`actor-pilot__primary ${props.className ?? ''}`} />;
}
export function SecondaryButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} type={props.type ?? 'button'} className={`actor-pilot__secondary ${props.className ?? ''}`} />;
}
export function SectionHeader({ title, detail }: { title: string; detail?: string }) {
  return <div className="actor-pilot__section-header"><h2>{title}</h2>{detail && <p>{detail}</p>}</div>;
}
export function StatusCard({ children }: { children: ReactNode }) {
  return <section className="actor-pilot__status" aria-live="polite" aria-atomic="true">{children}</section>;
}
export function InlineError({ children }: { children: ReactNode }) {
  return <p className="actor-pilot__notice" role="alert">{children}</p>;
}
export function OfflineStatus({ lang = 'ko' }: { lang?: 'ko' | 'en' }) {
  return <p className="actor-pilot__notice" role="status">{lang === 'ko' ? '연결 후 날짜와 제출 여부를 확인해요. 검토가 필요하면 자동 전송하지 않습니다. 아직 제출 완료는 아니에요.' : 'The day and submission will be checked after reconnecting. Items needing review are not sent automatically. Submission is not confirmed yet.'}</p>;
}
export function LoadingState({ lang = 'ko' }: { lang?: 'ko' | 'en' }) {
  return <StatusCard><h2>{lang === 'ko' ? '오늘 기록을 확인하고 있어요' : 'Checking today’s record'}</h2><div className="actor-pilot__skeleton" aria-hidden="true" /><p role="status">{lang === 'ko' ? '잠시만 기다려 주세요.' : 'Please wait a moment.'}</p></StatusCard>;
}
