import { useAuth } from '../context/AuthContext.jsx';

// TEMPORARY placeholder - replaced by the real projects list in Stage 4.
export default function ProjectsPage() {
  const { user } = useAuth();
  return (
    <section>
      <h1>My projects</h1>
      <p>
        Welcome, <strong>{user.name}</strong> ({user.role}). Projects will appear here.
      </p>
    </section>
  );
}
