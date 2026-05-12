import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Brain, Activity, UtensilsCrossed, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEffect } from 'react';

const Landing = () => {
  const navigate = useNavigate();
  const { token } = useAuth();

  // Redirect if already logged in
  useEffect(() => {
    if (token) {
      navigate('/plan');
    }
  }, [token, navigate]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.2 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { type: 'spring', stiffness: 100 }
    }
  };

  return (
    <motion.div 
      className="landing-page animated-bg"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <nav className="landing-nav">
        <div className="logo" style={{ fontSize: '24px', fontWeight: '800', fontFamily: 'Space Grotesk' }}>
          <span style={{ color: '#fff' }}>Fit</span>
          <span style={{ color: 'var(--accent-indigo)' }}>Forge</span>
        </div>
        <div className="nav-actions">
          <button className="btn-ghost" onClick={() => navigate('/login')}>Login</button>
        </div>
      </nav>

      <main className="landing-hero">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          style={{ zIndex: 1 }}
        >
          <motion.h1 variants={itemVariants} className="hero-title">
            Forge Your Perfect Body
          </motion.h1>
          <motion.p variants={itemVariants} className="hero-subtitle">
            Harness the power of Gemini AI to generate a hyper-personalized 7-day diet and workout plan tailored perfectly to your goals, body, and lifestyle.
          </motion.p>
          <motion.div variants={itemVariants} className="hero-ctas">
            <button className="btn-primary" onClick={() => navigate('/register')} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '16px 32px', fontSize: '1.125rem' }}>
              Get Started Free <ChevronRight size={20} />
            </button>
          </motion.div>
        </motion.div>
      </main>

      <section className="features-section">
        <motion.div 
          className="features-grid"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={containerVariants}
        >
          <motion.div variants={itemVariants} className="feature-card glass-card">
            <div className="feature-icon"><Brain size={24} /></div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>AI-Powered Intelligence</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Advanced LLMs analyze your unique body stats and goals to create a schedule that actually works.</p>
          </motion.div>

          <motion.div variants={itemVariants} className="feature-card glass-card">
            <div className="feature-icon"><UtensilsCrossed size={24} /></div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Macro-Balanced Meals</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Delicious daily meal plans tailored to your diet preferences (Vegan, Vegetarian, Keto, etc.).</p>
          </motion.div>

          <motion.div variants={itemVariants} className="feature-card glass-card">
            <div className="feature-icon"><Activity size={24} /></div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Targeted Workouts</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Daily routines mapped exactly to your fitness level, avoiding overtraining while maximizing results.</p>
          </motion.div>
        </motion.div>
      </section>

      <section className="how-it-works">
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>How It Works</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Three simple steps to your new routine.</p>
        </div>

        <motion.div 
          className="steps-container"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={containerVariants}
        >
          <motion.div variants={itemVariants} className="step-row">
            <div className="step-number">1</div>
            <div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Build Your Profile</h3>
              <p style={{ color: 'var(--text-secondary)' }}>Input your age, weight, height, and fitness goals into our intuitive onboarding flow.</p>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="step-row">
            <div className="step-number">2</div>
            <div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>AI Generation</h3>
              <p style={{ color: 'var(--text-secondary)' }}>Our Gemini-powered engine crafts a custom 7-day schedule balancing your macros and workouts.</p>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="step-row">
            <div className="step-number">3</div>
            <div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Follow & Track</h3>
              <p style={{ color: 'var(--text-secondary)' }}>Download your plan as a PDF, hit the gym, and start forging your perfect body.</p>
            </div>
          </motion.div>
        </motion.div>
      </section>

      <footer className="landing-footer">
        <p>Powered by Gemini AI • 10,000+ Plans Generated</p>
        <p style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>© {new Date().getFullYear()} FitForge. All rights reserved.</p>
      </footer>
    </motion.div>
  );
};

export default Landing;
