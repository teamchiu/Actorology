import { Check, CloudUpload } from 'lucide-react';
import { PageShell, TopBar, PrimaryButton, StatusCard, OfflineStatus } from './ActorPrimitives';

export default function ActorSubmissionState({ pending, date, onDone, lang, supportRecorded = false, notice }: {
  pending: boolean; date?: string; onDone: () => void; lang: 'ko' | 'en'; supportRecorded?: boolean; notice?: string;
}) {
  const ko = lang === 'ko';
  return <PageShell lang={lang}><TopBar lang={lang} /><div className="actor-pilot__completion">
    <StatusCard><div className="actor-pilot__status-icon" aria-hidden="true">{pending ? <CloudUpload size={24} /> : <Check size={24} />}</div>
      <h1>{pending ? (ko ? '기기에 안전하게 저장했습니다' : 'Saved securely on this device') : (ko ? '오늘 체크 완료' : 'Today’s check is complete')}</h1>
      {pending ? <OfflineStatus lang={lang} /> : <><p>{ko ? '오늘 기록이 안전하게 저장됐어요.' : 'Your record has been saved.'}</p>{date && <p className="actor-pilot__muted"><time dateTime={date}>{date}</time></p>}</>}
      <PrimaryButton onClick={onDone}>{ko ? '오늘 화면으로 이동' : 'Go to Today'}</PrimaryButton>
      {!pending && supportRecorded && <p>{ko ? '지원 요청이 기록됐어요.' : 'Your support request was recorded.'}</p>}
      {notice && <p role="status">{notice}</p>}
    </StatusCard>
  </div></PageShell>;
}
