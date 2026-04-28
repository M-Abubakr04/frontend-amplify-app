export type ReportSortColumn = "category" | "name" | "test_date";

export interface ReportItem {
  metric: string;
  category: string;
  name: string;
  test_date: string;
}

export interface ReportListResponse {
  data: {
    value: ReportItem[];
  };
}

export interface ReportPdfResponse {
  data: {
    path: string;
  };
}
