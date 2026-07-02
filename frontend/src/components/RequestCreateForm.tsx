import { type FormEvent, useState } from 'react';

import { createRequestItem } from '../api/requestItems';
import { ApiError } from '../api/client';
import { PRIORITY_OPTIONS } from '../constants/options';
import type { RequestItem, RequestPriority } from '../types/request';

interface RequestCreateFormProps {
  onCreated: (requestItem: RequestItem) => void;
}

interface FormState {
  title: string;
  description: string;
  priority: RequestPriority;
}

const INITIAL_FORM_STATE: FormState = {
  title: '',
  description: '',
  priority: 'normal',
};

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.detail;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Не удалось создать заявку';
}

function validateForm(formState: FormState): string | null {
  const titleLength = formState.title.trim().length;

  if (titleLength < 3) {
    return 'Заголовок должен содержать минимум 3 символа.';
  }

  if (titleLength > 120) {
    return 'Заголовок должен быть не длиннее 120 символов.';
  }

  if (formState.description.trim().length > 1000) {
    return 'Описание должно быть не длиннее 1000 символов.';
  }

  return null;
}

export function RequestCreateForm({ onCreated }: RequestCreateFormProps) {
  const [formState, setFormState] = useState<FormState>(INITIAL_FORM_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function updateField<Key extends keyof FormState>(key: Key, value: FormState[Key]) {
    setFormState((currentState) => ({ ...currentState, [key]: value }));
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = validateForm(formState);
    if (validationError) {
      setErrorMessage(validationError);
      setSuccessMessage(null);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const createdRequest = await createRequestItem({
        title: formState.title.trim(),
        description: formState.description.trim() || null,
        priority: formState.priority,
      });

      setFormState(INITIAL_FORM_STATE);
      setSuccessMessage(`Заявка #${createdRequest.id} создана.`);
      onCreated(createdRequest);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="stack" onSubmit={handleSubmit} noValidate>
      <label>
        Заголовок
        <input
          placeholder="Например: Настроить VPN"
          minLength={3}
          maxLength={120}
          value={formState.title}
          disabled={isSubmitting}
          onChange={(event) => updateField('title', event.target.value)}
        />
      </label>

      <label>
        Описание
        <textarea
          placeholder="Необязательное описание"
          maxLength={1000}
          rows={4}
          value={formState.description}
          disabled={isSubmitting}
          onChange={(event) => updateField('description', event.target.value)}
        />
      </label>

      <label>
        Приоритет
        <select
          value={formState.priority}
          disabled={isSubmitting}
          onChange={(event) => updateField('priority', event.target.value as RequestPriority)}
        >
          {PRIORITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      {errorMessage ? <p className="form-message form-message-error">{errorMessage}</p> : null}
      {successMessage ? <p className="form-message form-message-success">{successMessage}</p> : null}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Создаем...' : 'Создать'}
      </button>

      <p className="form-hint">
        Новая заявка создается со статусом <code>new</code>. После успешного создания список обновляется автоматически.
      </p>
    </form>
  );
}
