import { Link } from 'react-router-dom';

export default function IncidentCard({ incident }) {
  return (
    <article className="card">
      <div className="row-between">
        <div>
          <Link to={`/incidents/${incident._id}`} className="incident-title">
            {incident.title}
          </Link>
          <div className="muted incident-meta">
            Service: <strong>{incident.service}</strong> · Reported by{' '}
            {incident.createdBy?.name || 'Unknown'} ·{' '}
            <time dateTime={incident.createdAt}>
              {new Date(incident.createdAt).toLocaleString()}
            </time>
          </div>
        </div>

        <div className="badge-group">
          <span className={`badge sev-${incident.severity}`}>
            {incident.severity}
          </span>
          <span className={`badge status-${incident.status}`}>
            {incident.status}
          </span>
        </div>
      </div>
    </article>
  );
}
