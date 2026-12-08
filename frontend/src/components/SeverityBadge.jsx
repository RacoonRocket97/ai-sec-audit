import { humanize } from '../utils/format.js';

// Coloured label for a finding severity: critical | high | medium | low | info
export default function SeverityBadge({ severity }) {
  return <span className={`badge badge-sev-${severity}`}>{humanize(severity)}</span>;
}
