import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import FormField from '../components/FormField.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { fieldErrorsFromApi, hasErrors, validateLogin } from '../utils/validation.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError(null);
    const clientErrors = validateLogin(values);
    setErrors(clientErrors);
    if (hasErrors(clientErrors)) return;

    setSubmitting(true);
    try {
      await login(values.email.trim(), values.password);
      navigate(location.state?.from || '/projects', { replace: true });
    } catch (err) {
      setErrors(fieldErrorsFromApi(err));
      setServerError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <h1>Log in</h1>
      <form className="form card" onSubmit={onSubmit} noValidate>
        <ErrorMessage error={serverError} />
        <FormField id="email" label="Email" type="email" autoComplete="email"
          value={values.email} onChange={onChange} error={errors.email} />
        <FormField id="password" label="Password" type="password" autoComplete="current-password"
          value={values.password} onChange={onChange} error={errors.password} />
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
        <p className="text-muted">
          No account? <Link to="/register">Create one</Link>
        </p>
      </form>
    </section>
  );
}
