import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../api/admin.api.js';
import { useAuth } from '../context/AuthContext.jsx';
import AdminNav from '../components/AdminNav.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Pagination from '../components/Pagination.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Toast from '../components/Toast.jsx';
import { formatDate } from '../utils/format.js';

// Admin: search users, change role, activate/deactivate, delete.
export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = Object.fromEntries(searchParams.entries());

  const [searchInput, setSearchInput] = useState(query.search || '');
  const [result, setResult] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [toast, setToast] = useState('');

  const searchKey = searchParams.toString();
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = Object.fromEntries(new URLSearchParams(searchKey).entries());
      setResult(await adminApi.listUsers({ limit: 10, ...params }));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [searchKey]);

  useEffect(() => {
    load();
  }, [load]);

  const updateParams = (changes) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in changes)) next.delete('page');
    setSearchParams(next);
  };

  // runs an admin action, then reloads the list so the UI shows the server state
  const runAction = async (userId, action, successText) => {
    setBusyId(userId);
    setActionError(null);
    try {
      await action();
      setToast(successText);
      await load();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusyId(null);
    }
  };

  const onRoleChange = (u, role) =>
    runAction(u.id, () => adminApi.updateUser(u.id, { role }), `${u.name} is now ${role}`);

  const onToggleActive = (u) =>
    runAction(u.id, () => adminApi.updateUser(u.id, { isActive: !u.isActive }),
      `${u.name} ${u.isActive ? 'deactivated' : 'activated'}`);

  const onDelete = async () => {
    const u = toDelete;
    await runAction(u.id, () => adminApi.deleteUser(u.id), `${u.name} deleted`);
    setToDelete(null);
  };

  return (
    <section>
      <Toast message={toast} onClose={() => setToast('')} />
      <h1>Administration</h1>
      <AdminNav />

      <div className="toolbar filters">
        <form className="search-form" role="search"
          onSubmit={(e) => { e.preventDefault(); updateParams({ search: searchInput.trim() }); }}>
          <label htmlFor="user-search" className="sr-only">Search users by name or email</label>
          <input id="user-search" type="search" placeholder="Search name or email..." maxLength={100}
            value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
          <button type="submit" className="btn btn-secondary">Search</button>
        </form>
        <div className="filter">
          <label htmlFor="user-role">Role</label>
          <select id="user-role" value={query.role || ''} onChange={(e) => updateParams({ role: e.target.value })}>
            <option value="">All</option>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div className="filter">
          <label htmlFor="user-active">Status</label>
          <select id="user-active" value={query.isActive || ''} onChange={(e) => updateParams({ isActive: e.target.value })}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Disabled</option>
          </select>
        </div>
      </div>

      <ErrorMessage error={actionError} />
      {loading && <Spinner label="Loading users..." />}
      {!loading && error && <ErrorMessage error={error} onRetry={load} />}
      {!loading && !error && result.data.length === 0 && <EmptyState title="No users found" />}

      {!loading && !error && result.data.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">User</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Projects</th>
                  <th scope="col">Registered</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((u) => {
                  const isMe = u.id === me.id;
                  const busy = busyId === u.id;
                  return (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.name}</strong>{isMe && <span className="text-muted"> (you)</span>}
                        <br />
                        <span className="text-muted">{u.email}</span>
                      </td>
                      <td>
                        <label htmlFor={`role-${u.id}`} className="sr-only">Role of {u.name}</label>
                        <select id={`role-${u.id}`} value={u.role} disabled={isMe || busy}
                          onChange={(e) => onRoleChange(u, e.target.value)}>
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        <span className={`badge ${u.isActive ? 'badge-status-completed' : 'badge-status-failed'}`}>
                          {u.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td>{u.projectCount}</td>
                      <td>{formatDate(u.createdAt)}</td>
                      <td className="actions">
                        <button type="button" className="btn btn-secondary btn-small" disabled={isMe || busy}
                          onClick={() => onToggleActive(u)}>
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button type="button" className="btn btn-danger btn-small" disabled={isMe || busy}
                          onClick={() => setToDelete(u)} aria-label={`Delete ${u.name}`}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination meta={result.meta} onPageChange={(n) => updateParams({ page: String(n) })} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete user?"
        message={toDelete ? `${toDelete.name} (${toDelete.email}) and all of their projects, scans and findings will be permanently deleted.` : ''}
        busy={Boolean(busyId)}
        onConfirm={onDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
