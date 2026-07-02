import { useState } from 'react';

import { loginAdmin } from '../api/auth';
import { ApiError } from '../api/client';

interface AdminLoginPanelProps {
  token: string | null;
  onLogin: (token: string) => void;
  onLogout: () => void;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Не удалось выполнить вход администратора';
}

export function AdminLoginPanel({ token, onLogin, onLogout }: AdminLoginPanelProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await loginAdmin({
        username: username.trim(),
        password,
      });

      onLogin(response.access_token);
      setPassword('');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (token) {
    return (
      <div className="stack">
        <div className="admin-state admin-state-active">
          <strong>Админ активен</strong>
          <p>Теперь можно удалять незавершённые заявки из списка.</p>
        </div>
        <button type="button" className="button-secondary" onClick={onLogout}>
          Выйти
        </button>
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <label>
        Логин
        <input
          value={username}
          placeholder="admin"
          autoComplete="username"
          onChange={(event) => setUsername(event.target.value)}
        />
      </label>
      <label>
        Пароль
        <input
          type="password"
          value={password}
          placeholder="admin"
          autoComplete="current-password"
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>

      {errorMessage ? <p className="form-message form-message-error">{errorMessage}</p> : null}

      <button type="submit" disabled={isSubmitting || !username.trim() || !password}>
        {isSubmitting ? 'Входим...' : 'Войти'}
      </button>
      <p className="form-hint">
        Дефолтный аккаунт: <code>admin</code> / <code>admin</code>. Он нужен только для удаления заявок.
      </p>
    </form>
  );
}
