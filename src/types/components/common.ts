export type ViewMode = "list" | "grid";

export type LegalType = "terms" | "privacy" | null;

export type OnlineStatusContextValue = {
  online: boolean;
  syncing: boolean;
  pic: number;
  setPic: React.Dispatch<React.SetStateAction<number>>;
};
