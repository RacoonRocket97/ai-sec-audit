import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// Reads a one-time success message passed through navigation:
//   navigate('/projects', { state: { flash: 'Project created' } })
// then removes it from history so it does not reappear on refresh.
export default function useFlashMessage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [message, setMessage] = useState(location.state?.flash || '');

  useEffect(() => {
    const flash = location.state?.flash;
    if (flash) {
      setMessage(flash);
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [location, navigate]);

  const clear = useCallback(() => setMessage(''), []);
  return [message, setMessage, clear];
}
