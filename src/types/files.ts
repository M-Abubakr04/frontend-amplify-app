/** Gallery item (normalized for UI). API returns nested shape with top-level id, test_date, media_type, file: { id, file_name, path, thumbnail_path, ... }. */
export interface GalleryItem {
  id: number;
  name?: string;
  file_name?: string;
  path?: string;
  thumbnail_path?: string;
  created_at?: string;
  test_date?: string;
  format?: string;
  extension?: string;
  media_type?: string;
  size?: number;
  mime_type?: string;
  is_progress?: number;
}

/** Raw API item: data[] element from GET profile/:id/gallery */
export interface GalleryApiItem {
  id: number;
  test_date?: string;
  media_type?: string;
  is_progress?: number;
  file?: {
    id: number;
    file_name?: string;
    extension?: string;
    path?: string;
    thumbnail_path?: string;
    created_at?: string;
    updated_at?: string;
    user?: { id: number; first_name?: string; last_name?: string };
  };
  created_at?: string;
  updated_at?: string;
}

export interface GalleryMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number;
  to?: number;
  path?: string;
}

export interface GalleryListResponse {
  data: GalleryItem[];
  meta: GalleryMeta;
}

/** Upload-file response: POST /upload-file returns { data: { id, file_name, ... } } */
export interface UploadedFileResponse {
  data: {
    id: number;
    file_name?: string;
    name?: string;
    extension?: string;
    path?: string;
    thumbnail_path?: string;
  };
}

/** Legacy alias */
export type FileItem = GalleryItem;

export type FileListResponse = GalleryListResponse;

export interface UseProfileGalleryListParams {
  page?: number;
  perPage?: number;
  search?: string;
  sort?: string;
  dir?: "asc" | "desc";
  media_type?: "images" | "videos" | "documents";
}

export interface UpdateGalleryPayload {
  id: number;
  file_data: { id: number; name: string };
  test_date: string;
}
