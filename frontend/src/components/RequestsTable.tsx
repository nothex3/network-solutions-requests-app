import type { RequestItem, RequestPriority, RequestStatus } from '../types/request';
import { PRIORITY_OPTIONS, STATUS_OPTIONS } from '../constants/options';

interface RequestsTableProps {
  items: RequestItem[];
  adminToken: string | null;
  updatingStatusIds: Set<number>;
  deletingRequestIds: Set<number>;
  statusErrors: Record<number, string>;
  deleteErrors: Record<number, string>;
  onStatusChange: (item: RequestItem, nextStatus: RequestStatus) => void;
  onDelete: (item: RequestItem) => void;
}

const statusLabelByValue = new Map<RequestStatus, string>(
  STATUS_OPTIONS.map((option) => [option.value, option.label]),
);

const priorityLabelByValue = new Map<RequestPriority, string>(
  PRIORITY_OPTIONS.map((option) => [option.value, option.label]),
);

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function RequestsTable({
  items,
  adminToken,
  updatingStatusIds,
  deletingRequestIds,
  statusErrors,
  deleteErrors,
  onStatusChange,
  onDelete,
}: RequestsTableProps) {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Заявка</th>
            <th>Статус</th>
            <th>Приоритет</th>
            <th>Создана</th>
            <th>Обновлена</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const isUpdatingStatus = updatingStatusIds.has(item.id);
            const isDeleting = deletingRequestIds.has(item.id);
            const isDone = item.status === 'done';
            const statusError = statusErrors[item.id];
            const deleteError = deleteErrors[item.id];

            return (
              <tr key={item.id}>
                <td className="muted">#{item.id}</td>
                <td>
                  <strong>{item.title}</strong>
                  {item.description ? <p>{item.description}</p> : <p className="muted">Без описания</p>}
                </td>
                <td>
                  <span className={`pill pill-status-${item.status}`}>
                    {statusLabelByValue.get(item.status) ?? item.status}
                  </span>
                </td>
                <td>
                  <span className={`pill pill-priority-${item.priority}`}>
                    {priorityLabelByValue.get(item.priority) ?? item.priority}
                  </span>
                </td>
                <td>{formatDateTime(item.created_at)}</td>
                <td>{formatDateTime(item.updated_at)}</td>
                <td className="table-actions-cell">
                  <div className="table-actions-stack">
                    <label className="status-control">
                      <span>Изменить статус</span>
                      <select
                        value={item.status}
                        disabled={isDone || isUpdatingStatus || isDeleting}
                        onChange={(event) => onStatusChange(item, event.target.value as RequestStatus)}
                        aria-label={`Изменить статус заявки ${item.id}`}
                      >
                        {STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button
                      type="button"
                      className="button-danger"
                      disabled={!adminToken || isDone || isDeleting}
                      onClick={() => onDelete(item)}
                    >
                      {isDeleting ? 'Удаляем...' : 'Удалить'}
                    </button>
                  </div>

                  {isUpdatingStatus ? <p className="row-hint">Сохраняем статус...</p> : null}
                  {isDone ? <p className="row-hint">Завершённую заявку нельзя изменить или удалить.</p> : null}
                  {!adminToken && !isDone ? <p className="row-hint">Удаление доступно после входа админа.</p> : null}
                  {statusError ? <p className="row-error">{statusError}</p> : null}
                  {deleteError ? <p className="row-error">{deleteError}</p> : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
