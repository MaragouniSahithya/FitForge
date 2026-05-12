import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Check } from 'lucide-react';

const loadingMessages = [
  "Our AI is analyzing your body stats...",
  "Calculating optimal daily macros...",
  "Forging your personalized workout routine...",
  "Balancing your diet preferences...",
  "Finalizing your 7-day schedule..."
];

const Onboarding = () => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState('');
  const { token } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    age: '',
    weight: '',
    height: '',
    goal: 'Lose Weight',
    fitnessLevel: 'Beginner',
    dietType: 'Vegetarian',
    healthConditions: '',
  });

  useEffect(() => {
    let interval;
    if (loading) {
      interval = setInterval(() => {
        setLoadingMsgIdx((prev) => (prev + 1) % loadingMessages.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRadioChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleNext = () => setStep((s) => Math.min(s + 1, 3));
  const handleBack = () => setStep((s) => Math.max(s - 1, 1));

  const handleSubmit = async () => {
    setLoading(true);
    setError('');

    try {
      const API_URL = import.meta.env.VITE_API_URL || '';
      const response = await axios.post(
        `${API_URL}/api/plan/generate`,
        {
          age: Number(formData.age),
          weight: Number(formData.weight),
          height: Number(formData.height),
          goal: formData.goal,
          fitnessLevel: formData.fitnessLevel,
          dietType: formData.dietType,
          healthConditions: formData.healthConditions || 'None',
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      navigate('/plan', { state: { planData: response.data } });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to generate plan. Please try again.');
      setLoading(false);
    }
  };

  const progressWidth = `${(step / 3) * 100}%`;
  const stepLabels = ['Body Stats', 'Fitness Goals', 'Diet Preferences'];

  const stepVariants = {
    hidden: { opacity: 0, x: 50 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
    exit: { opacity: 0, x: -50, transition: { duration: 0.3 } }
  };

  return (
    <motion.div 
      className="onboarding-page animated-bg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="onboarding-card glass-card">
        {/* Progress Bar */}
        <div className="progress-container">
          <div className="progress-label">
            <span>Step {step} of 3</span>
            <span style={{ color: 'var(--accent-indigo)', fontWeight: '600' }}>{stepLabels[step - 1]}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: progressWidth }}></div>
          </div>
        </div>

        {error && <div className="text-error" style={{ marginBottom: '1rem' }}>{error}</div>}

        <AnimatePresence mode="wait">
          {/* Step 1: Body Stats */}
          {step === 1 && (
            <motion.div 
              key="step1"
              variants={stepVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="auth-form"
            >
              <h2 className="auth-title" style={{ fontSize: '2rem', fontFamily: 'Space Grotesk' }}>Body Stats</h2>
              <p className="auth-subtitle" style={{ marginBottom: '1rem' }}>Tell us about yourself to tailor your plan.</p>
              
              <div className="form-group">
                <label>Age</label>
                <input
                  type="number"
                  name="age"
                  className="input-glass"
                  value={formData.age}
                  onChange={handleChange}
                  placeholder="e.g. 25"
                  min="10"
                  max="100"
                />
              </div>
              <div className="form-group">
                <label>Weight (kg)</label>
                <input
                  type="number"
                  name="weight"
                  className="input-glass"
                  value={formData.weight}
                  onChange={handleChange}
                  placeholder="e.g. 70"
                  min="30"
                  max="300"
                />
              </div>
              <div className="form-group">
                <label>Height (cm)</label>
                <input
                  type="number"
                  name="height"
                  className="input-glass"
                  value={formData.height}
                  onChange={handleChange}
                  placeholder="e.g. 175"
                  min="100"
                  max="250"
                />
              </div>
            </motion.div>
          )}

          {/* Step 2: Fitness Goal */}
          {step === 2 && (
            <motion.div 
              key="step2"
              variants={stepVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="auth-form"
            >
              <h2 className="auth-title" style={{ fontSize: '2rem', fontFamily: 'Space Grotesk' }}>Fitness Goal</h2>
              <p className="auth-subtitle" style={{ marginBottom: '1rem' }}>What are you looking to achieve?</p>
              
              <div className="form-group">
                <label>Goal</label>
                <div className="radio-group">
                  {[
                    { label: 'Lose Weight', icon: '🔥' },
                    { label: 'Gain Muscle', icon: '💪' },
                    { label: 'Maintain', icon: '⚖️' },
                  ].map((opt) => (
                    <label
                      key={opt.label}
                      className={`radio-card ${formData.goal === opt.label ? 'selected' : ''}`}
                      onClick={() => handleRadioChange('goal', opt.label)}
                    >
                      <Check size={20} className="radio-check" />
                      <span className="radio-icon">{opt.icon}</span>
                      <span className="radio-label">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label>Fitness Level</label>
                <div className="radio-group">
                  {[
                    { label: 'Beginner', icon: '🌱' },
                    { label: 'Intermediate', icon: '🏃' },
                    { label: 'Advanced', icon: '⚡' },
                  ].map((opt) => (
                    <label
                      key={opt.label}
                      className={`radio-card ${formData.fitnessLevel === opt.label ? 'selected' : ''}`}
                      onClick={() => handleRadioChange('fitnessLevel', opt.label)}
                    >
                      <Check size={20} className="radio-check" />
                      <span className="radio-icon">{opt.icon}</span>
                      <span className="radio-label">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 3: Diet Preferences */}
          {step === 3 && (
            <motion.div 
              key="step3"
              variants={stepVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="auth-form"
            >
              <h2 className="auth-title" style={{ fontSize: '2rem', fontFamily: 'Space Grotesk' }}>Diet Preferences</h2>
              <p className="auth-subtitle" style={{ marginBottom: '1rem' }}>Final touches for your nutrition.</p>
              
              <div className="form-group">
                <label>Diet Type</label>
                <div className="radio-group">
                  {[
                    { label: 'Vegetarian', icon: '🥦' },
                    { label: 'Non-Vegetarian', icon: '🍗' },
                    { label: 'Vegan', icon: '🌱' },
                  ].map((opt) => (
                    <label
                      key={opt.label}
                      className={`radio-card ${formData.dietType === opt.label ? 'selected' : ''}`}
                      onClick={() => handleRadioChange('dietType', opt.label)}
                    >
                      <Check size={20} className="radio-check" />
                      <span className="radio-icon">{opt.icon}</span>
                      <span className="radio-label">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label>Health Conditions (Optional)</label>
                <textarea
                  name="healthConditions"
                  className="input-glass"
                  value={formData.healthConditions}
                  onChange={handleChange}
                  placeholder="e.g. Peanut allergy, diabetes, etc."
                ></textarea>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation Buttons */}
        <div className="button-group">
          {step > 1 ? (
            <button className="btn-ghost" onClick={handleBack} disabled={loading}>
              Back
            </button>
          ) : (
            <div></div> /* Empty div for spacing */
          )}

          {step < 3 ? (
            <button 
              className="btn-primary" 
              onClick={handleNext}
              disabled={step === 1 && (!formData.age || !formData.weight || !formData.height)}
            >
              Next
            </button>
          ) : (
            <button className="btn-primary" onClick={handleSubmit} disabled={loading}>
              Generate My Plan
            </button>
          )}
        </div>

        {/* Loading Overlay */}
        <AnimatePresence>
          {loading && (
            <motion.div 
              className="loading-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="spinner"></div>
              <h2 style={{ fontFamily: 'Space Grotesk' }}>Forging your plan...</h2>
              <motion.p
                key={loadingMsgIdx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.5 }}
                style={{ color: 'var(--accent-indigo)', fontWeight: '500' }}
              >
                {loadingMessages[loadingMsgIdx]}
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default Onboarding;
