import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  FileHeart,
  HeartPulse,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { firebaseService, summarizeActorHealthRecord, type ActorHealthRecord, type HealthEventEntry } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';
import { useHealthDraftStore } from '../../stores/useHealthDraftStore';
import { JonyIveBioVitality } from '../../components/actor/JonyIveBioVitality';

type HealthForm = Omit<ActorHealthRecord, 'actorId' | 'updatedAt'>;

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm = (productionIds: string[] = []): HealthForm => ({
  productionIds,
  baseline: {
    currentStatus: undefined,
    currentSymptoms: '',
    exertionalWarningSigns: [],
    recurringPainStatus: undefined,
    significantHistoryStatus: undefined,
    medicalStatus: undefined,
    workStatus: undefined,
    recoveryFactors: [],
    recentLoadChanges: '',
    additionalHealthNotes: '',
    itemNotes: {},
    chronicConditions: '',
    medicalHistory: '',
    medications: '',
    allergies: '',
    recurringPainAreas: [],
    workLimitations: '',
    sleepConcerns: '',
    mentalStressSignals: '',
    emergencyContact: '',
    updatedAt: today(),
  },
  sharingConsent: {
    healthDataConsent: false,
    shareDetailsWithAdmin: false,
    shareWorkSummaryWithStaff: false,
    allowAnonymizedInsights: false,
  },
  injuryHistory: [],
  carePlans: [],
  treatmentLog: [],
  rehabProgress: [],
  healthEvents: [],
});

const eventTypeLabels: Record<HealthEventEntry['type'], string> = {
  'annual-checkup': '건강검진',
  'clinic-visit': '병원 방문',
  illness: '내과/질환',
  injury: '부상',
  'medication-change': '약 변경',
  other: '기타',
};

const visibilityLabels: Record<HealthEventEntry['visibility'], string> = {
  private: '본인만',
  'admin-detail': '대표 세부 공개',
  'staff-summary': '작업 요약 공개',
};

const painAreaOptions = ['목', '어깨', '허리', '골반', '무릎', '발목', '손목', '복부', '호흡', '수면'];
const exertionalWarningOptions = ['활동 중 흉통', '이유 없는 실신/어지럼', '심한 숨참', '두근거림/불규칙 맥박'];
const REMOVED_WARNING_OPTION = '가족의 젊은 나이 돌연사';
const recoveryFactorOptions = ['지속 피로', '수면 문제', '높은 스트레스/불안', '기분 저하', '식사·수분 부족', '최근 잦은 질환'];
const NONE_VALUE = '해당 없음';

function uid(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function Panel({ icon: Icon, title, caption, children }: { icon: LucideIcon; title: string; caption?: string; children: ReactNode }) {
  return (
    <section className="tactile-panel premium-glass-card health-profile-panel" style={{
      borderRadius: 22,
      border: '1px solid rgba(255, 255, 255, 0.08)',
      background: 'rgba(13, 20, 32, 0.75)',
      padding: '24px 20px',
      marginBottom: 20,
      backdropFilter: 'blur(20px)',
      boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
    }}>
      <div className="health-profile-panel__header" style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 18 }}>
        <div style={{
          width: 34,
          height: 34,
          borderRadius: 10,
          background: 'rgba(0, 210, 255, 0.12)',
          border: '1px solid rgba(0, 210, 255, 0.25)',
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}>
          <Icon size={18} color="#00D2FF" />
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.01em' }}>{title}</h2>
          {caption && <p style={{ margin: '5px 0 0', color: '#94A3B8', fontSize: 12.5, lineHeight: 1.55 }}>{caption}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Field({ label, value, onChange, placeholder, type = 'text' }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label style={fieldWrapStyle}>
      <span className="instrument-label" style={{ fontSize: 12, fontWeight: 700, color: '#CBD5E1', letterSpacing: '0.02em' }}>{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        style={inputStyle}
      />
    </label>
  );
}

function TextArea({ label, value, onChange, placeholder }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label style={fieldWrapStyle}>
      <span className="instrument-label" style={{ fontSize: 12, fontWeight: 700, color: '#CBD5E1', letterSpacing: '0.02em' }}>{label}</span>
      <textarea
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        style={{ ...inputStyle, minHeight: 90, height: 'auto', paddingTop: 12, lineHeight: 1.6, resize: 'vertical' }}
      />
    </label>
  );
}

function ToggleRow({ title, caption, checked, onChange }: {
  title: string;
  caption: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      role="switch"
      aria-checked={checked}
      className={`tactile-control health-consent-row ${checked ? 'is-active' : ''}`}
      style={{
        padding: '14px 16px',
        borderRadius: 12,
        background: checked ? 'rgba(56, 189, 248, 0.08)' : 'rgba(255, 255, 255, 0.02)',
        border: `1px solid ${checked ? 'rgba(56, 189, 248, 0.3)' : 'rgba(255, 255, 255, 0.07)'}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.01em' }}>{title}</span>
        <span style={{ display: 'block', marginTop: 4, fontSize: 12.5, lineHeight: 1.55, color: '#94A3B8' }}>{caption}</span>
      </span>
      <span style={{
        width: 44,
        height: 26,
        borderRadius: 999,
        border: `1px solid ${checked ? 'rgba(56, 189, 248, 0.6)' : 'rgba(255, 255, 255, 0.15)'}`,
        background: checked ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        padding: 3,
        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        flexShrink: 0,
      }}>
        <span style={{
          width: 18,
          height: 18,
          borderRadius: 999,
          background: checked ? '#38BDF8' : 'rgba(255, 255, 255, 0.4)',
          boxShadow: checked ? '0 0 10px rgba(56, 189, 248, 0.8)' : 'none',
        }} />
      </span>
    </button>
  );
}

function Pill({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`tactile-control ${active ? 'is-active' : ''}`}
      style={{
        minHeight: 44,
        padding: '0 18px',
        borderRadius: 999,
        cursor: 'pointer',
        fontSize: 13,
        fontWeight: active ? 700 : 550,
        color: active ? '#38BDF8' : '#CBD5E1',
        background: active ? 'rgba(56, 189, 248, 0.14)' : 'rgba(255, 255, 255, 0.035)',
        border: `1px solid ${active ? 'rgba(56, 189, 248, 0.45)' : 'rgba(255, 255, 255, 0.08)'}`,
        boxShadow: active ? '0 0 16px rgba(56, 189, 248, 0.15)' : 'none',
        transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {label}
    </button>
  );
}

function ItemNote({ value, onChange, placeholder }: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const [open, setOpen] = useState(Boolean(value.trim()));
  return (
    <div className={`health-item-note ${open ? 'is-open' : ''}`} style={{ marginTop: 8 }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 8,
          padding: '8px 14px',
          color: '#38BDF8',
          fontSize: 12.5,
          fontWeight: 650,
          cursor: 'pointer',
          transition: 'all 0.15s ease',
        }}
      >
        <span>{value.trim() ? '직접 입력한 내용 보기·수정' : '선택지에 없는 내용 직접 입력'}</span>
      </button>
      {open && (
        <div style={{ marginTop: 10 }}>
          <TextArea label="기타 내용 (선택)" value={value} placeholder={placeholder} onChange={onChange} />
        </div>
      )}
    </div>
  );
}

function BaselineGroup({ step, title, caption, children }: { step: number; title: string; caption: string; children: ReactNode }) {
  const stepFormatted = step < 10 ? `0${step}` : `${step}`;
  return (
    <section className="health-baseline-group" style={{
      borderRadius: 20,
      background: 'rgba(13, 20, 32, 0.75)',
      border: '1px solid rgba(255, 255, 255, 0.08)',
      backdropFilter: 'blur(20px)',
      boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
      overflow: 'hidden',
      marginBottom: 20,
    }}>
      <header style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 14,
        padding: '20px 22px 16px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
      }}>
        <span style={{
          width: 32,
          height: 32,
          borderRadius: 10,
          background: 'rgba(56, 189, 248, 0.12)',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          color: '#38BDF8',
          display: 'grid',
          placeItems: 'center',
          fontSize: 12.5,
          fontWeight: 800,
          fontVariantNumeric: 'tabular-nums',
          flexShrink: 0,
        }}>{stepFormatted}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.015em' }}>{title}</h3>
          <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.6, color: '#94A3B8', wordBreak: 'keep-all' }}>{caption}</p>
        </div>
      </header>
      <div className="health-baseline-group__body" style={{ padding: '20px 22px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {children}
      </div>
    </section>
  );
}

export default function MyHealthProfilePage() {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const [form, setForm] = useState<HealthForm>(() => emptyForm(profile?.productionIds ?? []));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  const savedSnapshotRef = useRef('');
  const draftActorId = useHealthDraftStore((state) => state.actorId);
  const setDraft = useHealthDraftStore((state) => state.setDraft);
  const clearDraft = useHealthDraftStore((state) => state.clearDraft);

  const summary = useMemo(() => summarizeActorHealthRecord({ actorId: user?.uid ?? '', ...form }), [form, user?.uid]);
  const consent = form.sharingConsent ?? emptyForm().sharingConsent!;
  const baseline = form.baseline ?? emptyForm().baseline!;
  const events = [...(form.healthEvents ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const baselineCoverage = [
    Boolean(baseline.currentStatus),
    Boolean(baseline.exertionalWarningSigns?.length),
    Boolean(baseline.recurringPainStatus),
    Boolean(baseline.significantHistoryStatus),
    Boolean(baseline.medicalStatus),
    Boolean(baseline.workStatus),
    Boolean(baseline.recoveryFactors?.length),
  ].filter(Boolean).length;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!user) return;
      setLoading(true);
      setError('');
      try {
        const record = await Promise.race([
          firebaseService.getActorHealthRecord(user.uid),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000)),
        ]).catch(() => null);
        if (cancelled) return;

        const productionIds = profile?.productionIds ?? (profile?.activeProductionId ? [profile.activeProductionId] : []);
        const loadedForm: HealthForm = {
          ...emptyForm(productionIds),
          ...(record ?? {}),
          productionIds: record?.productionIds?.length ? record.productionIds : productionIds,
          baseline: {
            ...emptyForm().baseline,
            ...(record?.baseline ?? {}),
            exertionalWarningSigns: (record?.baseline?.exertionalWarningSigns ?? []).filter(item => item !== REMOVED_WARNING_OPTION),
          },
          sharingConsent: {
            ...emptyForm().sharingConsent,
            ...(record?.sharingConsent?.agreedAt ? record.sharingConsent : {}),
          } as NonNullable<HealthForm['sharingConsent']>,
          injuryHistory: record?.injuryHistory ?? [],
          carePlans: record?.carePlans ?? [],
          treatmentLog: record?.treatmentLog ?? [],
          rehabProgress: record?.rehabProgress ?? [],
          healthEvents: record?.healthEvents ?? [],
        };
        savedSnapshotRef.current = JSON.stringify(loadedForm);
        const volatileDraft = useHealthDraftStore.getState();
        if (volatileDraft.actorId === user.uid && volatileDraft.draft) {
          setForm(volatileDraft.draft);
          setMessage('저장되지 않은 입력을 복원했습니다.');
        } else {
          setForm(loadedForm);
        }
      } catch (err: unknown) {
        const e = err as Error;
        if (!cancelled) setError(e?.message || '건강 프로필을 불러오지 못했습니다.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [profile?.activeProductionId, profile?.productionIds, user]);

  useEffect(() => {
    if (loading || !user || !savedSnapshotRef.current) return;
    const changed = JSON.stringify(form) !== savedSnapshotRef.current;
    setDirty(changed);
    if (changed) setDraft(user.uid, form);
    else if (draftActorId === user.uid) clearDraft();
  }, [clearDraft, draftActorId, form, loading, setDraft, user]);

  useEffect(() => {
    const preventUnload = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', preventUnload);
    return () => window.removeEventListener('beforeunload', preventUnload);
  }, [dirty]);

  const updateBaseline = (patch: Partial<NonNullable<HealthForm['baseline']>>) => {
    setForm(prev => ({
      ...prev,
      baseline: {
        ...(prev.baseline ?? {}),
        ...patch,
        updatedAt: today(),
      },
    }));
  };

  const updateConsent = (patch: Partial<NonNullable<HealthForm['sharingConsent']>>) => {
    setForm(prev => ({
      ...prev,
      sharingConsent: (() => {
        const next = {
        ...(emptyForm().sharingConsent as NonNullable<HealthForm['sharingConsent']>),
        ...(prev.sharingConsent ?? {}),
        ...patch,
        };
        const hasConsent = next.healthDataConsent || next.shareDetailsWithAdmin || next.shareWorkSummaryWithStaff || next.allowAnonymizedInsights;
        return { ...next, agreedAt: hasConsent ? new Date().toISOString() : undefined };
      })(),
    }));
  };

  const updateItemNote = (field: keyof NonNullable<NonNullable<HealthForm['baseline']>['itemNotes']>, value: string) => {
    updateBaseline({
      itemNotes: {
        ...(baseline.itemNotes ?? {}),
        [field]: value,
      },
    });
  };

  const toggleExclusiveList = (field: 'exertionalWarningSigns' | 'recoveryFactors', value: string) => {
    const current = baseline[field] ?? [];
    const next = value === NONE_VALUE
      ? (current.includes(NONE_VALUE) ? [] : [NONE_VALUE])
      : current.includes(value)
        ? current.filter(item => item !== value)
        : [...current.filter(item => item !== NONE_VALUE), value];
    updateBaseline({ [field]: next });
  };

  const addEvent = () => {
    setForm(prev => ({
      ...prev,
      healthEvents: [
        {
          id: uid('event'),
          date: today(),
          type: 'clinic-visit',
          title: '',
          summary: '',
          workImpact: '',
          followUp: '',
          visibility: 'private',
        },
        ...(prev.healthEvents ?? []),
      ],
    }));
  };

  const updateEvent = (id: string, patch: Partial<HealthEventEntry>) => {
    setForm(prev => ({
      ...prev,
      healthEvents: (prev.healthEvents ?? []).map(event => event.id === id ? { ...event, ...patch } : event),
    }));
  };

  const removeEvent = (id: string) => {
    setForm(prev => ({
      ...prev,
      healthEvents: (prev.healthEvents ?? []).filter(event => event.id !== id),
    }));
  };

  const save = async () => {
    if (!user) return;
    if (!consent.healthDataConsent) {
      const confirmed = window.confirm('건강정보 수집 동의가 꺼져 있습니다. 저장하면 기존 건강정보가 삭제되고 동의 설정만 남습니다. 계속할까요?');
      if (!confirmed) return;
    }
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const productionIds = profile?.productionIds ?? (profile?.activeProductionId ? [profile.activeProductionId] : form.productionIds);
      const payload: HealthForm = {
        ...form,
        productionIds,
        baseline: consent.healthDataConsent ? {
          ...(form.baseline ?? {}),
          updatedAt: today(),
        } : {},
        injuryHistory: consent.healthDataConsent ? form.injuryHistory : [],
        carePlans: consent.healthDataConsent ? form.carePlans : [],
        treatmentLog: consent.healthDataConsent ? form.treatmentLog : [],
        rehabProgress: consent.healthDataConsent ? form.rehabProgress : [],
        healthEvents: consent.healthDataConsent ? form.healthEvents : [],
      };

      await firebaseService.saveActorHealthRecord(user.uid, payload);
      setForm(payload);
      savedSnapshotRef.current = JSON.stringify(payload);
      setDirty(false);
      clearDraft();
      setMessage('건강 프로필이 저장되었습니다.');
    } catch (err: unknown) {
      const e = err as Error;
      setError(e?.message || '건강 프로필 저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-core)', padding: '40px 20px 120px' }}>
        <div className="skeleton" style={{ height: 110, borderRadius: 18, marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 260, borderRadius: 18, marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 220, borderRadius: 18 }} />
      </div>
    );
  }

  return (
    <main className="health-screen health-profile-page" style={{ paddingBottom: '260px', maxWidth: 840, margin: '0 auto', paddingLeft: 16, paddingRight: 16 }}>
      <section style={{ marginBottom: 36 }}>
        <JonyIveBioVitality actorName={profile?.displayName ?? '배우님'} />
      </section>

      <header className="health-header health-profile-header" style={{ marginBottom: 24 }}>
        <span className="instrument-label" style={{ color: '#38BDF8', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em' }}>건강 프로필</span>
        <h1 style={{ margin: '8px 0 0', fontSize: 32, fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.025em' }}>몸 상태의 기준점</h1>
        <p style={{ margin: '10px 0 0', fontSize: 13.5, lineHeight: 1.6, color: '#94A3B8' }}>
          기저질환, 병원 방문, 검진 기록을 쌓아두면 매일 체크인이 더 개인화됩니다.
        </p>
      </header>

      {(error || message) && (
        <div style={{
          background: error ? 'rgba(255,116,137,0.065)' : 'rgba(126,241,196,0.055)',
          border: `1px solid ${error ? 'rgba(255,116,137,0.2)' : 'rgba(126,241,196,0.18)'}`,
          borderLeft: `3px solid ${error ? 'var(--c-reset)' : 'var(--c-peak)'}`,
          borderRadius: 8,
          color: error ? 'var(--c-reset)' : 'var(--c-peak)',
          padding: 12,
          marginBottom: 14,
          fontSize: 12,
          lineHeight: 1.5,
        }}>
          {error || message}
        </div>
      )}

      <section className="tactile-panel health-profile-summary">
        <div className="health-profile-summary__grid">
          <SummaryTile label="핵심기록" value={`${baselineCoverage}/7`} tone={baselineCoverage === 7 ? 'var(--c-peak)' : 'var(--c-moderate)'} />
          <SummaryTile label="히스토리" value={summary.healthEventCount} tone="var(--c-info)" />
          <SummaryTile label="주의영역" value={summary.riskAreas.length || 0} tone="var(--c-moderate)" />
        </div>
      </section>


      <Panel
        icon={ShieldCheck}
        title="민감 건강정보 동의"
        caption="세부 건강정보는 본인과 동의받은 지정 관리자만 볼 수 있고, 운영진에게는 필요한 작업 요약만 공유합니다."
      >
        <div className="health-consent-grid">
          <ToggleRow
            title="건강정보 수집 및 맞춤 분석"
            caption="체크인 질문과 컨디션 해석에 병력/기저질환 맥락을 반영합니다."
            checked={consent.healthDataConsent}
            onChange={() => updateConsent({ healthDataConsent: !consent.healthDataConsent })}
          />
          <ToggleRow
            title="대표/지정 관리자 세부 열람"
            caption="대표 또는 건강관리 담당자가 병력, 복용약, 병원 기록의 세부 내용을 볼 수 있습니다."
            checked={consent.shareDetailsWithAdmin}
            onChange={() => updateConsent({ shareDetailsWithAdmin: !consent.shareDetailsWithAdmin })}
          />
          <ToggleRow
            title="TEAM CHIU에게 작업 요약 공개"
            caption="병명 대신 리허설/촬영 운영에 필요한 주의사항만 공유합니다."
            checked={consent.shareWorkSummaryWithStaff}
            onChange={() => updateConsent({ shareWorkSummaryWithStaff: !consent.shareWorkSummaryWithStaff })}
          />
          <ToggleRow
            title="익명 통계 인사이트 활용"
            caption="개인을 식별하지 않는 방식으로 작품 단위 컨디션 패턴 개선에 활용합니다."
            checked={consent.allowAnonymizedInsights}
            onChange={() => updateConsent({ allowAnonymizedInsights: !consent.allowAnonymizedInsights })}
          />
        </div>
      </Panel>

      <Panel icon={FileHeart} title="초기 건강 상태" caption="촬영 전 기준선을 만드는 7개 핵심 확인입니다. 진단이나 촬영 허가를 대신하지 않습니다.">
        <div className="health-baseline-progress" aria-label={`핵심 기록 ${baselineCoverage}/7`}>
          <div><span style={{ width: `${(baselineCoverage / 7) * 100}%` }} /></div>
          <strong>{baselineCoverage}/7</strong>
        </div>
        <div className="health-baseline-stack">
          <BaselineGroup step={1} title="지금 불편하거나 치료 중인가요?" caption="통증·부상뿐 아니라 목소리, 호흡, 청력 문제도 포함합니다.">
            <div className="health-choice-row">
              <Pill active={baseline.currentStatus === 'clear'} label="현재 문제 없음" onClick={() => updateBaseline({ currentStatus: 'clear', currentSymptoms: '' })} />
              <Pill active={baseline.currentStatus === 'concern'} label="확인 필요" onClick={() => updateBaseline({ currentStatus: 'concern' })} />
            </div>
            {baseline.currentStatus === 'concern' && <TextArea label="현재 상태" value={baseline.currentSymptoms ?? ''} placeholder="부위·증상·시작 시점·진료/재활 여부" onChange={(value) => updateBaseline({ currentSymptoms: value })} />}
            <ItemNote value={baseline.itemNotes?.currentStatus ?? ''} placeholder="그 밖의 현재 증상이나 치료 상황을 적어주세요." onChange={(value) => updateItemNote('currentStatus', value)} />
          </BaselineGroup>

          <BaselineGroup step={2} title="활동 중 안전 신호" caption="현재 증상이 심하면 119 또는 응급진료를 우선하고, 과거 신호가 있다면 고강도 촬영 전 의료기관 평가를 권합니다. TEAM CHIU는 연결을 지원합니다.">
            <div className="health-choice-row">
              <Pill active={baseline.exertionalWarningSigns?.includes(NONE_VALUE) ?? false} label={NONE_VALUE} onClick={() => toggleExclusiveList('exertionalWarningSigns', NONE_VALUE)} />
              {exertionalWarningOptions.map(item => <Pill key={item} active={baseline.exertionalWarningSigns?.includes(item) ?? false} label={item} onClick={() => toggleExclusiveList('exertionalWarningSigns', item)} />)}
            </div>
            {(baseline.exertionalWarningSigns ?? []).some(item => item !== NONE_VALUE) && (
              <div className="health-safety-alert" role="alert">
                지금 흉통·실신·심한 호흡곤란이 있으면 앱 입력보다 119 또는 응급진료를 우선하세요.
              </div>
            )}
            <ItemNote value={baseline.itemNotes?.exertionalSafety ?? ''} placeholder="활동할 때 나타나는 다른 이상 신호를 적어주세요." onChange={(value) => updateItemNote('exertionalSafety', value)} />
          </BaselineGroup>

          <BaselineGroup step={3} title="반복 통증·부상 부위" caption="같은 부위가 되풀이되거나 작업 강도에 따라 악화되는지 확인합니다.">
            <div className="health-choice-row">
              <Pill active={baseline.recurringPainStatus === 'none'} label={NONE_VALUE} onClick={() => updateBaseline({ recurringPainStatus: 'none', recurringPainAreas: [] })} />
              <Pill active={baseline.recurringPainStatus === 'present'} label="있음" onClick={() => updateBaseline({ recurringPainStatus: 'present' })} />
            </div>
            {baseline.recurringPainStatus === 'present' && <div className="health-choice-row">
              {painAreaOptions.map(area => {
                const active = baseline.recurringPainAreas?.includes(area) ?? false;
                return <Pill key={area} active={active} label={area} onClick={() => updateBaseline({ recurringPainAreas: active ? (baseline.recurringPainAreas ?? []).filter(item => item !== area) : [...(baseline.recurringPainAreas ?? []), area] })} />;
              })}
            </div>}
            <ItemNote value={baseline.itemNotes?.recurringPain ?? ''} placeholder="목록에 없는 부위나 통증 패턴을 적어주세요." onChange={(value) => updateItemNote('recurringPain', value)} />
          </BaselineGroup>

          <BaselineGroup step={4} title="큰 부상·수술·머리 충격 이력" caption="골절, 수술, 뇌진탕과 복귀 후 남은 증상을 확인합니다.">
            <div className="health-choice-row">
              <Pill active={baseline.significantHistoryStatus === 'none'} label={NONE_VALUE} onClick={() => updateBaseline({ significantHistoryStatus: 'none', medicalHistory: '' })} />
              <Pill active={baseline.significantHistoryStatus === 'present'} label="있음" onClick={() => updateBaseline({ significantHistoryStatus: 'present' })} />
            </div>
            {baseline.significantHistoryStatus === 'present' && <TextArea label="과거 이력" value={baseline.medicalHistory ?? ''} placeholder="종류·부위·시기·현재 남은 제한" onChange={(value) => updateBaseline({ medicalHistory: value })} />}
            <ItemNote value={baseline.itemNotes?.significantHistory ?? ''} placeholder="그 밖의 중요한 부상·시술·후유증을 적어주세요." onChange={(value) => updateItemNote('significantHistory', value)} />
          </BaselineGroup>

          <BaselineGroup step={5} title="질환·약·알레르기" caption="촬영 환경과 회복에 영향을 줄 수 있는 의료 정보를 확인합니다.">
            <div className="health-choice-row">
              <Pill active={baseline.medicalStatus === 'none'} label={NONE_VALUE} onClick={() => updateBaseline({ medicalStatus: 'none', chronicConditions: '', medications: '', allergies: '' })} />
              <Pill active={baseline.medicalStatus === 'present'} label="있음" onClick={() => updateBaseline({ medicalStatus: 'present' })} />
            </div>
            {baseline.medicalStatus === 'present' && <div className="health-profile-form-grid">
              <TextArea label="기저질환 / 만성질환" value={baseline.chronicConditions ?? ''} placeholder="천식, 빈혈, 위장질환 등" onChange={(value) => updateBaseline({ chronicConditions: value })} />
              <TextArea label="현재 복용약" value={baseline.medications ?? ''} placeholder="약 이름·복용 시간·촬영 중 주의사항" onChange={(value) => updateBaseline({ medications: value })} />
              <TextArea label="알레르기" value={baseline.allergies ?? ''} placeholder="약물·음식·환경 알레르기" onChange={(value) => updateBaseline({ allergies: value })} />
            </div>}
            <ItemNote value={baseline.itemNotes?.medical ?? ''} placeholder="목록에 없는 질환, 약물 반응, 민감성을 적어주세요." onChange={(value) => updateItemNote('medical', value)} />
          </BaselineGroup>

          <BaselineGroup step={6} title="촬영·훈련 부하와 제한" caption="최근 4주간 갑자기 늘어난 동작·시간·환경 노출을 확인합니다.">
            <div className="health-choice-row">
              <Pill active={baseline.workStatus === 'none'} label="변화·제한 없음" onClick={() => updateBaseline({ workStatus: 'none', workLimitations: '', recentLoadChanges: '' })} />
              <Pill active={baseline.workStatus === 'present'} label="있음" onClick={() => updateBaseline({ workStatus: 'present' })} />
            </div>
            {baseline.workStatus === 'present' && <div className="health-profile-form-grid">
              <TextArea label="최근 부하 변화" value={baseline.recentLoadChanges ?? ''} placeholder="액션·리허설·야간 촬영 등이 언제부터 얼마나 늘었는지" onChange={(value) => updateBaseline({ recentLoadChanges: value })} />
              <TextArea label="작업 제한 / 주의" value={baseline.workLimitations ?? ''} placeholder="피해야 할 동작·환경, 필요한 휴식" onChange={(value) => updateBaseline({ workLimitations: value })} />
            </div>}
            <ItemNote value={baseline.itemNotes?.workLoad ?? ''} placeholder="그 밖의 촬영·훈련 환경이나 필요한 지원을 적어주세요." onChange={(value) => updateItemNote('workLoad', value)} />
          </BaselineGroup>

          <BaselineGroup step={7} title="회복을 방해하는 반복 신호" caption="최근 한 달의 수면·피로·스트레스·영양 신호를 확인합니다.">
            <div className="health-choice-row">
              <Pill active={baseline.recoveryFactors?.includes(NONE_VALUE) ?? false} label={NONE_VALUE} onClick={() => toggleExclusiveList('recoveryFactors', NONE_VALUE)} />
              {recoveryFactorOptions.map(item => <Pill key={item} active={baseline.recoveryFactors?.includes(item) ?? false} label={item} onClick={() => toggleExclusiveList('recoveryFactors', item)} />)}
            </div>
            {(baseline.recoveryFactors?.includes('수면 문제') || baseline.recoveryFactors?.includes('높은 스트레스/불안') || baseline.recoveryFactors?.includes('기분 저하')) && <div className="health-profile-form-grid">
              <TextArea label="수면 참고" value={baseline.sleepConcerns ?? ''} placeholder="입면, 중간 각성, 야간 촬영 후 회복" onChange={(value) => updateBaseline({ sleepConcerns: value })} />
              <TextArea label="스트레스 참고" value={baseline.mentalStressSignals ?? ''} placeholder="악화 신호와 도움이 되는 회복 방식" onChange={(value) => updateBaseline({ mentalStressSignals: value })} />
            </div>}
            <ItemNote value={baseline.itemNotes?.recovery ?? ''} placeholder="그 밖의 회복 방해 요인이나 도움이 되는 방식을 적어주세요." onChange={(value) => updateItemNote('recovery', value)} />
          </BaselineGroup>

          <div className="health-emergency-field">
            <Field label="비상시 연락처 (선택)" value={baseline.emergencyContact ?? ''} placeholder="이름 / 관계 / 연락처" onChange={(value) => updateBaseline({ emergencyContact: value })} />
          </div>
        </div>
      </Panel>

      <Panel icon={CalendarPlus} title="건강 이벤트 히스토리" caption="건강검진, 병원 방문, 촬영 중 질환, 약 변경을 시간순으로 남깁니다.">
        <button type="button" onClick={addEvent} style={addButtonStyle}>
          <Plus size={14} /> 기록 추가
        </button>

        {events.length === 0 ? (
          <div style={{ marginTop: 12, border: '1px dashed var(--b-subtle)', borderRadius: 12, padding: 18, color: 'var(--t-muted)', fontSize: 12, textAlign: 'center' }}>
            아직 기록된 건강 이벤트가 없습니다.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
            {events.map(event => (
              <motion.div key={event.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={eventCardStyle}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
                  <Field label="날짜" type="date" value={event.date} onChange={(value) => updateEvent(event.id, { date: value })} />
                  <label style={fieldWrapStyle}>
                    <span className="instrument-label">유형</span>
                    <select value={event.type} onChange={(e) => updateEvent(event.id, { type: e.target.value as HealthEventEntry['type'] })} style={{ ...inputStyle, background: '#08090d' }}>
                      {(Object.keys(eventTypeLabels) as HealthEventEntry['type'][]).map(type => (
                        <option key={type} value={type}>{eventTypeLabels[type]}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div style={{ height: 10 }} />
                <Field label="제목" value={event.title} placeholder="예: 정기 건강검진, 내과 진료" onChange={(value) => updateEvent(event.id, { title: value })} />
                <div style={{ height: 10 }} />
                <TextArea label="요약" value={event.summary ?? ''} placeholder="증상, 진료 내용, 결과를 간단히 기록" onChange={(value) => updateEvent(event.id, { summary: value })} />
                <div style={{ height: 10 }} />
                <TextArea label="작업 영향 / 주의사항" value={event.workImpact ?? ''} placeholder="작업 강도, 휴식, 환경 노출과 관련된 주의사항" onChange={(value) => updateEvent(event.id, { workImpact: value })} />
                <div style={{ height: 10 }} />
                <TextArea label="후속 조치" value={event.followUp ?? ''} placeholder="재진, 약 복용 기간, 회복 계획" onChange={(value) => updateEvent(event.id, { followUp: value })} />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  {(Object.keys(visibilityLabels) as HealthEventEntry['visibility'][]).map(visibility => (
                    <Pill
                      key={visibility}
                      active={event.visibility === visibility}
                      label={visibilityLabels[visibility]}
                      onClick={() => updateEvent(event.id, { visibility })}
                    />
                  ))}
                </div>
                <button type="button" onClick={() => removeEvent(event.id)} style={deleteButtonStyle}>
                  <Trash2 size={12} /> 기록 삭제
                </button>
              </motion.div>
            ))}
          </div>
        )}
      </Panel>

      <section className="tactile-panel health-profile-disclaimer">
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <AlertTriangle size={17} color="var(--c-moderate)" style={{ marginTop: 1 }} />
          <p style={{ margin: 0, color: 'var(--t-secondary)', fontSize: 11.5, lineHeight: 1.65 }}>
            Actorology는 의료 진단이나 치료를 대신하지 않습니다. 급성 통증, 호흡곤란, 실신, 지속되는 증상은 의료진 상담을 우선하세요.
          </p>
        </div>
      </section>

      <button
        type="button"
        disabled={saving}
        onClick={save}
        style={{
          width: '100%',
          minHeight: 56,
          marginTop: 20,
          borderRadius: 14,
          border: '1px solid rgba(56, 189, 248, 0.45)',
          background: saving ? 'rgba(255,255,255,0.04)' : 'linear-gradient(135deg, rgba(56, 189, 248, 0.18) 0%, rgba(52, 211, 153, 0.18) 100%)',
          boxShadow: saving ? 'none' : '0 8px 32px rgba(56, 189, 248, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
          color: saving ? 'var(--t-muted)' : '#FFFFFF',
          fontWeight: 750,
          fontSize: 14.5,
          letterSpacing: '-0.01em',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          cursor: saving ? 'wait' : 'pointer',
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {saving ? <HeartPulse size={18} /> : <Save size={18} />}
        {saving ? '저장 중...' : '건강 프로필 저장'}
      </button>
    </main>
  );
}

function SummaryTile({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return (
    <div style={{
      minHeight: 74,
      borderRadius: 14,
      border: '1px solid rgba(255, 255, 255, 0.08)',
      background: 'rgba(255, 255, 255, 0.03)',
      padding: '14px 16px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: tone, fontSize: 22, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
        {label === '핵심기록' && value === '7/7' ? <CheckCircle2 size={18} /> : null}
        {value}
      </div>
      <div className="instrument-label" style={{ marginTop: 4, color: '#94A3B8', fontSize: 11.5, fontWeight: 600, letterSpacing: '0.04em' }}>{label}</div>
    </div>
  );
}

const fieldWrapStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  width: '100%',
};

const inputStyle: CSSProperties = {
  width: '100%',
  minHeight: 46,
  boxSizing: 'border-box',
  borderRadius: 12,
  border: '1px solid rgba(255, 255, 255, 0.12)',
  background: 'rgba(255, 255, 255, 0.035)',
  color: '#FFFFFF',
  padding: '0 14px',
  fontSize: 14,
  fontWeight: 500,
  lineHeight: 1.5,
  outline: 'none',
  transition: 'all 0.2s ease',
};

const addButtonStyle: CSSProperties = {
  width: '100%',
  minHeight: 42,
  borderRadius: 8,
  border: '1px solid rgba(126,241,196,0.18)',
  background: 'rgba(126,241,196,0.07)',
  color: 'var(--c-peak)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  fontSize: 12,
  fontWeight: 900,
  cursor: 'pointer',
};

const eventCardStyle: CSSProperties = {
  border: '1px solid var(--b-subtle)',
  borderRadius: 10,
  padding: 12,
  background: 'rgba(255,255,255,0.018)',
};

const deleteButtonStyle: CSSProperties = {
  width: '100%',
  minHeight: 34,
  marginTop: 10,
  borderRadius: 8,
  border: '1px solid rgba(255,116,137,0.18)',
  background: 'rgba(255,116,137,0.055)',
  color: 'var(--c-reset)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  fontSize: 11,
  fontWeight: 900,
  cursor: 'pointer',
};
