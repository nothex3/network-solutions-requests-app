# Internal Requests App

Fullstack-приложение для учета внутренних заявок.

## Стек

- Backend: Python, FastAPI, SQLAlchemy
- Frontend: React, TypeScript, Vite
- Database: SQLite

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
README.md
``` 