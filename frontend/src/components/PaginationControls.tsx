interface PaginationControlsProps {
  limit: number;
  offset: number;
  total: number;
  hasNext: boolean;
  hasPrevious: boolean;
  isLoading: boolean;
  onLimitChange: (limit: number) => void;
  onOffsetChange: (offset: number) => void;
}

const LIMIT_OPTIONS = [5, 10, 20, 50];

export function PaginationControls({
  limit,
  offset,
  total,
  hasNext,
  hasPrevious,
  isLoading,
  onLimitChange,
  onOffsetChange,
}: PaginationControlsProps) {
  const currentPage = total === 0 ? 0 : Math.floor(offset / limit) + 1;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + limit, total);

  return (
    <div className="pagination">
      <div className="pagination-info">
        <strong>
          {from}–{to}
        </strong>{' '}
        из {total}
        <span>
          Страница {currentPage} из {totalPages}
        </span>
      </div>

      <label className="pagination-limit">
        На странице
        <select
          value={limit}
          onChange={(event) => onLimitChange(Number(event.target.value))}
          disabled={isLoading}
        >
          {LIMIT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>

      <div className="pagination-actions">
        <button
          type="button"
          className="button-secondary"
          onClick={() => onOffsetChange(Math.max(0, offset - limit))}
          disabled={isLoading || !hasPrevious}
        >
          Назад
        </button>
        <button
          type="button"
          className="button-secondary"
          onClick={() => onOffsetChange(offset + limit)}
          disabled={isLoading || !hasNext}
        >
          Вперёд
        </button>
      </div>
    </div>
  );
}
