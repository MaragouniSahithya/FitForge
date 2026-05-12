import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { token, login } = useAuth();
  const navigate = useNavigate();

  // If already authenticated (e.g. navigated here manually), bounce away
  useEffect(() => {
    if (token) navigate('/plan', { replace: true });
  }, [token, navigate]);

  const handleSubmit = async () => {
    setError('');
    setLoading(true);

    try {
      const API_URL = import.meta.env.VITE_API_URL || '';

      // Step 1: Authenticate and store the token
      const response = await axios.post(`${API_URL}/api/auth/login`, {
        email,
        password,
      });

      const newToken = response.data.token;
      login(newToken);

      // Step 2: Check plan history to decide where to send the user.
      // Returning user with saved plans → /plan (which will auto-load their latest).
      // Brand-new user (0 plans) → /onboarding to generate their first plan.
      try {
        const historyResponse = await axios.get(`${API_URL}/api/plan/history`, {
          headers: { Authorization: `Bearer ${newToken}` },
        });
        const count = historyResponse.data.count ?? 0;
        navigate(count > 0 ? '/plan' : '/onboarding', { replace: true });
      } catch {
        // If the history check fails for any reason, send to onboarding safely
        navigate('/onboarding', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="auth-page animated-bg"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.4 }}
    >
      <div className="auth-card glass-card">
        <div className="auth-header">
          <h1 className="auth-title" style={{ fontFamily: 'Space Grotesk' }}>
            <span className="white">Fit</span>
            <span className="indigo">Forge</span>
          </h1>
          <p className="auth-subtitle">Welcome back to the forge.</p>
        </div>

        <div className="auth-form">
          {error && <div className="text-error">{error}</div>}

          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <input
              type="email"
              id="email"
              className="input-glass"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              className="input-glass"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button className="btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? <><span className="spinner-small"></span> Logging in...</> : 'Login'}
          </button>
        </div>

        <div className="auth-footer">
          Don't have an account? <Link to="/register">Create one</Link>
        </div>
      </div>
    </motion.div>
  );
};

export default Login;
