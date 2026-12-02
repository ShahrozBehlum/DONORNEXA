import { Link } from "react-router-dom";

function NotFound() {
  return (
    <section className="page-container py-24 text-center">
      <p className="font-heading text-7xl font-bold text-gold">404</p>
      <h1 className="mt-4 text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-muted">The page you are looking for does not exist or was moved.</p>
      <Link to="/" className="btn-gold mt-8">Go to home page</Link>
    </section>
  );
}

export default NotFound;
