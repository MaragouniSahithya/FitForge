import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Lock, LogOut, Save, Eye, EyeOff } from 'lucide-react';

// Decode JWT payload without verifying — used only for display, not for auth decisions.
const decodeToken = (token) => {
  try {
    return JSON.parse(atob(token.split('.')[1]));
  } catch {
    return null;
  }
};

const Profile = () => {
  const navigate = useNavigate();
  const { token, login, logout } = useAuth();

  const API_URL = import.meta.env.VITE_API_URL || '';

  // ── Decoded token payload ──
  const decoded = decodeToken(token);

  // ── Profile name state ──
  const [profileName,   setProfileName]   = useState(decoded?.name  || '');
  const [profileEmail,  setProfileEmail]  = useState(decoded?.email || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg,    setProfileMsg]    = useState({ text: '', type: '' }); // type: 'success' | 'error'

  // ── Latest plan stats (read-only) ──
  const [planStats,    setPlanStats]    = useState(null);
  const [latestPlan,   setLatestPlan]   = useState(null); // full plan object for back-navigation
  const [statsLoading, setStatsLoading] = useState(true);
  const [backLoading,  setBackLoading]  = useState(false);

  // ── Password state ──
  const [currentPassword,   setCurrentPassword]   = useState('');
  const [newPassword,       setNewPassword]       = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword,     setShowNewPassword]     = useState(false);
  const [passwordSaving,    setPasswordSaving]    = useState(false);
  const [passwordMsg,       setPasswordMsg]       = useState({ text: '', type: '' });

  // ─── Fetch latest plan to display stats ───────────────────────────────────
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/plan/history`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const plans = response.data.plans || [];
        if (plans.length > 0) {
          setPlanStats(plans[0].inputs);
          setLatestPlan(plans[0]); // store full object for back-navigation
        }
      } catch (err) {
        console.error('Failed to fetch plan stats:', err.message);
      } finally {
        setStatsLoading(false);
      }
    };
    fetchStats();
  }, [token, API_URL]);

  // ─── Save profile name ────────────────────────────────────────────────────
  const handleProfileSave = async () => {
    if (!profileName.trim()) {
      setProfileMsg({ text: 'Name cannot be empty.', type: 'error' });
      return;
    }
    setProfileSaving(true);
    setProfileMsg({ text: '', type: '' });
    try {
      const response = await axios.put(
        `${API_URL}/api/auth/profile`,
        { name: profileName.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Backend issues a new JWT with the updated name — update AuthContext
      login(response.data.token);
      setProfileMsg({ text: 'Name updated successfully!', type: 'success' });
    } catch (err) {
      setProfileMsg({ text: err.response?.data?.message || 'Failed to update profile.', type: 'error' });
    } finally {
      setProfileSaving(false);
    }
  };

  // ─── Change password ──────────────────────────────────────────────────────
  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword) {
      setPasswordMsg({ text: 'Please fill in both password fields.', type: 'error' });
      return;
    }
    setPasswordSaving(true);
    setPasswordMsg({ text: '', type: '' });
    try {
      await axios.put(
        `${API_URL}/api/auth/password`,
        { currentPassword, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPasswordMsg({ text: 'Password changed successfully!', type: 'success' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPasswordMsg({ text: err.response?.data?.message || 'Failed to change password.', type: 'error' });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // ─── Navigate back to Plan, passing the plan data as state so Plan.jsx
  // ─── can render immediately without an additional API round-trip.
  const handleBackToPlan = async () => {
    // If we already fetched the plan during this session, navigate instantly.
    if (latestPlan) {
      navigate('/plan', {
        state: {
          planData: {
            plan:      latestPlan.plan,
            createdAt: latestPlan.createdAt,
            planId:    latestPlan._id,
          },
        },
      });
      return;
    }

    // Edge case: stats haven't loaded yet (very fast click) — just navigate
    // and let Plan.jsx fetch from history itself.
    setBackLoading(true);
    try {
      const response = await axios.get(`${API_URL}/api/plan/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const plans = response.data.plans || [];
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
        // No plan exists — send to onboarding
        navigate('/onboarding');
      }
    } catch {
      // On API error fall back gracefully — Plan.jsx will attempt its own fetch
      navigate('/plan');
    } finally {
      setBackLoading(false);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <motion.div
      className="profile-page animated-bg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Back button */}
      <button
        className="btn-ghost profile-back-btn"
        onClick={handleBackToPlan}
        disabled={backLoading}
        title="Back to Plan"
      >
        {backLoading
          ? <><span className="spinner-small" style={{ marginRight: 0 }} /> Loading...</>
          : <><ArrowLeft size={18} /> Back to Plan</>}
      </button>

      <div className="profile-wrapper">
        {/* Page title */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div className="profile-avatar">
            <User size={36} color="var(--accent-indigo)" />
          </div>
          <h1 className="auth-title" style={{ fontFamily: 'Space Grotesk', fontSize: '2rem' }}>
            Your Profile
          </h1>
          <p className="auth-subtitle">{profileEmail}</p>
        </div>

        {/* ── Section 1: Fitness Stats (read-only from latest plan) ── */}
        <motion.div
          className="profile-section glass-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="profile-section__header">
            <User size={20} color="var(--accent-indigo)" />
            <h2 className="profile-section__title">Fitness Stats</h2>
          </div>
          <p className="auth-subtitle" style={{ marginBottom: '1.25rem', fontSize: '0.85rem' }}>
            Pulled from your latest plan. Update these by generating a new plan.
          </p>

          {statsLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-secondary)' }}>
              <span className="spinner-small"></span> Loading stats...
            </div>
          ) : planStats ? (
            <div className="stats-grid">
              {[
                { label: 'Age',           value: `${planStats.age} yrs`            },
                { label: 'Weight',        value: `${planStats.weight} kg`          },
                { label: 'Height',        value: `${planStats.height} cm`          },
                { label: 'Goal',          value: planStats.goal                    },
                { label: 'Fitness Level', value: planStats.fitnessLevel            },
                { label: 'Diet Type',     value: planStats.dietType                },
              ].map(({ label, value }) => (
                <div key={label} className="stat-chip glass-card">
                  <div className="stat-chip__label">{label}</div>
                  <div className="stat-chip__value">{value}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="auth-subtitle">No plan generated yet.</p>
          )}

          <button
            className="btn-ghost"
            style={{ marginTop: '1.25rem' }}
            onClick={() => navigate('/onboarding')}
          >
            <span>⚡</span> Generate New Plan to Update Stats
          </button>
        </motion.div>

        {/* ── Section 2: Edit Name ── */}
        <motion.div
          className="profile-section glass-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="profile-section__header">
            <User size={20} color="var(--accent-indigo)" />
            <h2 className="profile-section__title">Display Name</h2>
          </div>

          <div className="form-group">
            <label htmlFor="profile-name">Full Name</label>
            <input
              id="profile-name"
              type="text"
              className="input-glass"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="Your name"
            />
          </div>

          {profileMsg.text && (
            <div
              className={profileMsg.type === 'success' ? 'text-success' : 'text-error'}
              style={{ marginTop: '0.5rem' }}
            >
              {profileMsg.text}
            </div>
          )}

          <button
            className="btn-primary"
            style={{ marginTop: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}
            onClick={handleProfileSave}
            disabled={profileSaving}
          >
            {profileSaving
              ? <><span className="spinner-small"></span> Saving...</>
              : <><Save size={16} /> Save Name</>}
          </button>
        </motion.div>

        {/* ── Section 3: Change Password ── */}
        <motion.div
          className="profile-section glass-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="profile-section__header">
            <Lock size={20} color="var(--accent-indigo)" />
            <h2 className="profile-section__title">Change Password</h2>
          </div>

          <div className="form-group">
            <label htmlFor="current-pw">Current Password</label>
            <div className="input-wrapper">
              <input
                id="current-pw"
                type={showCurrentPassword ? 'text' : 'password'}
                className="input-glass"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowCurrentPassword(prev => !prev)}
                tabIndex={-1}
                aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
              >
                {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label htmlFor="new-pw">New Password</label>
            <div className="input-wrapper">
              <input
                id="new-pw"
                type={showNewPassword ? 'text' : 'password'}
                className="input-glass"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowNewPassword(prev => !prev)}
                tabIndex={-1}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {passwordMsg.text && (
            <div
              className={passwordMsg.type === 'success' ? 'text-success' : 'text-error'}
              style={{ marginTop: '0.5rem' }}
            >
              {passwordMsg.text}
            </div>
          )}

          <button
            className="btn-primary"
            style={{ marginTop: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}
            onClick={handlePasswordChange}
            disabled={passwordSaving}
          >
            {passwordSaving
              ? <><span className="spinner-small"></span> Changing...</>
              : <><Lock size={16} /> Change Password</>}
          </button>
        </motion.div>

        {/* ── Section 4: Logout ── */}
        <motion.div
          className="profile-section glass-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          style={{ textAlign: 'center' }}
        >
          <p className="auth-subtitle" style={{ marginBottom: '1rem' }}>
            Sign out of your FitForge account on this device.
          </p>
          <button
            className="btn-ghost danger"
            style={{ margin: '0 auto', display: 'flex', alignItems: 'center', gap: '8px' }}
            onClick={handleLogout}
          >
            <LogOut size={18} /> Logout
          </button>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Profile;
