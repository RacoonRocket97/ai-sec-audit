import { useState } from 'react';
import { findingsApi, FINDING_STATUSES } from '../api/findings.api.js';
import SeverityBadge from './SeverityBadge.jsx';
import { humanize } from '../utils/format.js';

// One finding: severity, rule, location, code snippet, how to fix, triage status.
export default function FindingItem({ finding, onUpdated }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const selectId = `finding-status-${finding.id}`;

  const onStatusChange = async (e) => {
    const status = e.target.value;
    setSaving(true);
    setError('');
    try {
      onUpdated(await findingsApi.updateStatus(finding.id, status)); // show the value saved on the server
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className={`card finding finding-${finding.status}`}>
      <div className="finding-head">
        <SeverityBadge severity={finding.severity} />
        <h3 className="finding-title">{finding.title}</h3>
      </div>
      <p className="finding-meta">
        <code>{finding.filePath}{finding.line ? `:${finding.line}` : ''}</code>
        <span>{finding.tool} · {finding.ruleCode}</span>
        <span>{humanize(finding.category)}</span>
      </p>
      {finding.snippet && <pre className="snippet"><code>{finding.snippet}</code></pre>}
      {finding.recommendation && (
        <details>
          <summary>How to fix</summary>
          <p>{finding.recommendation}</p>
        </details>
      )}
      <div className="finding-status">
        <label htmlFor={selectId}>Status</label>
        <select id={selectId} value={finding.status} onChange={onStatusChange} disabled={saving}>
          {FINDING_STATUSES.map((s) => (
            <option key={s} value={s}>{humanize(s)}</option>
          ))}
        </select>
        {saving && <span className="text-muted">Saving...</span>}
        {error && <span className="field-error" role="alert">{error}</span>}
      </div>
    </li>
  );
}
