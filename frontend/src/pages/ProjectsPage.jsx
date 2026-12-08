import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { projectsApi } from '../api/projects.api.js';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Pagination from '../components/Pagination.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import useFlashMessage from '../hooks/useFlashMessage.js';
import { formatDate } from '../utils/format.js';

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'createdAt:asc', label: 'Oldest first' },
  { value: 'name:asc', label: 'Name A-Z' },
  { value: 'name:desc', label: 'Name Z-A' },
  { value: 'updatedAt:desc', label: 'Recently updated' },
];

// List of my projects with search, sorting and pagination.
// Filters live in the URL (?search=&sort=&order=&page=) so refresh/back keep them.
export default function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'createdAt';
  const order = searchParams.get('order') || 'desc';
  const page = Number(searchParams.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [flash, , clearFlash] = useFlashMessage();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await projectsApi.list({ search: search || undefined, sort, order, page, limit: 9 }));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [search, sort, order, page]);

  useEffect(() => {
    load();
  }, [load]);

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setSearchParams(next);
  };

  const onSearch = (e) => {
    e.preventDefault();
    updateParams({ search: searchInput.trim(), page: '' });
  };

  const onSortChange = (e) => {
    const [newSort, newOrder] = e.target.value.split(':');
    updateParams({ sort: newSort, order: newOrder, page: '' });
  };

  return (
    <section>
      <Toast message={flash} onClose={clearFlash} />
      <div className="page-header">
        <h1>My projects</h1>
        <Link to="/projects/new" className="btn">New project</Link>
      </div>

      <div className="toolbar">
        <form className="search-form" role="search" onSubmit={onSearch}>
          <label htmlFor="project-search" className="sr-only">Search projects by name</label>
          <input id="project-search" type="search" placeholder="Search by name..."
            value={searchInput} onChange={(e) => setSearchInput(e.target.value)} maxLength={100} />
          <button type="submit" className="btn btn-secondary">Search</button>
        </form>
        <label htmlFor="project-sort" className="sr-only">Sort projects</label>
        <select id="project-sort" value={`${sort}:${order}`} onChange={onSortChange}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {loading && <Spinner label="Loading projects..." />}
      {!loading && error && <ErrorMessage error={error} onRetry={load} />}

      {!loading && !error && result.data.length === 0 && (
        search ? (
          <EmptyState title="No projects match your search" message={`Nothing found for "${search}".`}>
            <button type="button" className="btn btn-secondary"
              onClick={() => { setSearchInput(''); updateParams({ search: '', page: '' }); }}>
              Clear search
            </button>
          </EmptyState>
        ) : (
          <EmptyState title="No projects yet" message="Create a project, then upload your code to scan it.">
            <Link to="/projects/new" className="btn">Create your first project</Link>
          </EmptyState>
        )
      )}

      {!loading && !error && result.data.length > 0 && (
        <>
          <ul className="card-grid">
            {result.data.map((p) => (
              <li key={p.id} className="card project-card">
                <h2><Link to={`/projects/${p.id}`}>{p.name}</Link></h2>
                <p className="text-muted clamp">{p.description || 'No description'}</p>
                <dl className="meta-list">
                  <div><dt>Scans</dt><dd>{p.scanCount}</dd></div>
                  <div>
                    <dt>Last scan</dt>
                    <dd>
                      {p.lastScan ? (
                        <>
                          <StatusBadge status={p.lastScan.status} /> {p.lastScan.totalFindings} findings
                        </>
                      ) : 'Never'}
                    </dd>
                  </div>
                  <div><dt>Created</dt><dd>{formatDate(p.createdAt)}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
          <Pagination meta={result.meta} onPageChange={(n) => updateParams({ page: String(n) })} />
        </>
      )}
    </section>
  );
}
