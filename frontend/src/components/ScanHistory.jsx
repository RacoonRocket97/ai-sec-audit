import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { scansApi, ACTIVE_SCAN_STATUSES } from '../api/scans.api.js';
import Spinner from './Spinner.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import EmptyState from './EmptyState.jsx';
import Pagination from './Pagination.jsx';
import StatusBadge from './StatusBadge.jsx';
import ConfirmDialog from './ConfirmDialog.jsx';
import { formatBytes, formatDate } from '../utils/format.js';

// Table of the project's scans with delete. "reloadKey" changes after a new upload.
export default function ScanHistory({ projectId, reloadKey, onChanged }) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await scansApi.listForProject(projectId, { page, limit: 10 }));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [projectId, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const onDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await scansApi.remove(toDelete.id);
      setToDelete(null);
      await load(); // show the current server state
      onChanged?.();
    } catch (err) {
      setDeleteError(err);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section aria-labelledby="scan-history-title">
      <h2 id="scan-history-title">Scan history</h2>
      <ErrorMessage error={deleteError} />
      {loading && <Spinner label="Loading scans..." />}
      {!loading && error && <ErrorMessage error={error} onRetry={load} />}
      {!loading && !error && result.data.length === 0 && (
        <EmptyState title="No scans yet" message="Upload a .zip above to run the first scan." />
      )}
      {!loading && !error && result.data.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">File</th>
                  <th scope="col">Status</th>
                  <th scope="col">Findings</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((s) => (
                  <tr key={s.id}>
                    <td>{formatDate(s.createdAt)}</td>
                    <td>
                      {s.originalFilename}
                      <br />
                      <span className="text-muted">{formatBytes(s.fileSize)}</span>
                    </td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      {s.status === 'completed' ? (
                        <>
                          <strong>{s.totalFindings}</strong>
                          {s.criticalCount > 0 && <span className="text-crit"> · {s.criticalCount} critical</span>}
                        </>
                      ) : '-'}
                    </td>
                    <td className="actions">
                      <Link to={`/scans/${s.id}`} className="btn btn-secondary btn-small">View</Link>
                      <button
                        type="button"
                        className="btn btn-danger btn-small"
                        disabled={ACTIVE_SCAN_STATUSES.includes(s.status)}
                        onClick={() => setToDelete(s)}
                        aria-label={`Delete scan from ${formatDate(s.createdAt)}`}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={result.meta} onPageChange={setPage} />
        </>
      )}
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete scan?"
        message="This scan and all of its findings will be permanently deleted."
        busy={deleting}
        onConfirm={onDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
