// SSOT: Vanilla DOM manipulation for 0-second latency, avoiding React render cycles.
export const setPrivacyShield = (show: boolean) => {
  const shield = document.getElementById('privacy-shield');
  if (shield) {
    shield.style.display = show ? 'flex' : 'none';
  }
};
