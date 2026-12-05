import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ClipboardList,
  Plus,
  Save,
  ShieldAlert,
  Stethoscope,
  Target,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { apiClient } from '../../api/apiClient';
import { useAuthStore } from '../../stores/useAuthStore';
import type {
  ActorHealthRecord,
  ActorHealthSummary,
  CarePlan,
  InjuryHistoryEntry,
  RehabProgressEntry,
  TreatmentLogEntry,
} from '../../types';

type HealthPayload = Omit<ActorHealthRecord, 'actorId' | 'updatedAt'>;

const emptyPayload = (productionIds: string[] = []): HealthPayload => ({
  productionIds,
  injuryHistory: [],
  carePlans: [],
  treatmentLog: [],
  rehabProgress: [],
});

const injuryStatusOptions: InjuryHistoryEntry['status'][] = ['active', 'managed', 'resolved'];
const riskOptions: NonNullable<InjuryHistoryEntry['recurrenceRisk']>[] = ['low', 'medium', 'high'];
const careStatusOptions: CarePlan['status'][] = ['active', 'paused', 'completed'];
const treatmentTypeOptions: TreatmentLogEntry['type'][] = ['manual-therapy', 'rehab', 'medical', 'recovery', 'other'];
const rehabPhaseOptions: RehabProgressEntry['phase'][] = ['acute', 'restore-range', 'strength', 'return-to-work', 'maintenance'];

const optionLabels: Record<string, string> = {
  active: '진행 중',
  managed: '관리 중',
  resolved: '해결',
  paused: '보류',
  completed: '완료',
  low: '낮음',
  medium: '중간',
  high: '높음',
  'manual-therapy': '도수/수기',
  rehab: '재활',
  medical: '의료',
  recovery: '회복',
  other: '기타',
  acute: '급성기',
  'restore-range': '가동범위 회복',
  strength: '근력 회복',
  'return-to-work': '현장 복귀',
  maintenance: '유지 관리',
};

function uid(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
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

function TextArea({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span className="instrument-label">{label}</span>
      <textarea
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        style={{ ...inputStyle, height: 'auto', minHeight: 86, paddingTop: 12, lineHeight: 1.45, resize: 'vertical' }}
      />
    </label>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span className="instrument-label">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        style={{ ...inputStyle, background: '#08090d' }}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {optionLabels[option] ?? option}
          </option>
        ))}
      </select>
    </label>
  );
}

function Panel({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  return (
    <section className="tactile-panel" style={{ padding: 18, marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Icon size={16} color="var(--c-info)" />
        <h2 style={{ margin: 0, fontSize: 13, fontWeight: 900 }}>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function SummaryTile({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return (
    <div style={{
      minHeight: 66,
      borderRadius: 14,
      border: '1px solid var(--b-subtle)',
      background: 'rgba(255,255,255,0.02)',
      padding: '12px 10px',
    }}>
      <div style={{ fontSize: 20, fontWeight: 900, color: tone, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      <div className="instrument-label" style={{ marginTop: 5 }}>
        {label}
      </div>
    </div>
  );
}

export default function StaffActorHealthProfile() {
  const { actorId = '' } = useParams();
  const navigate = useNavigate();
  const productionIds = useAuthStore((state) => state.profile?.productionIds);
  const decodedActorId = decodeURIComponent(actorId);
  const [record, setRecord] = useState<HealthPayload>(() => emptyPayload(productionIds ?? []));
  const [summary, setSummary] = useState<ActorHealthSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedAt, setSavedAt] = useState('');

  const displayCode = useMemo(() => {
    if (decodedActorId.startsWith('ACT_')) return decodedActorId;
    return `ACT_${decodedActorId.slice(0, 6).toUpperCase()}`;
  }, [decodedActorId]);

  useEffect(() => {
    let cancelled = false;
    async function loadHealthRecord() {
      setLoading(true);
      setError('');
      try {
        const response = await apiClient(`/api/staff/actor/${encodeURIComponent(decodedActorId)}/health-record`);
        if (cancelled) return;
        const nextRecord = response.record ?? {};
        setRecord({
          productionIds: nextRecord.productionIds ?? productionIds ?? [],
          injuryHistory: nextRecord.injuryHistory ?? [],
          carePlans: nextRecord.carePlans ?? [],
          treatmentLog: nextRecord.treatmentLog ?? [],
          rehabProgress: nextRecord.rehabProgress ?? [],
        });
        setSummary(response.health_summary ?? null);
      } catch (err: unknown) {
        const e = err as Error;
        if (!cancelled) setError(e?.message || '배우 건강 프로필을 불러오지 못했습니다.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadHealthRecord();
    return () => { cancelled = true; };
  }, [decodedActorId, productionIds]);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const response = await apiClient(`/api/staff/actor/${encodeURIComponent(decodedActorId)}/health-record`, {
        method: 'PUT',
        body: JSON.stringify(record),
      });
      setSummary(response.health_summary ?? summary);
      setSavedAt(new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }));
    } catch (err: unknown) {
      const e = err as Error;
      setError(e?.message || '배우 건강 프로필을 저장하지 못했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const updateInjury = (id: string, patch: Partial<InjuryHistoryEntry>) => {
    setRecord(prev => ({
      ...prev,
      injuryHistory: prev.injuryHistory.map(item => item.id === id ? { ...item, ...patch } : item),
    }));
  };

  const updateCarePlan = (id: string, patch: Partial<CarePlan>) => {
    setRecord(prev => ({
      ...prev,
      carePlans: prev.carePlans.map(item => item.id === id ? { ...item, ...patch } : item),
    }));
  };

  const updateTreatment = (id: string, patch: Partial<TreatmentLogEntry>) => {
    setRecord(prev => ({
      ...prev,
      treatmentLog: prev.treatmentLog.map(item => item.id === id ? { ...item, ...patch } : item),
    }));
  };

  const updateRehab = (id: string, patch: Partial<RehabProgressEntry>) => {
    setRecord(prev => ({
      ...prev,
      rehabProgress: prev.rehabProgress.map(item => item.id === id ? { ...item, ...patch } : item),
    }));
  };

  if (loading) {
    return (
      <main style={{ minHeight: '100vh', background: 'var(--bg-core)', padding: '38px 20px 100px', color: '#fff' }}>
        <div className="skeleton" style={{ height: 80, borderRadius: 18, marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 220, borderRadius: 18, marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 220, borderRadius: 18 }} />
      </main>
    );
  }

  return (
    <main style={{ minHeight: '100vh', background: 'var(--bg-core)', color: 'var(--t-primary)', padding: '84px 18px 110px' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
        <button
          type="button"
          onClick={() => navigate('/staff')}
          style={iconButtonStyle}
          aria-label="뒤로"
        >
          <ArrowLeft size={16} />
        </button>
        <div style={{ flex: 1 }}>
          <div className="instrument-label" style={{ color: 'var(--c-info)' }}>
            배우 건강 프로필
          </div>
          <h1 style={{ margin: '5px 0 0', fontSize: 22, fontWeight: 900, color: 'var(--t-primary)' }}>{displayCode}</h1>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="tactile-control"
          style={{
            minWidth: 78,
            height: 38,
            borderColor: 'rgba(0,242,96,0.18)',
            background: saving ? 'rgba(255,255,255,0.04)' : 'rgba(0,242,96,0.08)',
            color: saving ? 'var(--t-muted)' : 'var(--c-peak)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
            cursor: saving ? 'default' : 'pointer',
          }}
        >
          <Save size={13} /> {saving ? '저장 중' : '저장'}
        </button>
      </header>

      {error && (
        <div style={{
          background: 'rgba(255,51,102,0.06)',
          border: '1px solid rgba(255,51,102,0.22)',
          borderLeft: '3px solid var(--c-reset)',
          borderRadius: 14,
          padding: 13,
          color: '#FF6B8A',
          fontSize: 12,
          lineHeight: 1.5,
          marginBottom: 14,
        }}>
          {error}
        </div>
      )}

      <section className="tactile-panel" style={{ padding: 16, marginBottom: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <SummaryTile label="부상 이력" value={summary?.injuryCount ?? record.injuryHistory.length} tone="var(--c-moderate)" />
          <SummaryTile label="관리 계획" value={summary?.activeCarePlanCount ?? record.carePlans.filter(plan => plan.status === 'active').length} tone="var(--c-info)" />
          <SummaryTile label="재활 단계" value={summary?.rehabPhase ? (optionLabels[summary.rehabPhase] ?? summary.rehabPhase) : '--'} tone="var(--c-peak)" />
        </div>
        <div style={{ marginTop: 12, color: 'var(--t-muted)', fontSize: 11, lineHeight: 1.55 }}>
          {savedAt ? `${savedAt} 저장됨. ` : ''}이 프로필은 일일 컨디션 신호를 부상 이력, 치료 기록, 관리 액션과 연결합니다.
        </div>
      </section>

      <Panel title="부상 이력" icon={ShieldAlert}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {record.injuryHistory.map((injury) => (
            <motion.div key={injury.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={recordCardStyle}>
              <div style={twoColumnGridStyle}>
                <Field label="부위" value={injury.area} placeholder="오른쪽 발목" onChange={(value) => updateInjury(injury.id, { area: value })} />
                <SelectField label="상태" value={injury.status} options={injuryStatusOptions} onChange={(value) => updateInjury(injury.id, { status: value })} />
                <Field label="진단/소견" value={injury.diagnosis ?? ''} placeholder="염좌, 건병증 등" onChange={(value) => updateInjury(injury.id, { diagnosis: value })} />
                <SelectField label="재발 위험" value={injury.recurrenceRisk ?? 'medium'} options={riskOptions} onChange={(value) => updateInjury(injury.id, { recurrenceRisk: value })} />
                <Field label="발생일" type="date" value={injury.occurredAt ?? ''} onChange={(value) => updateInjury(injury.id, { occurredAt: value })} />
                <Field label="발생 원인" value={injury.mechanism ?? ''} placeholder="충돌, 반복 발차기 등" onChange={(value) => updateInjury(injury.id, { mechanism: value })} />
              </div>
              <TextArea label="메모" value={injury.notes ?? ''} placeholder="불편한 동작, 이전 치료, 주의사항" onChange={(value) => updateInjury(injury.id, { notes: value })} />
              <button type="button" onClick={() => setRecord(prev => ({ ...prev, injuryHistory: prev.injuryHistory.filter(item => item.id !== injury.id) }))} style={deleteButtonStyle}>
                <Trash2 size={12} /> 제거
              </button>
            </motion.div>
          ))}
          <button type="button" onClick={() => setRecord(prev => ({ ...prev, injuryHistory: [...prev.injuryHistory, { id: uid('injury'), area: '', status: 'managed', recurrenceRisk: 'medium' }] }))} style={addButtonStyle}>
            <Plus size={14} /> 부상 이력 추가
          </button>
        </div>
      </Panel>

      <Panel title="관리 계획" icon={ClipboardList}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {record.carePlans.map((plan) => (
            <motion.div key={plan.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={recordCardStyle}>
              <div style={twoColumnGridStyle}>
                <Field label="제목" value={plan.title} placeholder="무릎 부하 관리" onChange={(value) => updateCarePlan(plan.id, { title: value })} />
                <SelectField label="상태" value={plan.status} options={careStatusOptions} onChange={(value) => updateCarePlan(plan.id, { status: value })} />
              </div>
              <Field label="관리 부위" value={plan.focusAreas.join(', ')} placeholder="무릎, 고관절, 허리" onChange={(value) => updateCarePlan(plan.id, { focusAreas: value.split(',').map(item => item.trim()).filter(Boolean) })} />
              <div style={{ height: 10 }} />
              <TextArea label="제한 사항" value={(plan.restrictions ?? []).join('\n')} placeholder="반복 점프 금지&#10;부하가 큰 깊은 무릎 굴곡 제한" onChange={(value) => updateCarePlan(plan.id, { restrictions: value.split('\n').map(item => item.trim()).filter(Boolean) })} />
              <div style={{ height: 10 }} />
              <TextArea label="일일 액션" value={(plan.dailyActions ?? []).join('\n')} placeholder="워밍업 12분&#10;불편감 5 이상이면 액션 장면 전 확인" onChange={(value) => updateCarePlan(plan.id, { dailyActions: value.split('\n').map(item => item.trim()).filter(Boolean) })} />
              <button type="button" onClick={() => setRecord(prev => ({ ...prev, carePlans: prev.carePlans.filter(item => item.id !== plan.id) }))} style={deleteButtonStyle}>
                <Trash2 size={12} /> 제거
              </button>
            </motion.div>
          ))}
          <button type="button" onClick={() => setRecord(prev => ({ ...prev, carePlans: [...prev.carePlans, { id: uid('care'), title: '', status: 'active', focusAreas: [], dailyActions: [] }] }))} style={addButtonStyle}>
            <Plus size={14} /> 관리 계획 추가
          </button>
        </div>
      </Panel>

      <Panel title="치료 기록" icon={Stethoscope}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {record.treatmentLog.map((entry) => (
            <motion.div key={entry.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={recordCardStyle}>
              <div style={twoColumnGridStyle}>
                <Field label="날짜" type="date" value={entry.performedAt} onChange={(value) => updateTreatment(entry.id, { performedAt: value })} />
                <SelectField label="유형" value={entry.type} options={treatmentTypeOptions} onChange={(value) => updateTreatment(entry.id, { type: value })} />
                <Field label="부위" value={entry.area ?? ''} placeholder="목, 어깨, 허리" onChange={(value) => updateTreatment(entry.id, { area: value })} />
                <Field label="제공자" value={entry.provider ?? ''} placeholder="트레이너 / 병원" onChange={(value) => updateTreatment(entry.id, { provider: value })} />
              </div>
              <TextArea label="요약" value={entry.summary ?? ''} placeholder="치료 내용, 반응, 다음 관리 지시" onChange={(value) => updateTreatment(entry.id, { summary: value })} />
              <button type="button" onClick={() => setRecord(prev => ({ ...prev, treatmentLog: prev.treatmentLog.filter(item => item.id !== entry.id) }))} style={deleteButtonStyle}>
                <Trash2 size={12} /> 제거
              </button>
            </motion.div>
          ))}
          <button type="button" onClick={() => setRecord(prev => ({ ...prev, treatmentLog: [...prev.treatmentLog, { id: uid('treat'), type: 'rehab', performedAt: new Date().toISOString().slice(0, 10) }] }))} style={addButtonStyle}>
            <Plus size={14} /> 치료 기록 추가
          </button>
        </div>
      </Panel>

      <Panel title="재활 진행" icon={Target}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {record.rehabProgress.map((entry) => (
            <motion.div key={entry.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={recordCardStyle}>
              <div style={twoColumnGridStyle}>
                <Field label="부위" value={entry.area} placeholder="왼쪽 어깨" onChange={(value) => updateRehab(entry.id, { area: value })} />
                <SelectField label="단계" value={entry.phase} options={rehabPhaseOptions} onChange={(value) => updateRehab(entry.id, { phase: value })} />
                <Field label="진행률" type="number" value={entry.progress} onChange={(value) => updateRehab(entry.id, { progress: Math.max(0, Math.min(100, Number(value) || 0)) })} />
                <Field label="업데이트" type="date" value={entry.updatedAt} onChange={(value) => updateRehab(entry.id, { updatedAt: value })} />
              </div>
              <TextArea label="복귀 기준" value={(entry.criteria ?? []).join('\n')} placeholder="통증 없는 가동범위&#10;단일 다리 컨트롤&#10;반복 테이크 허용" onChange={(value) => updateRehab(entry.id, { criteria: value.split('\n').map(item => item.trim()).filter(Boolean) })} />
              <button type="button" onClick={() => setRecord(prev => ({ ...prev, rehabProgress: prev.rehabProgress.filter(item => item.id !== entry.id) }))} style={deleteButtonStyle}>
                <Trash2 size={12} /> 제거
              </button>
            </motion.div>
          ))}
          <button type="button" onClick={() => setRecord(prev => ({ ...prev, rehabProgress: [...prev.rehabProgress, { id: uid('rehab'), area: '', phase: 'maintenance', progress: 50, updatedAt: new Date().toISOString().slice(0, 10) }] }))} style={addButtonStyle}>
            <Plus size={14} /> 재활 기록 추가
          </button>
        </div>
      </Panel>
    </main>
  );
}

const inputStyle: CSSProperties = {
  height: 42,
  borderRadius: 10,
  border: '1px solid var(--b-subtle)',
  background: 'rgba(255,255,255,0.025)',
  color: 'var(--t-primary)',
  padding: '0 12px',
  fontSize: 13,
  fontWeight: 700,
  outline: 'none',
};

const iconButtonStyle: CSSProperties = {
  width: 38,
  height: 38,
  borderRadius: 10,
  border: '1px solid var(--b-subtle)',
  background: 'rgba(255,255,255,0.025)',
  color: 'var(--t-secondary)',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
};

const recordCardStyle: CSSProperties = {
  border: '1px solid var(--b-subtle)',
  borderRadius: 14,
  padding: 12,
  background: 'rgba(255,255,255,0.018)',
};

const twoColumnGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 10,
  marginBottom: 10,
};

const addButtonStyle: CSSProperties = {
  height: 42,
  borderRadius: 12,
  border: '1px solid rgba(0,242,96,0.14)',
  background: 'rgba(0,242,96,0.055)',
  color: 'var(--c-peak)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  fontFamily: 'var(--font-mono)',
  fontSize: 10,
  fontWeight: 900,
  letterSpacing: '0.08em',
  cursor: 'pointer',
};

const deleteButtonStyle: CSSProperties = {
  marginTop: 10,
  height: 32,
  borderRadius: 9,
  border: '1px solid rgba(255,80,100,0.16)',
  background: 'rgba(255,80,100,0.045)',
  color: 'rgba(255,105,125,0.9)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 7,
  fontFamily: 'var(--font-mono)',
  fontSize: 9,
  fontWeight: 900,
  letterSpacing: '0.08em',
  cursor: 'pointer',
};
