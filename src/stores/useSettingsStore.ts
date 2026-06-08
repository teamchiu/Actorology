import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Lang = 'ko' | 'en';
type Theme = 'dark' | 'light';

interface SettingsState {
  lang: Lang;
  theme: Theme;
  activeProductionId: string; // 현재 참여 중인 작품 ID
  setLang: (lang: Lang) => void;
  setTheme: (theme: Theme) => void;
  setActiveProductionId: (id: string) => void;
  toggleLang: () => void;
  toggleTheme: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      lang: 'ko',
      theme: 'dark',
      activeProductionId: 'DEFAULT_PROD',
      setLang: (lang) => set({ lang }),
      setTheme: (theme) => set({ theme }),
      setActiveProductionId: (activeProductionId) => set({ activeProductionId }),
      toggleLang: () => set({ lang: get().lang === 'ko' ? 'en' : 'ko' }),
      toggleTheme: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }),
    }),
    { name: 'actorology-settings' }
  )
);
