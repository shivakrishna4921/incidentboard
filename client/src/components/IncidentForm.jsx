import { useState } from 'react';

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Investigating', 'Resolved'];

export default function IncidentForm({
  initialData = null,
  onSubmit,
  onCancel,
  submitting = false,
}) {
  const [form, setForm] = useState({
    title: initialData?.title || '',
    service: initialData?.service || '',
    severity: initialData?.severity || 'Medium',
    status: initialData?.status || 'Open',
    description: initialData?.description || '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (!form.service.trim()) {
      setError('Service name is required.');
      return;
    }
    if (!form.description.trim()) {
      setError('Description is required.');
      return;
    }

    try {
      await onSubmit({
        title: form.title.trim(),
        service: form.service.trim(),
        severity: form.severity,
        status: form.status,
        description: form.description.trim(),
      });
    } catch (submitError) {
      setError(
        submitError.response?.data?.message || 'Failed to save incident.',
      );
    }
  };

  return (
    <form className="card stack" onSubmit={handleSubmit} noValidate>
      <h3 className="form-heading">
        {initialData ? 'Edit Incident' : 'Report New Incident'}
      </h3>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <label>
        Title
        <input
          type="text"
          value={form.title}
          maxLength={140}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
          placeholder="e.g. Redis connection pool exhausted in prod"
          required
        />
      </label>

      <div className="stats-grid form-grid">
        <label>
          Service
          <input
            type="text"
            value={form.service}
            maxLength={80}
            onChange={(event) =>
              setForm({ ...form, service: event.target.value })
            }
            placeholder="e.g. auth-service"
            required
          />
        </label>

        <label>
          Severity
          <select
            value={form.severity}
            onChange={(event) =>
              setForm({ ...form, severity: event.target.value })
            }
          >
            {SEVERITIES.map((severity) => (
              <option key={severity} value={severity}>
                {severity}
              </option>
            ))}
          </select>
        </label>

        <label>
          Status
          <select
            value={form.status}
            onChange={(event) =>
              setForm({ ...form, status: event.target.value })
            }
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label>
        Description
        <textarea
          rows="4"
          value={form.description}
          maxLength={4000}
          onChange={(event) =>
            setForm({ ...form, description: event.target.value })
          }
          placeholder="Describe symptoms, impact, and initial investigation steps..."
          required
        />
      </label>

      <div className="badge-group">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? 'Saving...'
            : initialData
              ? 'Save Changes'
              : 'Create Incident'}
        </button>
        {onCancel && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
