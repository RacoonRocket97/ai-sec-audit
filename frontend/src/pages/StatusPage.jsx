import { useCallback, useEffect, useState } from 'react';
import { healthApi } from '../api/health.api.js';
import Spinner from '../components/Spinner.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

// Shows whether the API and the database are reachable (frontend <-> backend <-> DB check).
export default function StatusPage() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStatus(await healthApi.get());
    } catch (err) {
      // 503 still contains data ({ status: 'degraded', db: 'down' })
      if (err.data?.data) setStatus(err.data.data);
      else setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section>
      <h1>System status</h1>
      {loading && <Spinner label="Checking API..." />}
      {!loading && error && <ErrorMessage error={error} onRetry={load} />}
      {!loading && status && (
        <div className="card">
          <p>API: <strong className="text-ok">online</strong></p>
          <p>
            Database:{' '}
            <strong className={status.db === 'up' ? 'text-ok' : 'text-bad'}>{status.db}</strong>
          </p>
          <button type="button" className="btn btn-secondary" onClick={load}>Refresh</button>
        </div>
      )}
    </section>
  );
}
