import { useRef, useState } from 'react';
import { scansApi } from '../api/scans.api.js';
import ErrorMessage from './ErrorMessage.jsx';

const MAX_MB = 20;

// Upload a .zip of the project source code and start a scan.
// Client checks (type, size) give quick feedback; the server checks again.
export default function ScanUploadForm({ projectId, disabled, onUploaded }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [fieldError, setFieldError] = useState('');
  const [serverError, setServerError] = useState(null);
  const [progress, setProgress] = useState(null);

  const validate = (f) => {
    if (!f) return 'Please choose a .zip file';
    if (!f.name.toLowerCase().endsWith('.zip')) return 'Only .zip archives are accepted';
    if (f.size > MAX_MB * 1024 * 1024) return `File is larger than ${MAX_MB} MB`;
    if (f.size === 0) return 'File is empty';
    return '';
  };

  const onChange = (e) => {
    const chosen = e.target.files[0] || null;
    setFile(chosen);
    setServerError(null);
    setFieldError(chosen ? validate(chosen) : '');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const error = validate(file);
    setFieldError(error);
    if (error) return;

    setServerError(null);
    setProgress(0);
    try {
      const scan = await scansApi.upload(projectId, file, setProgress);
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      onUploaded(scan);
    } catch (err) {
      setServerError(err);
    } finally {
      setProgress(null);
    }
  };

  const uploading = progress !== null;

  return (
    <form className="card upload-form" onSubmit={onSubmit} noValidate>
      <h2>Scan source code</h2>
      <p className="text-muted">
        Upload your project as a .zip (max {MAX_MB} MB). The code is analysed statically in an isolated
        container, is never executed, and is deleted after the scan.
      </p>
      <ErrorMessage error={serverError} />
      <div className="field">
        <label htmlFor="archive">Project archive (.zip)</label>
        <input
          ref={inputRef}
          id="archive"
          name="archive"
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed"
          onChange={onChange}
          disabled={disabled || uploading}
          aria-invalid={fieldError ? 'true' : 'false'}
          aria-describedby={fieldError ? 'archive-error' : undefined}
        />
        {fieldError && <span id="archive-error" className="field-error">{fieldError}</span>}
      </div>
      {disabled && <p className="text-muted">A scan is already in progress for this project.</p>}
      <button type="submit" className="btn" disabled={disabled || uploading}>
        {uploading ? `Uploading... ${progress}%` : 'Upload and scan'}
      </button>
    </form>
  );
}
