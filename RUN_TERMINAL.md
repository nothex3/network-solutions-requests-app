# Запуск проекта через терминал

Проект лучше распаковать в папку без кириллицы и пробелов, например:

```text
C:\Projects\network-solutions-requests-app
```

Ниже команды для Windows PowerShell в VS Code.

## 1. Backend

Откройте первый терминал в корне проекта и выполните:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Если PowerShell запрещает активацию окружения, выполните один раз в этом же терминале:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

Backend будет доступен здесь:

```text
http://127.0.0.1:8000
```

Swagger:

```text
http://127.0.0.1:8000/docs
```

## 2. Frontend

Откройте второй терминал в корне проекта и выполните:

```powershell
cd frontend
npm config set registry https://registry.npmjs.org/
npm install
npm run dev
```

Frontend будет доступен здесь:

```text
http://localhost:5173
```

## 3. Админ

```text
login: admin
password: admin
```

## 4. Если frontend не устанавливается

Остановите команду через `Ctrl + C`, затем выполните в папке `frontend`:

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue
npm cache clean --force
npm config set registry https://registry.npmjs.org/
npm install
npm run dev
```

## 5. Проверка проекта

Backend:

```powershell
cd backend
pytest -q
```

Frontend:

```powershell
cd frontend
npm run build
```
