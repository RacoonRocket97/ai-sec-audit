import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { projectsApi } from '../api/projects.api.js';
import { ACTIVE_SCAN_STATUSES } from '../api/scans.api.js';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Toast from '../components/Toast.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ScanUploadForm from '../components/ScanUploadForm.jsx';
import ScanHistory from '../components/ScanHistory.jsx';
import useFlashMessage from '../hooks/useFlashMessage.js';
import { formatDate } from '../utils/format.js';

// Project details, edit/delete, code upload and scan history.
export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const [flash, , clearFlash] = useFlashMessage();

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      setProject(await projectsApi.get(id));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const onDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await projectsApi.remove(id);
      navigate('/projects', { state: { flash: `Project "${project.name}" deleted` } });
    } catch (err) {
      setDeleteError(err);
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  // after upload go straight to the scan page, which shows live progress
  const onUploaded = (scan) => navigate(`/scans/${scan.id}`, { state: { flash: 'Upload complete - scan started' } });

  if (loading) return <Spinner label="Loading project..." />;
  if (error) {
    return (
      <section>
        <ErrorMessage error={error} onRetry={error.status === 404 ? undefined : load} />
        <Link to="/projects">Back to projects</Link>
      </section>
    );
  }

  const scanActive = project.lastScan && ACTIVE_SCAN_STATUSES.includes(project.lastScan.status);

  return (
    <section>
      <Toast message={flash} onClose={clearFlash} />
      <p><Link to="/projects">← All projects</Link></p>
      <div className="page-header">
        <h1>{project.name}</h1>
        <div className="actions">
          <Link to={`/projects/${id}/edit`} className="btn btn-secondary">Edit</Link>
          <button type="button" className="btn btn-danger" onClick={() => setConfirmOpen(true)}>Delete</button>
        </div>
      </div>

      <ErrorMessage error={deleteError} />

      <div className="card">
        <p>{project.description || <span className="text-muted">No description</span>}</p>
        <dl className="meta-list">
          <div><dt>Created</dt><dd>{formatDate(project.createdAt)}</dd></div>
          <div><dt>Updated</dt><dd>{formatDate(project.updatedAt)}</dd></div>
          <div><dt>Scans</dt><dd>{project.scanCount}</dd></div>
          <div>
            <dt>Last scan</dt>
            <dd>{project.lastScan ? <StatusBadge status={project.lastScan.status} /> : 'Never'}</dd>
          </div>
        </dl>
      </div>

      <ScanUploadForm projectId={id} disabled={scanActive} onUploaded={onUploaded} />
      <ScanHistory projectId={id} onChanged={() => load({ silent: true })} />

      <ConfirmDialog
        open={confirmOpen}
        title="Delete project?"
        message={`"${project.name}" and all of its scans and findings will be permanently deleted.`}
        busy={deleting}
        onConfirm={onDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </section>
  );
}
