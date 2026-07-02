import { apiRequest } from './client';
import type { AdminLoginPayload, TokenResponse } from '../types/auth';

export function loginAdmin(payload: AdminLoginPayload): Promise<TokenResponse> {
  return apiRequest<TokenResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
