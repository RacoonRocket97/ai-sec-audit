import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { projectsApi } from '../api/projects.api.js';
import FormField from '../components/FormField.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Spinner from '../components/Spinner.jsx';
import { fieldErrorsFromApi, hasErrors, validateProject } from '../utils/validation.js';

// One form for both "create" (/projects/new) and "edit" (/projects/:id/edit).
export default function ProjectFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [values, setValues] = useState({ name: '', description: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // In edit mode, load the current values first.
  useEffect(() => {
    if (!isEdit) return;
    projectsApi
      .get(id)
      .then((p) => setValues({ name: p.name, description: p.description || '' }))
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError(null);
    const clientErrors = validateProject(values);
    setErrors(clientErrors);
    if (hasErrors(clientErrors)) return;

    const payload = { name: values.name.trim(), description: values.description.trim() };
    setSubmitting(true);
    try {
      const saved = isEdit ? await projectsApi.update(id, payload) : await projectsApi.create(payload);
      navigate(`/projects/${saved.id}`, { state: { flash: isEdit ? 'Project updated' : 'Project created' } });
    } catch (err) {
      setErrors(fieldErrorsFromApi(err));
      setServerError(err);
      setSubmitting(false);
    }
  };

  if (loading) return <Spinner label="Loading project..." />;
  if (loadError) return <ErrorMessage error={loadError} />;

  return (
    <section>
      <h1>{isEdit ? 'Edit project' : 'New project'}</h1>
      <form className="form card" onSubmit={onSubmit} noValidate>
        <ErrorMessage error={serverError} />
        <FormField id="name" label="Project name" value={values.name} onChange={onChange}
          error={errors.name} maxLength={100} required />
        <FormField id="description" label="Description (optional)" as="textarea" rows={4}
          value={values.description} onChange={onChange} error={errors.description} maxLength={1000} />
        <div className="form-actions">
          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create project'}
          </button>
          <Link to={isEdit ? `/projects/${id}` : '/projects'} className="btn btn-secondary">Cancel</Link>
        </div>
      </form>
    </section>
  );
}
