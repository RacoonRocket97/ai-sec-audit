import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="center-text">
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link to="/" className="btn">Go to home page</Link>
    </section>
  );
}
