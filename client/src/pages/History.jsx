import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderOpen, LogOut, Plus, ChevronRight, UserCircle } from 'lucide-react';

const History = () => {
  const [plans,   setPlans]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      if (!token) return;
      try {
        const API_URL  = import.meta.env.VITE_API_URL || '';
        const response = await axios.get(`${API_URL}/api/plan/history`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (import.meta.env.DEV) {
          console.log('[DEBUG] Raw History API Response:', response.data);
        }

        setPlans(response.data.plans || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch plan history.');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [token]);

  // Pass planId and createdAt so Plan.jsx can evaluate the renewal banner
  // without needing an extra API call when navigated from History.
  const viewPlan = (planObj) => {
    navigate('/plan', {
      state: {
        planData: {
          plan:      planObj.plan,
          createdAt: planObj.createdAt,
          planId:    planObj._id,
        },
      },
    });
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const containerVariants = {
    hidden:  { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden:  { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <motion.div
      className="plan-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* ── Header ── */}
      <div className="plan-header">
        <div
          className="logo"
          onClick={() => {
            // Navigate to /plan only if we have a plan to display.
            // Passing state prevents the "No plan yet" guard from firing.
            if (plans.length > 0) {
              navigate('/plan', {
                state: {
                  planData: {
                    plan:      plans[0].plan,
                    createdAt: plans[0].createdAt,
                    planId:    plans[0]._id,
                  },
                },
              });
            } else {
              navigate('/onboarding');
            }
          }}
          style={{ cursor: 'pointer', fontFamily: 'Space Grotesk' }}
        >
          <span className="white">Fit</span>
          <span className="indigo">Forge</span>
        </div>
        <div className="header-actions">
          <button className="btn-ghost" onClick={() => navigate('/onboarding')} title="New Plan">
            <Plus size={18} /> <span className="hide-mobile">New Plan</span>
          </button>
          <button className="btn-ghost" onClick={() => navigate('/profile')} title="Profile">
            <UserCircle size={18} /> <span className="hide-mobile">Profile</span>
          </button>
          <button className="btn-ghost danger" onClick={handleLogout} title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="plan-content">
        <h2 className="section-title" style={{ fontFamily: 'Space Grotesk' }}>Your Plan History</h2>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: '#fff', padding: '2rem' }}
            >
              <span className="spinner-small"></span> Fetching history...
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-error"
              style={{ fontSize: '1rem', padding: '2rem' }}
            >
              {error}
            </motion.div>
          ) : plans.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="empty-state"
            >
              <div className="empty-icon">
                <FolderOpen size={40} />
              </div>
              <h3 style={{ color: '#fff', fontSize: '1.5rem', fontFamily: 'Space Grotesk' }}>No plans found</h3>
              <p className="auth-subtitle">
                You haven't forged any fitness plans yet. Start your journey by creating your first personalised routine.
              </p>
              <button className="btn-primary" onClick={() => navigate('/onboarding')} style={{ marginTop: '1rem' }}>
                Forge Your First Plan
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="list"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              {plans.map((planObj) => (
                <motion.div
                  variants={itemVariants}
                  key={planObj._id}
                  className="dashboard-card glass-card"
                  style={{
                    cursor: 'pointer',
                    padding: '24px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'nowrap',
                  }}
                  onClick={() => viewPlan(planObj)}
                  whileHover={{ scale: 1.01, backgroundColor: 'rgba(99, 102, 241, 0.05)' }}
                  whileTap={{ scale: 0.99 }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ color: 'var(--accent-indigo)', fontWeight: 'bold', marginBottom: '0.5rem', fontSize: '1.125rem' }}>
                      {new Date(planObj.createdAt).toLocaleDateString(undefined, {
                        weekday: 'short', year: 'numeric', month: 'long', day: 'numeric',
                      })}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                      <span><strong>Goal:</strong> {planObj.inputs.goal}</span>
                      <span><strong>Level:</strong> {planObj.inputs.fitnessLevel}</span>
                      <span><strong>Diet:</strong> {planObj.inputs.dietType}</span>
                    </div>
                  </div>
                  <div style={{ paddingLeft: '1rem' }}>
                    <ChevronRight size={24} color="var(--text-secondary)" />
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style>{`
        @media (max-width: 600px) {
          .hide-mobile { display: none; }
        }
      `}</style>
    </motion.div>
  );
};

export default History;
