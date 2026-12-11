import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/useAuth';
import IncidentForm from '../components/IncidentForm';

const STATUSES = ['Open', 'Investigating', 'Resolved'];

const formatActivity = (item) => {
  const actor = item.actor?.name || 'Someone';
  switch (item.type) {
    case 'created':
      return `${actor} created this incident (${item.meta?.severity || ''})`;
    case 'status_changed':
      return `${actor} changed status from ${item.meta?.from} to ${item.meta?.to}`;
    case 'comment_added':
      return `${actor} added a comment`;
    case 'updated':
      return `${actor} updated ${item.meta?.fields?.join(', ') || 'incident details'}`;
    default:
      return `${actor} updated the incident`;
  }
};

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [incident, setIncident] = useState(null);
  const [comments, setComments] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [loadedId, setLoadedId] = useState(null);
  const loading = loadedId !== id;
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [commentBody, setCommentBody] = useState('');
  const [commentError, setCommentError] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const detailRequestRef = useRef(null);
  const statusUpdateLockRef = useRef(false);

  const loadDetail = useCallback(async () => {
    detailRequestRef.current?.abort();
    const controller = new AbortController();
    detailRequestRef.current = controller;
    try {
      const res = await api.get(`/incidents/${id}`, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setIncident(res.data.incident);
      setComments(res.data.comments);
      setTimeline(res.data.timeline);
      setError('');
    } catch (requestError) {
      if (
        controller.signal.aborted ||
        requestError.name === 'CanceledError' ||
        requestError.code === 'ERR_CANCELED'
      ) {
        return;
      }
      setIncident(null);
      setComments([]);
      setTimeline([]);
      setError(
        requestError.response?.data?.message || 'Failed to load incident.',
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoadedId(id);
      }
    }
  }, [id]);

  useEffect(() => {
    // State updates happen after the request settles, not during effect setup.
    // oxlint-disable-next-line react/set-state-in-effect
    loadDetail();
    return () => detailRequestRef.current?.abort();
  }, [loadDetail]);

  const canModify =
    incident &&
    user &&
    (incident.createdBy?._id === user._id || user.role === 'admin');

  const handleStatusChange = async (newStatus) => {
    if (
      statusUpdateLockRef.current ||
      statusUpdating ||
      newStatus === incident.status
    ) {
      return;
    }

    statusUpdateLockRef.current = true;
    setStatusUpdating(true);
    setError('');
    try {
      const res = await api.put(`/incidents/${id}`, { status: newStatus });
      setIncident(res.data.incident);
      await loadDetail();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Status update failed.');
    } finally {
      statusUpdateLockRef.current = false;
      setStatusUpdating(false);
    }
  };

  const handleEditSubmit = async (payload) => {
    setSaving(true);
    try {
      await api.put(`/incidents/${id}`, payload);
      setEditing(false);
      await loadDetail();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this incident and all its comments?')) return;
    try {
      await api.delete(`/incidents/${id}`);
      navigate('/incidents');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Delete failed.');
    }
  };

  const handleCommentSubmit = async (event) => {
    event.preventDefault();
    setCommentError('');
    if (!commentBody.trim()) {
      setCommentError('Comment cannot be empty.');
      return;
    }

    setPostingComment(true);
    try {
      await api.post(`/incidents/${id}/comments`, {
        body: commentBody.trim(),
      });
      setCommentBody('');
      await loadDetail();
    } catch (requestError) {
      setCommentError(
        requestError.response?.data?.message || 'Failed to post comment.',
      );
    } finally {
      setPostingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="container muted" role="status">
        Loading incident...
      </div>
    );
  }
  if (error && !incident) {
    return (
      <div className="container">
        <div className="alert alert-error" role="alert">
          {error}
        </div>
        <Link to="/incidents" className="btn btn-secondary back-link">
          Back to Incidents
        </Link>
      </div>
    );
  }

  return (
    <div className="container stack">
      <div>
        <Link to="/incidents" className="muted">
          &larr; Back to Incidents
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {editing ? (
        <IncidentForm
          initialData={incident}
          onSubmit={handleEditSubmit}
          onCancel={() => setEditing(false)}
          submitting={saving}
        />
      ) : (
        <article className="card stack">
          <div className="row-between">
            <div>
              <h1 className="detail-heading">{incident.title}</h1>
              <p className="muted incident-meta">
                Service: <strong>{incident.service}</strong> · Reported by{' '}
                {incident.createdBy?.name || 'Unknown'} ·{' '}
                <time dateTime={incident.createdAt}>
                  {new Date(incident.createdAt).toLocaleString()}
                </time>
              </p>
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

          <p className="incident-description">{incident.description}</p>

          {canModify && (
            <div className="incident-actions">
              <div className="badge-group">
                <span className="muted">Status:</span>
                {STATUSES.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`btn ${
                      incident.status === status
                        ? 'btn-primary'
                        : 'btn-secondary'
                    }`}
                    onClick={() => handleStatusChange(status)}
                    disabled={statusUpdating || incident.status === status}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <div className="badge-group">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditing(true)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleDelete}
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        </article>
      )}

      <section className="card stack" aria-labelledby="timeline-heading">
        <h2 id="timeline-heading" className="section-heading">
          Activity Timeline
        </h2>
        {timeline.length === 0 ? (
          <p className="muted">No activity recorded yet.</p>
        ) : (
          <ol className="timeline">
            {timeline.map((item) => (
              <li key={item._id} className="timeline-entry">
                <span>{formatActivity(item)}</span>
                <time className="muted" dateTime={item.createdAt}>
                  {new Date(item.createdAt).toLocaleString()}
                </time>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="card stack" aria-labelledby="discussion-heading">
        <h2 id="discussion-heading" className="section-heading">
          Discussion ({comments.length})
        </h2>

        {comments.length === 0 ? (
          <p className="muted">
            No comments yet. Share investigation updates below.
          </p>
        ) : (
          <div className="stack">
            {comments.map((comment) => (
              <article key={comment._id} className="comment-card">
                <div className="row-between comment-header">
                  <strong>{comment.author?.name || 'Unknown'}</strong>
                  <time className="muted" dateTime={comment.createdAt}>
                    {new Date(comment.createdAt).toLocaleString()}
                  </time>
                </div>
                <p className="comment-body">{comment.body}</p>
              </article>
            ))}
          </div>
        )}

        <form className="stack" onSubmit={handleCommentSubmit} noValidate>
          {commentError && (
            <div className="alert alert-error" role="alert">
              {commentError}
            </div>
          )}
          <label>
            Add a comment
            <textarea
              rows="3"
              maxLength={2000}
              placeholder="Add an update, root-cause note, or mitigation step..."
              value={commentBody}
              onChange={(event) => setCommentBody(event.target.value)}
            />
          </label>
          <div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={postingComment}
            >
              {postingComment ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
