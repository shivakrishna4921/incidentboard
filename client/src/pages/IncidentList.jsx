import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import Filters from '../components/Filters';
import IncidentCard from '../components/IncidentCard';
import IncidentForm from '../components/IncidentForm';
import Pagination from '../components/Pagination';

const INITIAL_FILTERS = {
  q: '',
  status: '',
  severity: '',
  service: '',
  page: 1,
  limit: 8,
};

export default function IncidentList() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [data, setData] = useState({
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchIncidents = useCallback(
    async (signal) => {
      try {
        const params = Object.fromEntries(
          Object.entries(filters).filter(([, value]) => value !== ''),
        );
        const res = await api.get('/incidents', { params, signal });
        setData({
          items: res.data.items,
          total: res.data.total,
          page: res.data.page,
          totalPages: res.data.totalPages,
        });
      } catch (requestError) {
        if (!signal.aborted) {
          setError(
            requestError.response?.data?.message || 'Unable to load incidents.',
          );
        }
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    [filters],
  );

  const handleFiltersChange = (nextFilters) => {
    setError('');
    setLoading(true);
    setFilters(nextFilters);
  };

  const handleResetFilters = () => {
    setError('');
    setLoading(true);
    setFilters({ ...INITIAL_FILTERS });
  };

  const handlePageChange = (page) => {
    setError('');
    setLoading(true);
    setFilters((previous) => ({ ...previous, page }));
  };

  useEffect(() => {
    const controller = new AbortController();
    // State updates happen after the request settles, not during effect setup.
    // oxlint-disable-next-line react/set-state-in-effect
    fetchIncidents(controller.signal);
    return () => controller.abort();
  }, [fetchIncidents]);

  const handleCreate = async (payload) => {
    setCreating(true);
    try {
      await api.post('/incidents', payload);
      setShowCreate(false);
      setError('');
      setLoading(true);
      setFilters((previous) => ({ ...previous, page: 1 }));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="container">
      <div className="header-row">
        <div>
          <h1 className="page-heading">Incidents</h1>
          <p className="muted">
            Filter, triage, and inspect active or resolved outages.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowCreate((visible) => !visible)}
          aria-expanded={showCreate}
        >
          {showCreate ? 'Close Form' : '+ New Incident'}
        </button>
      </div>

      {showCreate && (
        <div className="create-form">
          <IncidentForm
            onSubmit={handleCreate}
            onCancel={() => setShowCreate(false)}
            submitting={creating}
          />
        </div>
      )}

      <Filters
        filters={filters}
        onChange={handleFiltersChange}
        onReset={handleResetFilters}
      />

      {error && (
        <div className="alert alert-error list-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card muted" role="status">
          Loading incidents...
        </div>
      ) : data.items.length === 0 ? (
        <div className="card muted">
          No incidents found. Adjust your filters or report a new incident.
        </div>
      ) : (
        <div className="stack">
          {data.items.map((item) => (
            <IncidentCard key={item._id} incident={item} />
          ))}
        </div>
      )}

      <Pagination
        page={data.page}
        totalPages={data.totalPages}
        total={data.total}
        onPageChange={handlePageChange}
      />
    </div>
  );
}
