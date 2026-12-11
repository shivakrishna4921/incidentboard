import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const SEVERITY_ORDER = ['Critical', 'High', 'Medium', 'Low'];
const STATUS_ORDER = ['Open', 'Investigating', 'Resolved'];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    api
      .get('/stats', { signal: controller.signal })
      .then((res) => setStats(res.data.stats))
      .catch((err) => {
        if (err.name === 'CanceledError' || err.code === 'ERR_CANCELED') return;
        setError(err.response?.data?.message || 'Failed to load dashboard stats.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  if (loading) return <div className="container muted">Loading dashboard...</div>;
  if (error) {
    return (
      <div className="container">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  const total = stats?.total || 0;

  return (
    <div className="container stack">
      <div className="header-row">
        <div>
          <h1 style={{ margin: 0 }}>Operations Dashboard</h1>
          <p className="muted">Live overview of incident volume, severity, and resolution status.</p>
        </div>
        <Link to="/incidents" className="btn btn-primary">
          View All Incidents
        </Link>
      </div>

      {/* Top KPI Cards */}
      <div className="stats-grid">
        <div className="card">
          <div className="muted">Total Incidents</div>
          <div className="stat-value">{total}</div>
        </div>
        <div className="card">
          <div className="muted">Open</div>
          <div className="stat-value" style={{ color: '#dc2626' }}>
            {stats.byStatus?.Open || 0}
          </div>
        </div>
        <div className="card">
          <div className="muted">Investigating</div>
          <div className="stat-value" style={{ color: '#d97706' }}>
            {stats.byStatus?.Investigating || 0}
          </div>
        </div>
        <div className="card">
          <div className="muted">Critical Severity</div>
          <div className="stat-value" style={{ color: '#991b1b' }}>
            {stats.bySeverity?.Critical || 0}
          </div>
        </div>
      </div>

      {/* Breakdown Cards */}
      <div className="stats-grid">
        <div className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>By Severity</h2>
          {SEVERITY_ORDER.map((sev) => {
            const count = stats.bySeverity?.[sev] || 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={sev}>
                <div className="row-between" style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                  <span className={`badge sev-${sev}`}>{sev}</span>
                  <span>
                    {count} ({pct}%)
                  </span>
                </div>
                <div style={{ height: '6px', background: 'var(--border)', borderRadius: '999px' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: 'var(--primary)',
                      borderRadius: '999px',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="card stack">
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>By Status</h2>
          {STATUS_ORDER.map((st) => {
            const count = stats.byStatus?.[st] || 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={st}>
                <div className="row-between" style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                  <span className={`badge status-${st}`}>{st}</span>
                  <span>
                    {count} ({pct}%)
                  </span>
                </div>
                <div style={{ height: '6px', background: 'var(--border)', borderRadius: '999px' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: '#16a34a',
                      borderRadius: '999px',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Incidents */}
      <div className="card stack">
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Recent Incidents</h2>
        {!stats.recent || stats.recent.length === 0 ? (
          <p className="muted">No incidents reported yet. Create your first incident to populate stats.</p>
        ) : (
          <div className="stack">
            {stats.recent.map((inc) => (
              <div
                key={inc._id}
                className="row-between"
                style={{ paddingBottom: '0.6rem', borderBottom: '1px solid var(--border)' }}
              >
                <div>
                  <Link
                    to={`/incidents/${inc._id}`}
                    style={{ fontWeight: 600, color: 'var(--text)', textDecoration: 'none' }}
                  >
                    {inc.title}
                  </Link>
                  <div className="muted" style={{ fontSize: '0.85rem' }}>
                    {inc.service} · {inc.createdBy?.name || 'Unknown'} ·{' '}
                    {new Date(inc.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="badge-group">
                  <span className={`badge sev-${inc.severity}`}>{inc.severity}</span>
                  <span className={`badge status-${inc.status}`}>{inc.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}