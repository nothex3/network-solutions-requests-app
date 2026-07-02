import { useCallback, useEffect, useMemo, useState } from 'react';

import { deleteRequestItem, getRequestItems, updateRequestItemStatus } from './api/requestItems';
import { ApiError } from './api/client';
import { AppHeader } from './components/AppHeader';
import { AdminLoginPanel } from './components/AdminLoginPanel';
import { PaginationControls } from './components/PaginationControls';
import { RequestCreateForm } from './components/RequestCreateForm';
import { RequestFilters, type RequestFiltersValue } from './components/RequestFilters';
import { RequestsTable } from './components/RequestsTable';
import { StateBlock } from './components/StateBlock';
import { STATUS_OPTIONS } from './constants/options';
import type { RequestItem, RequestItemListResponse, RequestStatus } from './types/request';

const DEFAULT_FILTERS: RequestFiltersValue = {
  search: '',
  status: '',
  priority: '',
  sort_by: 'created_at',
  sort_order: 'desc',
};

const DEFAULT_LIST_RESPONSE: RequestItemListResponse = {
  items: [],
  total: 0,
  limit: 10,
  offset: 0,
  has_next: false,
  has_previous: false,
};

const ADMIN_TOKEN_STORAGE_KEY = 'network-solutions-admin-token';

const statusLabelByValue = new Map<RequestStatus, string>(
  STATUS_OPTIONS.map((option) => [option.value, option.label]),
);

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Не удалось загрузить заявки';
}

function App() {
  const [filters, setFilters] = useState<RequestFiltersValue>(DEFAULT_FILTERS);
  const [limit, setLimit] = useState(10);
  const [offset, setOffset] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [listResponse, setListResponse] = useState<RequestItemListResponse>(DEFAULT_LIST_RESPONSE);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updatingStatusIds, setUpdatingStatusIds] = useState<Set<number>>(() => new Set());
  const [statusErrors, setStatusErrors] = useState<Record<number, string>>({});
  const [statusSuccessMessage, setStatusSuccessMessage] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(() =>
    window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY),
  );
  const [deletingRequestIds, setDeletingRequestIds] = useState<Set<number>>(() => new Set());
  const [deleteErrors, setDeleteErrors] = useState<Record<number, string>>({});
  const [deleteSuccessMessage, setDeleteSuccessMessage] = useState<string | null>(null);

  const requestParams = useMemo(
    () => ({
      search: filters.search.trim() || undefined,
      status: filters.status || undefined,
      priority: filters.priority || undefined,
      sort_by: filters.sort_by,
      sort_order: filters.sort_order,
      limit,
      offset,
    }),
    [filters, limit, offset],
  );

  const loadRequestItems = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await getRequestItems(requestParams);
      setListResponse(response);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [requestParams]);

  useEffect(() => {
    let shouldIgnore = false;

    async function run() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const response = await getRequestItems(requestParams);

        if (!shouldIgnore) {
          setListResponse(response);
        }
      } catch (error) {
        if (!shouldIgnore) {
          setErrorMessage(getErrorMessage(error));
        }
      } finally {
        if (!shouldIgnore) {
          setIsLoading(false);
        }
      }
    }

    run();

    return () => {
      shouldIgnore = true;
    };
  }, [requestParams, refreshKey]);

  function handleFiltersChange(nextFilters: RequestFiltersValue) {
    setFilters(nextFilters);
    setOffset(0);
    setStatusSuccessMessage(null);
    setStatusErrors({});
    setDeleteSuccessMessage(null);
    setDeleteErrors({});
  }

  function handleLimitChange(nextLimit: number) {
    setLimit(nextLimit);
    setOffset(0);
  }

  function handleRequestCreated(_requestItem: RequestItem) {
    setFilters(DEFAULT_FILTERS);
    setLimit(10);
    setOffset(0);
    setStatusSuccessMessage(null);
    setStatusErrors({});
    setDeleteSuccessMessage(null);
    setDeleteErrors({});
    setRefreshKey((key) => key + 1);
  }

  async function handleStatusChange(item: RequestItem, nextStatus: RequestStatus) {
    if (item.status === nextStatus) {
      return;
    }

    setStatusSuccessMessage(null);
    setStatusErrors((current) => {
      const { [item.id]: _removed, ...rest } = current;
      return rest;
    });
    setUpdatingStatusIds((current) => new Set(current).add(item.id));

    try {
      const updatedItem = await updateRequestItemStatus(item.id, { status: nextStatus });

      setListResponse((current) => ({
        ...current,
        items: current.items.map((currentItem) =>
          currentItem.id === updatedItem.id ? updatedItem : currentItem,
        ),
      }));
      setStatusSuccessMessage(
        `Статус заявки #${updatedItem.id} изменён на «${statusLabelByValue.get(updatedItem.status) ?? updatedItem.status}».`,
      );

      if (filters.status && filters.status !== updatedItem.status) {
        setRefreshKey((key) => key + 1);
      }
    } catch (error) {
      setStatusErrors((current) => ({
        ...current,
        [item.id]: getErrorMessage(error),
      }));
    } finally {
      setUpdatingStatusIds((current) => {
        const next = new Set(current);
        next.delete(item.id);
        return next;
      });
    }
  }


  function handleAdminLogin(token: string) {
    window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    setAdminToken(token);
    setDeleteErrors({});
    setDeleteSuccessMessage(null);
  }

  function handleAdminLogout() {
    window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    setAdminToken(null);
    setDeleteErrors({});
    setDeleteSuccessMessage(null);
  }

  async function handleDelete(item: RequestItem) {
    if (!adminToken) {
      setDeleteErrors((current) => ({
        ...current,
        [item.id]: 'Для удаления заявки нужно войти как администратор.',
      }));
      return;
    }

    if (item.status === 'done') {
      setDeleteErrors((current) => ({
        ...current,
        [item.id]: "Заявку в статусе 'done' нельзя удалить.",
      }));
      return;
    }

    const shouldDelete = window.confirm(`Удалить заявку #${item.id}? Это действие нельзя отменить.`);

    if (!shouldDelete) {
      return;
    }

    setDeleteSuccessMessage(null);
    setDeleteErrors((current) => {
      const { [item.id]: _removed, ...rest } = current;
      return rest;
    });
    setDeletingRequestIds((current) => new Set(current).add(item.id));

    try {
      await deleteRequestItem(item.id, adminToken);

      setListResponse((current) => ({
        ...current,
        items: current.items.filter((currentItem) => currentItem.id !== item.id),
        total: Math.max(0, current.total - 1),
      }));
      setDeleteSuccessMessage(`Заявка #${item.id} удалена.`);

      if (listResponse.items.length === 1 && offset > 0) {
        setOffset(Math.max(0, offset - limit));
      } else {
        setRefreshKey((key) => key + 1);
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
        setAdminToken(null);
        setDeleteErrors((current) => ({
          ...current,
          [item.id]: 'Авторизация администратора недействительна. Войдите снова.',
        }));
      } else {
        setDeleteErrors((current) => ({
          ...current,
          [item.id]: getErrorMessage(error),
        }));
      }
    } finally {
      setDeletingRequestIds((current) => {
        const next = new Set(current);
        next.delete(item.id);
        return next;
      });
    }
  }

  return (
    <div className="app-shell">
      <AppHeader />

      <main className="app-grid">
        <section className="panel panel-main">
          <div className="panel-heading">
            <div>
              <h2>Заявки</h2>
              <p>
                Поиск, фильтрация, сортировка и пагинация выполняются через backend API.
              </p>
            </div>
          </div>

          <RequestFilters
            value={filters}
            isLoading={isLoading}
            onChange={handleFiltersChange}
            onRefresh={() => setRefreshKey((key) => key + 1)}
          />

          {statusSuccessMessage ? (
            <p className="form-message form-message-success">{statusSuccessMessage}</p>
          ) : null}

          {deleteSuccessMessage ? (
            <p className="form-message form-message-success">{deleteSuccessMessage}</p>
          ) : null}

          {errorMessage ? (
            <StateBlock
              title="Ошибка API"
              description={errorMessage}
              actionLabel="Повторить загрузку"
              onAction={loadRequestItems}
            />
          ) : null}

          {!errorMessage && isLoading ? (
            <StateBlock
              title="Загрузка заявок"
              description="Получаем список заявок с учётом выбранных фильтров."
            />
          ) : null}

          {!errorMessage && !isLoading && listResponse.items.length === 0 ? (
            <StateBlock
              title="Заявок не найдено"
              description="Создайте первую заявку или измените параметры поиска и фильтрации."
            />
          ) : null}

          {!errorMessage && !isLoading && listResponse.items.length > 0 ? (
            <>
              <RequestsTable
                items={listResponse.items}
                adminToken={adminToken}
                updatingStatusIds={updatingStatusIds}
                deletingRequestIds={deletingRequestIds}
                statusErrors={statusErrors}
                deleteErrors={deleteErrors}
                onStatusChange={handleStatusChange}
                onDelete={handleDelete}
              />
              <PaginationControls
                limit={limit}
                offset={offset}
                total={listResponse.total}
                hasNext={listResponse.has_next}
                hasPrevious={listResponse.has_previous}
                isLoading={isLoading}
                onLimitChange={handleLimitChange}
                onOffsetChange={setOffset}
              />
            </>
          ) : null}
        </section>

        <aside className="sidebar">
          <section className="panel">
            <h2>Создание заявки</h2>
            <RequestCreateForm onCreated={handleRequestCreated} />
          </section>

          <section className="panel">
            <h2>Админ</h2>
            <AdminLoginPanel
              token={adminToken}
              onLogin={handleAdminLogin}
              onLogout={handleAdminLogout}
            />
          </section>
        </aside>
      </main>
    </div>
  );
}

export default App;
