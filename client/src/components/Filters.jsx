const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Investigating', 'Resolved'];

export default function Filters({ filters, onChange, onReset }) {
  const handleField = (key, value) => {
    onChange({ ...filters, [key]: value, page: 1 });
  };

  return (
    <div className="filters-bar">
      <label className="visually-hidden" htmlFor="incident-search">
        Search incident title
      </label>
      <input
        id="incident-search"
        type="search"
        placeholder="Search incident title..."
        value={filters.q}
        onChange={(event) => handleField('q', event.target.value)}
      />

      <label className="visually-hidden" htmlFor="incident-status">
        Filter by status
      </label>
      <select
        id="incident-status"
        value={filters.status}
        onChange={(event) => handleField('status', event.target.value)}
      >
        <option value="">All Statuses</option>
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>

      <label className="visually-hidden" htmlFor="incident-severity">
        Filter by severity
      </label>
      <select
        id="incident-severity"
        value={filters.severity}
        onChange={(event) => handleField('severity', event.target.value)}
      >
        <option value="">All Severities</option>
        {SEVERITIES.map((severity) => (
          <option key={severity} value={severity}>
            {severity}
          </option>
        ))}
      </select>

      <label className="visually-hidden" htmlFor="incident-service">
        Filter by service
      </label>
      <input
        id="incident-service"
        type="text"
        placeholder="Service (e.g. auth)"
        value={filters.service}
        onChange={(event) => handleField('service', event.target.value)}
      />

      <button type="button" className="btn btn-secondary" onClick={onReset}>
        Reset
      </button>
    </div>
  );
}
