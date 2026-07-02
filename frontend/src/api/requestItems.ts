import { apiRequest } from './client';
import type {
  RequestItem,
  RequestItemCreatePayload,
  RequestItemListResponse,
  RequestItemStatusPayload,
  RequestListParams,
} from '../types/request';

function buildQuery(params: RequestListParams): string {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();
  return queryString ? `?${queryString}` : '';
}

export function getRequestItems(params: RequestListParams = {}): Promise<RequestItemListResponse> {
  return apiRequest<RequestItemListResponse>(`/requests${buildQuery(params)}`);
}

export function createRequestItem(payload: RequestItemCreatePayload): Promise<RequestItem> {
  return apiRequest<RequestItem>('/requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateRequestItemStatus(
  id: number,
  payload: RequestItemStatusPayload,
): Promise<RequestItem> {
  return apiRequest<RequestItem>(`/requests/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteRequestItem(id: number, token: string): Promise<void> {
  return apiRequest<void>(`/requests/${id}`, {
    method: 'DELETE',
    token,
  });
}
