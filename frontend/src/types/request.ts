export type RequestStatus = 'new' | 'in_progress' | 'done';
export type RequestPriority = 'low' | 'normal' | 'high';
export type RequestSortField = 'created_at' | 'priority';
export type SortOrder = 'asc' | 'desc';

export interface RequestItem {
  id: number;
  title: string;
  description: string | null;
  status: RequestStatus;
  priority: RequestPriority;
  created_at: string;
  updated_at: string;
}

export interface RequestItemListResponse {
  items: RequestItem[];
  total: number;
  limit: number;
  offset: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface RequestItemCreatePayload {
  title: string;
  description?: string | null;
  priority: RequestPriority;
}

export interface RequestItemStatusPayload {
  status: RequestStatus;
}

export interface RequestListParams {
  status?: RequestStatus;
  priority?: RequestPriority;
  search?: string;
  sort_by?: RequestSortField;
  sort_order?: SortOrder;
  limit?: number;
  offset?: number;
}
