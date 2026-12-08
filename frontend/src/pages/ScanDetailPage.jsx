import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { scansApi, ACTIVE_SCAN_STATUSES } from '../api/scans.api.js';
import { findingsApi, SEVERITIES, TOOLS, CATEGORIES, FINDING_STATUSES } from '../api/findings.api.js';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Pagination from '../components/Pagination.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import FindingItem from '../components/FindingItem.jsx';
import Toast from '../components/Toast.jsx';
import useFlashMessage from '../hooks/useFlashMessage.js';
import { formatBytes, formatDate, humanize } from '../utils/format.js';

const POLL_MS = 3000;
const FILTERS = [
  { key: 'severity', label: 'Severity', values: SEVERITIES },
  { key: 'tool', label: 'Scanner', values: TOOLS },
  { key: 'category', label: 'Category', values: CATEGORIES },
  { key: 'status', label: 'Status', values: FINDING_STATUSES },
];
const SORTS = [
  { value: 'severity:desc', label: 'Most severe first' },
  { value: 'severity:asc', label: 'Least severe first' },
  { value: 'filePath:asc', label: 'File path' },
  { value: 'tool:asc', label: 'Scanner' },
];

// Scan result page: live status while running, then summary + filterable findings.
export default function ScanDetailPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [flash, , clearFlash] = useFlashMessage();

  const [scan, setScan] = useState(null);
  const [scanError, setScanError] = useState(null);

  const [findings, setFindings] = useState({ data: [], meta: null });
  const [findingsLoading, setFindingsLoading] = useState(false);
  const [findingsError, setFindingsError] = useState(null);

  const query = Object.fromEntries(searchParams.entries());
  const [searchInput, setSearchInput] = useState(query.search || '');
  const sortValue = `${query.sort || 'severity'}:${query.order || 'desc'}`;
  const hasFilters = ['severity', 'tool', 'category', 'status', 'search'].some((k) => query[k]);

  // load the scan
  const loadScan = useCallback(async () => {
    try {
      setScan(await scansApi.get(id));
      setScanError(null);
    } catch (err) {
      setScanError(err);
    }
  }, [id]);

  useEffect(() => {
    loadScan();
  }, [loadScan]);

  // poll while queued/running
  const isActive = scan && ACTIVE_SCAN_STATUSES.includes(scan.status);
  useEffect(() => {
    if (!isActive) return undefined;
    const timer = setTimeout(loadScan, POLL_MS);
    return () => clearTimeout(timer);
  }, [isActive, scan, loadScan]);

  // load findings once the scan is completed, and whenever filters change
  const searchKey = searchParams.toString();
  const loadFindings = useCallback(async () => {
    setFindingsLoading(true);
    setFindingsError(null);
    try {
      const params = Object.fromEntries(new URLSearchParams(searchKey).entries());
      setFindings(await findingsApi.list(id, { limit: 20, ...params }));
    } catch (err) {
      setFindingsError(err);
    } finally {
      setFindingsLoading(false);
    }
  }, [id, searchKey]);

  const completed = scan?.status === 'completed';
  useEffect(() => {
    if (completed) loadFindings();
  }, [completed, loadFindings]);

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    if (!('page' in changes)) next.delete('page'); // new filter -> back to page 1
    setSearchParams(next);
  };

  const onSearch = (e) => {
    e.preventDefault();
    updateParams({ search: searchInput.trim() });
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const onFindingUpdated = (updated) => {
    setFindings((prev) => ({ ...prev, data: prev.data.map((f) => (f.id === updated.id ? updated : f)) }));
  };

  if (scanError) {
    return (
      <section>
        <ErrorMessage error={scanError} onRetry={scanError.status === 404 ? undefined : loadScan} />
        <Link to="/projects">Back to projects</Link>
      </section>
    );
  }
  if (!scan) return <Spinner label="Loading scan..." />;

  return (
    <section>
      <Toast message={flash} onClose={clearFlash} />
      <p><Link to={`/projects/${scan.project.id}`}>← {scan.project.name}</Link></p>
      <div className="page-header">
        <h1>Scan #{scan.id}</h1>
        <StatusBadge status={scan.status} />
      </div>

      <div className="card">
        <dl className="meta-list">
          <div><dt>File</dt><dd>{scan.originalFilename} ({formatBytes(scan.fileSize)})</dd></div>
          <div><dt>Uploaded</dt><dd>{formatDate(scan.createdAt)}</dd></div>
          <div><dt>Finished</dt><dd>{formatDate(scan.finishedAt)}</dd></div>
        </dl>
      </div>

      {isActive && (
        <div className="card scan-progress">
          <Spinner label={scan.status === 'queued' ? 'Waiting to start...' : 'Scanning with Semgrep, Gitleaks and Bandit... this can take a minute.'} />
        </div>
      )}

      {scan.status === 'failed' && (
        <ErrorMessage error={`Scan failed: ${scan.errorMessage || 'unknown error'}`} />
      )}

      {completed && (
        <>
          {scan.errorMessage && (
            <div className="alert alert-warning" role="status"><p>{scan.errorMessage}</p></div>
          )}

          <h2>Summary</h2>
          <ul className="summary-grid" aria-label="Findings by severity">
            {SEVERITIES.map((sev) => (
              <li key={sev}>
                <button
                  type="button"
                  className={`summary-card sev-${sev} ${query.severity === sev ? 'selected' : ''}`}
                  aria-pressed={query.severity === sev}
                  onClick={() => updateParams({ severity: query.severity === sev ? '' : sev })}
                >
                  <span className="summary-count">{scan[`${sev}Count`]}</span>
                  <span>{humanize(sev)}</span>
                </button>
              </li>
            ))}
            <li>
              <div className="summary-card total">
                <span className="summary-count">{scan.totalFindings}</span>
                <span>Total</span>
              </div>
            </li>
          </ul>

          <h2>Findings</h2>
          <div className="toolbar filters">
            <form className="search-form" role="search" onSubmit={onSearch}>
              <label htmlFor="finding-search" className="sr-only">Search findings</label>
              <input id="finding-search" type="search" placeholder="Search title, file or rule..."
                value={searchInput} onChange={(e) => setSearchInput(e.target.value)} maxLength={100} />
              <button type="submit" className="btn btn-secondary">Search</button>
            </form>
            {FILTERS.map((f) => (
              <div key={f.key} className="filter">
                <label htmlFor={`filter-${f.key}`}>{f.label}</label>
                <select id={`filter-${f.key}`} value={query[f.key] || ''}
                  onChange={(e) => updateParams({ [f.key]: e.target.value })}>
                  <option value="">All</option>
                  {f.values.map((v) => <option key={v} value={v}>{humanize(v)}</option>)}
                </select>
              </div>
            ))}
            <div className="filter">
              <label htmlFor="finding-sort">Sort</label>
              <select id="finding-sort" value={sortValue}
                onChange={(e) => {
                  const [sort, order] = e.target.value.split(':');
                  updateParams({ sort, order });
                }}>
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            {hasFilters && (
              <button type="button" className="btn btn-secondary btn-small" onClick={clearFilters}>Clear filters</button>
            )}
          </div>

          {findingsLoading && <Spinner label="Loading findings..." />}
          {!findingsLoading && findingsError && <ErrorMessage error={findingsError} onRetry={loadFindings} />}
          {!findingsLoading && !findingsError && findings.data.length === 0 && (
            hasFilters
              ? <EmptyState title="No findings match these filters" />
              : <EmptyState title="No issues found" message="The scanners did not report any problems in this code." />
          )}
          {!findingsLoading && !findingsError && findings.data.length > 0 && (
            <>
              <p className="text-muted">{findings.meta.total} finding(s)</p>
              <ul className="finding-list">
                {findings.data.map((f) => (
                  <FindingItem key={f.id} finding={f} onUpdated={onFindingUpdated} />
                ))}
              </ul>
              <Pagination meta={findings.meta} onPageChange={(n) => updateParams({ page: String(n) })} />
            </>
          )}
        </>
      )}
    </section>
  );
}
