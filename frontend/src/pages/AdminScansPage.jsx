import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api/admin.api.js';
import AdminNav from '../components/AdminNav.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Pagination from '../components/Pagination.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatDate, humanize } from '../utils/format.js';

const STATUSES = ['queued', 'running', 'completed', 'failed'];
const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'];

// Admin: system statistics + every scan in the system (read-only overview).
export default function AdminScansPage() {
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(null);

  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStats = useCallback(async () => {
    setStatsError(null);
    try {
      setStats(await adminApi.stats());
    } catch (err) {
      setStatsError(err);
    }
  }, []);

  const loadScans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await adminApi.listScans({ page, limit: 10, status: status || undefined }));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadScans(); }, [loadScans]);

  return (
    <section>
      <h1>Administration</h1>
      <AdminNav />

      <h2>System statistics</h2>
      {statsError && <ErrorMessage error={statsError} onRetry={loadStats} />}
      {!stats && !statsError && <Spinner label="Loading statistics..." />}
      {stats && (
        <>
          <ul className="summary-grid" aria-label="Totals">
            <li><div className="summary-card total"><span className="summary-count">{stats.users}</span><span>Users ({stats.activeUsers} active)</span></div></li>
            <li><div className="summary-card total"><span className="summary-count">{stats.projects}</span><span>Projects</span></div></li>
            <li><div className="summary-card total"><span className="summary-count">{stats.scans}</span><span>Scans</span></div></li>
            {STATUSES.map((s) => (
              <li key={s}><div className="summary-card"><span className="summary-count">{stats.scansByStatus[s]}</span><span>{humanize(s)} scans</span></div></li>
            ))}
          </ul>
          <ul className="summary-grid" aria-label="Findings by severity">
            {SEVERITIES.map((s) => (
              <li key={s}><div className={`summary-card sev-${s}`}><span className="summary-count">{stats.findingsBySeverity[s]}</span><span>{humanize(s)} findings</span></div></li>
            ))}
          </ul>
        </>
      )}

      <h2>All scans</h2>
      <div className="toolbar filters">
        <div className="filter">
          <label htmlFor="scan-status">Status</label>
          <select id="scan-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
          </select>
        </div>
      </div>

      {loading && <Spinner label="Loading scans..." />}
      {!loading && error && <ErrorMessage error={error} onRetry={loadScans} />}
      {!loading && !error && result.data.length === 0 && <EmptyState title="No scans" />}
      {!loading && !error && result.data.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Project</th>
                  <th scope="col">Owner</th>
                  <th scope="col">Status</th>
                  <th scope="col">Findings</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((s) => (
                  <tr key={s.id}>
                    <td>{formatDate(s.createdAt)}</td>
                    <td>{s.project.name}<br /><span className="text-muted">{s.originalFilename}</span></td>
                    <td>{s.owner.name}<br /><span className="text-muted">{s.owner.email}</span></td>
                    <td>
                      <StatusBadge status={s.status} />
                      {s.status === 'failed' && s.errorMessage && <><br /><span className="text-muted">{s.errorMessage}</span></>}
                    </td>
                    <td>
                      {s.status === 'completed' ? (
                        <>
                          <strong>{s.totalFindings}</strong>
                          {s.criticalCount > 0 && <span className="text-crit"> · {s.criticalCount} critical</span>}
                        </>
                      ) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={result.meta} onPageChange={setPage} />
        </>
      )}
    </section>
  );
}
