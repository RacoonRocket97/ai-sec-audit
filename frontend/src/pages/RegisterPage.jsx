import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import FormField from '../components/FormField.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { fieldErrorsFromApi, hasErrors, validateRegister } from '../utils/validation.js';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError(null);
    const clientErrors = validateRegister(values);
    setErrors(clientErrors);
    if (hasErrors(clientErrors)) return;

    setSubmitting(true);
    try {
      await register({ name: values.name.trim(), email: values.email.trim(), password: values.password });
      navigate('/projects', { replace: true });
    } catch (err) {
      setErrors(fieldErrorsFromApi(err));
      setServerError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-page">
      <h1>Create an account</h1>
      <form className="form card" onSubmit={onSubmit} noValidate>
        <ErrorMessage error={serverError} />
        <FormField id="name" label="Name" autoComplete="name"
          value={values.name} onChange={onChange} error={errors.name} />
        <FormField id="email" label="Email" type="email" autoComplete="email"
          value={values.email} onChange={onChange} error={errors.email} />
        <FormField id="password" label="Password (8+ characters, a letter and a digit)" type="password"
          autoComplete="new-password" value={values.password} onChange={onChange} error={errors.password} />
        <FormField id="confirmPassword" label="Confirm password" type="password" autoComplete="new-password"
          value={values.confirmPassword} onChange={onChange} error={errors.confirmPassword} />
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Register'}
        </button>
        <p className="text-muted">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </form>
    </section>
  );
}
