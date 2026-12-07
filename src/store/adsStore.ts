import { create } from "zustand";

interface AdsState {
  canRequestAds: boolean;
  sdkInitialized: boolean;

  setCanRequestAds: (value: boolean) => void;
  setSdkInitialized: (value: boolean) => void;
}

export const useAdsStore = create<AdsState>((set) => ({
  canRequestAds: false,
  sdkInitialized: false,

  setCanRequestAds: (value) => set({ canRequestAds: value }),

  setSdkInitialized: (value) => set({ sdkInitialized: value }),
}));
