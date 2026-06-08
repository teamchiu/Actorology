export const CornerHUD = () => {
  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1000, overflow: 'hidden' }}>
      {/* Top Left: System ID */}
      <div style={{ position: 'absolute', top: 20, left: 24, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 4, height: 12, background: 'var(--c-recovery)', borderRadius: 1 }} />
          <span style={{ fontSize: 10, fontWeight: 900, color: 'var(--t-primary)', letterSpacing: '0.2em' }}>ACTOROLOGY_OS // ELITE_CORE</span>
        </div>
        <span style={{ fontSize: 8, fontWeight: 800, color: 'var(--t-muted)', marginLeft: 12 }}>ID: ACT-OPS-992-X</span>
      </div>

      {/* Top Right: Connection Status */}
      <div style={{ position: 'absolute', top: 20, right: 24, textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          <span style={{ fontSize: 10, fontWeight: 900, color: 'var(--c-recovery)', letterSpacing: '0.1em' }}>CHIU_SECURE_LINK</span>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--c-recovery)', boxShadow: '0 0 8px var(--c-recovery)' }} />
        </div>
        <span style={{ fontSize: 8, fontWeight: 800, color: 'var(--t-muted)' }}>LATENCY: 12MS // ENCRYPTION: AES-256</span>
      </div>

      {/* Bottom Left: Environment Metrics (Optional Visuals) */}
      <div style={{ position: 'absolute', bottom: 20, left: 24, opacity: 0.4 }}>
        <div style={{ fontSize: 8, fontWeight: 900, color: 'var(--t-primary)', letterSpacing: '0.1em', marginBottom: 4 }}>상태: 연결됨</div>
        <div style={{ width: 100, height: 1, background: 'linear-gradient(90deg, var(--c-recovery), transparent)' }} />
      </div>
    </div>
  );
};
