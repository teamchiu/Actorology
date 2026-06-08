import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, LogOut, Clock, Terminal, Zap } from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { firebaseService } from '../../services/firebaseService';

export function AwaitingApproval() {
  const { user, profile, logout } = useAuthStore();
  const [approving, setApproving] = useState(false);

  const handleDevApprove = async () => {
    if (!user) return;
    setApproving(true);
    try {
      await firebaseService.syncUserProfile(user.uid, { status: 'approved' });
      window.location.reload();
    } catch (err: any) {
      console.error('[DevApprove] Failed:', err);
      alert(`승인 처리에 실패했습니다: ${err.message || err}`);
    } finally {
      setApproving(false);
    }
  };

  const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 28,
      width: '100%',
      maxWidth: 380,
      margin: '0 auto',
      padding: '0 24px',
      textAlign: 'center',
    }}>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <motion.div
          animate={{ opacity: [0.62, 1, 0.62] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          className="tactile-panel"
          style={{
            width: 82,
            height: 82,
            display: 'grid',
            placeItems: 'center',
            color: 'var(--c-moderate)',
          }}
        >
          <Clock size={32} />
        </motion.div>
      </div>

      <div>
        <span className="instrument-label">접근 승인 대기</span>
        <h2 style={{ fontSize: 25, fontWeight: 650, color: 'var(--t-primary)', margin: '10px 0 12px' }}>
          계정 확인 중입니다.
        </h2>
        <p style={{ fontSize: 14, color: 'var(--t-secondary)', lineHeight: 1.65, margin: 0 }}>
          등록은 완료되었습니다.<br />
          <span style={{ color: 'var(--c-peak)', fontWeight: 820 }}>{profile?.displayName || '사용자'}</span>님의
          프로덕션 접근 권한을 관리자가 확인하면 바로 사용할 수 있습니다.
        </p>
      </div>

      <div className="tactile-panel" style={{ padding: 22, textAlign: 'left' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <ShieldAlert size={16} color="var(--c-moderate)" />
          <span style={{ fontSize: 12, fontWeight: 850, color: 'var(--t-primary)' }}>데이터 보호 절차</span>
        </div>
        <p style={{ fontSize: 12, color: 'var(--t-muted)', lineHeight: 1.6, margin: 0 }}>
          Actorology는 배우의 컨디션, 부상 이력, 관리 기록을 프로덕션 단위로 분리합니다.
          접근 권한이 승인되기 전에는 건강 데이터가 공유되지 않습니다.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {isLocalhost && (
          <button
            onClick={handleDevApprove}
            disabled={approving}
            className="tactile-control"
            style={{
              width: '100%',
              minHeight: 52,
              color: 'var(--c-peak)',
              cursor: approving ? 'wait' : 'pointer',
              fontSize: 13,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            <Zap size={16} fill="currentColor" />
            {approving ? '승인 처리 중...' : '개발 모드: 즉시 승인'}
          </button>
        )}

        <button
          onClick={logout}
          className="tactile-control"
          style={{
            width: '100%',
            minHeight: 52,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 900,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
          }}
        >
          <LogOut size={16} />
          로그아웃
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, opacity: 0.14, marginTop: 10, justifyContent: 'center' }}>
        <Terminal size={12} />
        <span style={{ fontSize: 8, fontWeight: 900 }}>ACTOROLOGY ACCESS</span>
      </div>
    </div>
  );
}
