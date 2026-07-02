# Internal Requests App

Fullstack-приложение для учета внутренних заявок.

## Стек

- Backend: Python, FastAPI, SQLAlchemy
- Frontend: React, TypeScript, Vite
- Database: SQLite

## Реализовано

- Создание заявки.
- Просмотр списка заявок.
- Просмотр одной заявки.
- Фильтрация по `status` и `priority` на backend.
- Поиск по `title` и `description` на backend.
- Сортировка по `created_at` и `priority` на backend.
- Пагинация через `limit` и `offset` на backend.
- Изменение статуса заявки.
- Удаление заявки только администратором.
- Вход администратора с дефолтными кредами `admin:admin`.
- Запрет редактирования заявки в статусе `done`.
- Запрет удаления заявки в статусе `done`.
- Запрет перевода заявки из `done` обратно в другой статус.
- Понятные HTTP-ошибки для бизнес-правил.
- Один экран frontend-приложения:
  - таблица заявок;
  - строка поиска;
  - фильтры по статусу и приоритету;
  - управление сортировкой;
  - форма создания заявки;
  - изменение статуса из списка;
  - удаление заявки;
  - вход в аккаунт администратора;
  - состояния загрузки, пустого списка и ошибок API.
- Backend-тесты для основных сценариев.

## Структура проекта

```text
backend/
  app/
    api/v1/
      auth.py
      health.py
      request_items.py
      router.py
    core/
      config.py
      security.py
    crud/
      request_items.py
    db/
      database.py
      init_db.py
    models/
      request_item.py
    schemas/
      auth.py
      request_item.py
    main.py
  tests/
    test_requests_api.py
  .env.example
  pytest.ini
  requirements.txt
frontend/
  src/
    api/
      auth.ts
      client.ts
      requestItems.ts
    components/
      AdminLoginPanel.tsx
      AppHeader.tsx
      PaginationControls.tsx
      RequestCreateForm.tsx
      RequestFilters.tsx
      RequestsTable.tsx
      StateBlock.tsx
    constants/
      options.ts
    types/
      auth.ts
      request.ts
    App.tsx
    main.tsx
    styles.css
  .env.example
  index.html
  package.json
  tsconfig.json
  tsconfig.node.json
  vite.config.ts
DECISIONS.md
README.md
RUN_TERMINAL.md
```

## Быстрый запуск через терминал

Рекомендуется распаковать проект в путь без кириллицы, например:

```text
C:\Projects\network-solutions-requests-app
```

### 1. Backend

Откройте первый терминал в корне проекта:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend будет доступен по адресу:

```text
http://127.0.0.1:8000
```

Swagger:

```text
http://127.0.0.1:8000/docs
```

Health-check:

```text
http://127.0.0.1:8000/api/health
```

### 2. Frontend

> В этой версии `frontend/package-lock.json` намеренно не включён: npm сгенерирует его локально через публичный registry. Это убирает проблему с зависанием установки из-за некорректных ссылок в lock-файле.

Откройте второй терминал в корне проекта:

```powershell
cd frontend
npm config set registry https://registry.npmjs.org/
npm install
npm run dev
```

Frontend будет доступен по адресу:

```text
http://localhost:5173
```

По умолчанию frontend обращается к backend по адресу:

```text
http://127.0.0.1:8000/api
```

При необходимости адрес можно изменить через `frontend/.env`:

```bash
cp .env.example .env
```

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

## Переменные окружения backend

Пример находится в `backend/.env.example`.

```env
APP_NAME="Internal Requests API"
API_PREFIX="/api"
DATABASE_URL="sqlite:///./data/app.db"
CORS_ORIGINS='["http://localhost:5173"]'
ADMIN_USERNAME="admin"
ADMIN_PASSWORD="admin"
AUTH_SECRET_KEY="change-me-in-production"
AUTH_TOKEN_TTL_SECONDS=43200
```

Для локальной проверки `.env` создавать необязательно: значения по умолчанию уже заданы в коде.

## Admin-доступ

Дефолтные креды:

```text
admin:admin
```

Админ нужен только для удаления заявок.

## API

### Health-check

```http
GET /api/health
```

### Вход администратора

```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin"
}
```

Ответ:

```json
{
  "access_token": "<token>",
  "token_type": "bearer",
  "role": "admin"
}
```

Токен передается в admin-запросы:

```http
Authorization: Bearer <token>
```

### Создание заявки

```http
POST /api/requests
Content-Type: application/json

{
  "title": "Настроить доступ к VPN",
  "description": "Нужен доступ для нового сотрудника",
  "status": "new",
  "priority": "normal"
}
```

Ограничения:

- `title`: обязательное поле, от 3 до 120 символов;
- `description`: необязательное поле, до 1000 символов;
- `status`: `new`, `in_progress`, `done`;
- `priority`: `low`, `normal`, `high`.

### Список заявок

```http
GET /api/requests?limit=20&offset=0
```

Ответ:

```json
{
  "items": [],
  "total": 0,
  "limit": 20,
  "offset": 0,
  "has_next": false,
  "has_previous": false
}
```

### Фильтрация

```http
GET /api/requests?status=new
GET /api/requests?priority=high
GET /api/requests?status=in_progress&priority=normal
```

### Поиск

```http
GET /api/requests?search=vpn
```

Поиск выполняется на backend по полям `title` и `description`.

### Сортировка

```http
GET /api/requests?sort_by=created_at&sort_order=desc
GET /api/requests?sort_by=created_at&sort_order=asc
GET /api/requests?sort_by=priority&sort_order=desc
GET /api/requests?sort_by=priority&sort_order=asc
```

Порядок приоритетов:

```text
low < normal < high
```

### Пагинация

```http
GET /api/requests?limit=10&offset=20
```

Ограничения:

- `limit`: от 1 до 100;
- `offset`: от 0.

### Комбинированный запрос

```http
GET /api/requests?status=new&priority=high&search=vpn&sort_by=created_at&sort_order=desc&limit=10&offset=0
```

### Просмотр одной заявки

```http
GET /api/requests/1
```

### Обновление заявки

```http
PATCH /api/requests/1
Content-Type: application/json

{
  "title": "Обновленный заголовок",
  "description": "Обновленное описание",
  "status": "in_progress",
  "priority": "high"
}
```

Можно передавать только те поля, которые нужно изменить.

### Изменение только статуса

```http
PATCH /api/requests/1/status
Content-Type: application/json

{
  "status": "done"
}
```

### Удаление заявки

Удаление доступно только администратору.

```http
DELETE /api/requests/1
Authorization: Bearer <token>
```

## Бизнес-правила и ошибки

Заявку в статусе `done` нельзя редактировать:

```json
{
  "detail": "Request item with status 'done' cannot be edited"
}
```

Заявку в статусе `done` нельзя удалить:

```json
{
  "detail": "Request item with status 'done' cannot be deleted"
}
```

Заявку в статусе `done` нельзя перевести обратно в другой статус:

```json
{
  "detail": "Request item with status 'done' cannot be moved back to another status"
}
```

Для нарушений бизнес-правил используется HTTP `409 Conflict`.

Если удалить заявку без admin token:

```json
{
  "detail": "Admin authorization is required"
}
```

Если token неправильный или истек:

```json
{
  "detail": "Invalid or expired admin token"
}
```

## Проверка проекта

### Backend

```bash
cd backend
python -m compileall app
pytest -q
```

### Frontend

```bash
cd frontend
npm install
npm run build
```

## Примечания

- SQLite-файл создается автоматически в `backend/data/app.db` при запуске backend.
- `created_at` и `updated_at` формируются backend в UTC и возвращаются API в UTC-формате с `Z`.
- Поиск, фильтрация, сортировка и пагинация выполняются именно на backend.
- Frontend использует backend как источник истины для бизнес-правил и показывает сообщения ошибок из API.
