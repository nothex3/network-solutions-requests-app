import type {
  RequestPriority,
  RequestSortField,
  RequestStatus,
  SortOrder,
} from '../types/request';
import {
  PRIORITY_OPTIONS,
  SORT_FIELD_OPTIONS,
  SORT_ORDER_OPTIONS,
  STATUS_OPTIONS,
} from '../constants/options';

export interface RequestFiltersValue {
  search: string;
  status: RequestStatus | '';
  priority: RequestPriority | '';
  sort_by: RequestSortField;
  sort_order: SortOrder;
}

interface RequestFiltersProps {
  value: RequestFiltersValue;
  isLoading: boolean;
  onChange: (nextValue: RequestFiltersValue) => void;
  onRefresh: () => void;
}

export function RequestFilters({ value, isLoading, onChange, onRefresh }: RequestFiltersProps) {
  function updateFilter<Key extends keyof RequestFiltersValue>(
    key: Key,
    nextValue: RequestFiltersValue[Key],
  ) {
    onChange({ ...value, [key]: nextValue });
  }

  return (
    <div className="toolbar" aria-label="Фильтры списка заявок">
      <label className="toolbar-search">
        Поиск
        <input
          type="search"
          placeholder="Поиск по title и description"
          value={value.search}
          onChange={(event) => updateFilter('search', event.target.value)}
        />
      </label>

      <label>
        Статус
        <select
          value={value.status}
          onChange={(event) => updateFilter('status', event.target.value as RequestStatus | '')}
        >
          <option value="">Все</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Приоритет
        <select
          value={value.priority}
          onChange={(event) => updateFilter('priority', event.target.value as RequestPriority | '')}
        >
          <option value="">Все</option>
          {PRIORITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Сортировка
        <select
          value={value.sort_by}
          onChange={(event) => updateFilter('sort_by', event.target.value as RequestSortField)}
        >
          {SORT_FIELD_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        Порядок
        <select
          value={value.sort_order}
          onChange={(event) => updateFilter('sort_order', event.target.value as SortOrder)}
        >
          {SORT_ORDER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <button type="button" onClick={onRefresh} disabled={isLoading}>
        Обновить
      </button>
    </div>
  );
}
