import { Link } from 'react-router-dom';

const NotFound = () => {
  return (
    <div className="auth-page" style={{ flexDirection: 'column', textAlign: 'center' }}>
      <h1 className="auth-title" style={{ fontSize: '4rem', marginBottom: '1rem' }}>
        <span className="indigo">404</span>
      </h1>
      <h2 style={{ color: '#fff', marginBottom: '1rem' }}>Lost in the Matrix?</h2>
      <p className="auth-subtitle" style={{ marginBottom: '2rem' }}>
        The page you are looking for doesn't exist or has been moved.
      </p>
      <Link to="/" className="btn-primary">
        Return to Base
      </Link>
    </div>
  );
};

export default NotFound;
