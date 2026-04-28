export interface DemoItem {
  id: string;
  text: string;
  updatedAt: string;
}

export interface DemoItemApi {
  id: string;
  text: string;
  updatedAt: string;
}

export interface CreateDemoItemPayload {
  text: string;
}

export interface DemoItemView {
  id: number;
  text: string;
  synced: boolean;
}

export interface DemoItemsState {
  items: DemoItemView[];
  pendingCount: number;
}
