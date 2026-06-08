import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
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

type HealthForm = Omit<ActorHealthRecord, 'actorId' | 'updatedAt'>;

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm = (productionIds: string[] = []): HealthForm => ({
  productionIds,
  baseline: {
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
    shareWorkSummaryWithStaff: true,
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

function uid(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function Panel({ icon: Icon, title, caption, children }: { icon: LucideIcon; title: string; caption?: string; children: ReactNode }) {
  return (
    <section className="tactile-panel" style={{ padding: 18, marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 15 }}>
        <Icon size={18} color="var(--c-info)" style={{ marginTop: 1 }} />
        <div>
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 900 }}>{title}</h2>
          {caption && <p style={{ margin: '5px 0 0', color: 'var(--t-muted)', fontSize: 11, lineHeight: 1.45 }}>{caption}</p>}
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
      <span className="instrument-label">{label}</span>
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
      <span className="instrument-label">{label}</span>
      <textarea
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        style={{ ...inputStyle, minHeight: 82, height: 'auto', paddingTop: 12, lineHeight: 1.5, resize: 'vertical' }}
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
      className={`tactile-control ${checked ? 'is-active' : ''}`}
      style={{
        width: '100%',
        minHeight: 64,
        padding: '12px 14px',
        display: 'grid',
        gridTemplateColumns: '1fr 42px',
        gap: 12,
        alignItems: 'center',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <span>
        <span style={{ display: 'block', fontSize: 13, fontWeight: 900, color: 'var(--t-primary)' }}>{title}</span>
        <span style={{ display: 'block', marginTop: 4, fontSize: 11, lineHeight: 1.45, color: 'var(--t-muted)' }}>{caption}</span>
      </span>
      <span style={{
        width: 38,
        height: 24,
        borderRadius: 999,
        border: `1px solid ${checked ? 'rgba(126,241,196,0.5)' : 'var(--b-subtle)'}`,
        background: checked ? 'rgba(126,241,196,0.16)' : 'rgba(255,255,255,0.025)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        padding: 3,
      }}>
        <span style={{ width: 16, height: 16, borderRadius: 999, background: checked ? 'var(--c-peak)' : 'rgba(248,247,243,0.32)' }} />
      </span>
    </button>
  );
}

function Pill({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`tactile-control ${active ? 'is-active' : ''}`}
      style={{
        minHeight: 36,
        padding: '0 12px',
        borderRadius: 8,
        cursor: 'pointer',
        fontSize: 12,
        fontWeight: 850,
        color: active ? 'var(--t-primary)' : 'var(--t-secondary)',
      }}
    >
      {label}
    </button>
  );
}

export default function MyHealthProfilePage() {
  const { user, profile } = useAuthStore();
  const [form, setForm] = useState<HealthForm>(() => emptyForm(profile?.productionIds ?? []));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const summary = useMemo(() => summarizeActorHealthRecord({ actorId: user?.uid ?? '', ...form }), [form, user?.uid]);
  const consent = form.sharingConsent ?? emptyForm().sharingConsent!;
  const baseline = form.baseline ?? emptyForm().baseline!;
  const events = [...(form.healthEvents ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!user) return;
      setLoading(true);
      setError('');
      try {
        const record = await firebaseService.getActorHealthRecord(user.uid);
        if (cancelled) return;

        const productionIds = profile?.productionIds ?? (profile?.activeProductionId ? [profile.activeProductionId] : []);
        setForm({
          ...emptyForm(productionIds),
          ...(record ?? {}),
          productionIds: record?.productionIds?.length ? record.productionIds : productionIds,
          baseline: {
            ...emptyForm().baseline,
            ...(record?.baseline ?? {}),
          },
          sharingConsent: {
            ...emptyForm().sharingConsent,
            ...(record?.sharingConsent ?? {}),
          } as NonNullable<HealthForm['sharingConsent']>,
          injuryHistory: record?.injuryHistory ?? [],
          carePlans: record?.carePlans ?? [],
          treatmentLog: record?.treatmentLog ?? [],
          rehabProgress: record?.rehabProgress ?? [],
          healthEvents: record?.healthEvents ?? [],
        });
      } catch (err: any) {
        if (!cancelled) setError(err?.message || '건강 프로필을 불러오지 못했습니다.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [profile?.activeProductionId, profile?.productionIds, user]);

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
      sharingConsent: {
        ...(emptyForm().sharingConsent as NonNullable<HealthForm['sharingConsent']>),
        ...(prev.sharingConsent ?? {}),
        ...patch,
        agreedAt: new Date().toISOString(),
      },
    }));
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
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const productionIds = profile?.productionIds ?? (profile?.activeProductionId ? [profile.activeProductionId] : form.productionIds);
      const payload: HealthForm = {
        ...form,
        productionIds,
        baseline: {
          ...(form.baseline ?? {}),
          updatedAt: today(),
        },
      };

      await firebaseService.saveActorHealthRecord(user.uid, payload);
      setForm(payload);
      setMessage('건강 프로필이 저장되었습니다.');
    } catch (err: any) {
      setError(err?.message || '건강 프로필 저장에 실패했습니다.');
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
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(180deg, rgba(126,241,196,0.045) 0%, rgba(5,5,7,0) 260px)',
      color: 'var(--t-primary)',
      padding: '82px 18px 120px',
    }}>
      <header style={{ marginBottom: 18 }}>
        <span className="instrument-label">건강 프로필</span>
        <h1 style={{ margin: '8px 0 0', fontSize: 29, fontWeight: 620 }}>몸 상태의 기준점</h1>
        <p style={{ margin: '10px 0 0', fontSize: 12, lineHeight: 1.65, color: 'var(--t-muted)' }}>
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

      <section className="tactile-panel" style={{ padding: 16, marginBottom: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <SummaryTile label="기초정보" value={summary.baselineComplete ? '완료' : '대기'} tone={summary.baselineComplete ? 'var(--c-peak)' : 'var(--t-muted)'} />
          <SummaryTile label="히스토리" value={summary.healthEventCount} tone="var(--c-info)" />
          <SummaryTile label="주의영역" value={summary.riskAreas.length || 0} tone="var(--c-moderate)" />
        </div>
      </section>

      <Panel
        icon={ShieldCheck}
        title="민감 건강정보 동의"
        caption="세부 건강정보는 본인과 동의받은 지정 관리자만 볼 수 있고, 운영진에게는 필요한 작업 요약만 공유합니다."
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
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
            title="스태프에게 작업 요약 공개"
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

      <Panel icon={FileHeart} title="초기 건강 상태" caption="진단보다 현장에서 알아야 하는 조건과 반복 패턴을 중심으로 기록합니다.">
        <div style={{ display: 'grid', gap: 10 }}>
          <TextArea label="기저질환 / 만성질환" value={baseline.chronicConditions ?? ''} placeholder="예: 천식, 빈혈, 위장질환 등. 없으면 '없음'으로 남겨도 됩니다." onChange={(value) => updateBaseline({ chronicConditions: value })} />
          <TextArea label="과거 병력 / 수술 / 큰 부상" value={baseline.medicalHistory ?? ''} placeholder="작업 강도와 회복에 영향을 줄 수 있는 이력을 적어주세요." onChange={(value) => updateBaseline({ medicalHistory: value })} />
          <TextArea label="현재 복용약 / 영양제" value={baseline.medications ?? ''} placeholder="복용 중인 약, 복용 시간, 주의사항" onChange={(value) => updateBaseline({ medications: value })} />
          <TextArea label="알레르기 / 피해야 할 것" value={baseline.allergies ?? ''} placeholder="약물, 음식, 환경 알레르기" onChange={(value) => updateBaseline({ allergies: value })} />
          <div>
            <div className="instrument-label" style={{ marginBottom: 8 }}>반복 통증/주의 영역</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {painAreaOptions.map(area => {
                const active = baseline.recurringPainAreas?.includes(area) ?? false;
                return (
                  <Pill
                    key={area}
                    active={active}
                    label={area}
                    onClick={() => updateBaseline({
                      recurringPainAreas: active
                        ? (baseline.recurringPainAreas ?? []).filter(item => item !== area)
                        : [...(baseline.recurringPainAreas ?? []), area],
                    })}
                  />
                );
              })}
            </div>
          </div>
          <TextArea label="작업 제한 / 주의사항" value={baseline.workLimitations ?? ''} placeholder="예: 장시간 액션, 연기/먼지, 야외 추위, 야간 촬영 등" onChange={(value) => updateBaseline({ workLimitations: value })} />
          <TextArea label="수면 관련 이슈" value={baseline.sleepConcerns ?? ''} placeholder="입면 어려움, 중간 각성, 공연 전 불면 등" onChange={(value) => updateBaseline({ sleepConcerns: value })} />
          <TextArea label="스트레스/불안 신호" value={baseline.mentalStressSignals ?? ''} placeholder="컨디션 저하로 이어지는 신호나 회복에 도움이 되는 방식" onChange={(value) => updateBaseline({ mentalStressSignals: value })} />
          <Field label="응급 연락처" value={baseline.emergencyContact ?? ''} placeholder="이름 / 관계 / 연락처" onChange={(value) => updateBaseline({ emergencyContact: value })} />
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

      <section className="tactile-panel" style={{ padding: 16, marginBottom: 14 }}>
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
          minHeight: 52,
          borderRadius: 8,
          border: '1px solid rgba(126,241,196,0.22)',
          background: saving ? 'rgba(255,255,255,0.04)' : 'rgba(126,241,196,0.12)',
          color: saving ? 'var(--t-muted)' : 'var(--c-peak)',
          fontWeight: 950,
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 9,
          cursor: saving ? 'wait' : 'pointer',
        }}
      >
        {saving ? <HeartPulse size={17} /> : <Save size={17} />}
        {saving ? '저장 중...' : '건강 프로필 저장'}
      </button>
    </div>
  );
}

function SummaryTile({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return (
    <div style={{
      minHeight: 62,
      borderRadius: 8,
      border: '1px solid var(--b-subtle)',
      background: 'rgba(255,255,255,0.022)',
      padding: '11px 9px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: tone, fontSize: 17, fontWeight: 950 }}>
        {label === '기초정보' && value === '완료' ? <CheckCircle2 size={15} /> : null}
        {value}
      </div>
      <div className="instrument-label" style={{ marginTop: 5 }}>{label}</div>
    </div>
  );
}

const fieldWrapStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

const inputStyle: CSSProperties = {
  width: '100%',
  minHeight: 42,
  boxSizing: 'border-box',
  borderRadius: 8,
  border: '1px solid var(--b-subtle)',
  background: 'rgba(255,255,255,0.025)',
  color: 'var(--t-primary)',
  padding: '0 12px',
  fontSize: 13,
  fontWeight: 720,
  outline: 'none',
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
