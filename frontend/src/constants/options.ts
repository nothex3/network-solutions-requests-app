import type { RequestPriority, RequestSortField, RequestStatus, SortOrder } from '../types/request';

export const STATUS_OPTIONS: Array<{ value: RequestStatus; label: string }> = [
  { value: 'new', label: 'Новая' },
  { value: 'in_progress', label: 'В работе' },
  { value: 'done', label: 'Завершена' },
];

export const PRIORITY_OPTIONS: Array<{ value: RequestPriority; label: string }> = [
  { value: 'low', label: 'Низкий' },
  { value: 'normal', label: 'Обычный' },
  { value: 'high', label: 'Высокий' },
];

export const SORT_FIELD_OPTIONS: Array<{ value: RequestSortField; label: string }> = [
  { value: 'created_at', label: 'Дата создания' },
  { value: 'priority', label: 'Приоритет' },
];

export const SORT_ORDER_OPTIONS: Array<{ value: SortOrder; label: string }> = [
  { value: 'desc', label: 'По убыванию' },
  { value: 'asc', label: 'По возрастанию' },
];
