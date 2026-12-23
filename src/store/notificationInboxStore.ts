import { create } from "zustand";

type NotificationInboxState = {
  refreshRevision: number;
  pendingOpen: string | null;
  requestRefresh: () => void;
  requestOpen: (requestId: string) => void;
  consumeOpen: (requestId: string) => void;
};

export const useNotificationInboxStore = create<NotificationInboxState>(
  (set) => ({
    refreshRevision: 0,
    pendingOpen: null,
    requestRefresh: () =>
      set((state) => ({
        refreshRevision: state.refreshRevision + 1,
      })),
    requestOpen: (requestId) => set({ pendingOpen: requestId }),
    consumeOpen: (requestId) =>
      set((state) =>
        state.pendingOpen === requestId ? { pendingOpen: null } : state,
      ),
  }),
);
