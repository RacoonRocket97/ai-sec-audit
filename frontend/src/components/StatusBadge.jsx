import { humanize } from '../utils/format.js';

// Coloured label for a scan status: queued | running | completed | failed
export default function StatusBadge({ status }) {
  return <span className={`badge badge-status-${status}`}>{humanize(status)}</span>;
}
