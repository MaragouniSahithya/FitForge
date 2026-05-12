import { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import jsPDF from 'jspdf';
import { FileDown, LogOut, ClipboardList, RotateCcw, UserCircle } from 'lucide-react';
import axios from 'axios';

// ─── Day helpers ──────────────────────────────────────────────────────────────
const DAY_NAMES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const getTodayStr = () => {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
};

const getTodayDateStr = () => new Date().toISOString().slice(0, 10); // YYYY-MM-DD

const MEAL_ICONS = {
  breakfast: '🌅',
  lunch:     '☀️',
  dinner:    '🌙',
  snack:     '🍎',
};

// ─── Component ────────────────────────────────────────────────────────────────
const Plan = () => {
  const location  = useLocation();
  const navigate  = useNavigate();
  const { logout, token } = useAuth();

  // ── Plan data state ──
  const [planData,      setPlanData]      = useState(null);
  const [planLoading,   setPlanLoading]   = useState(true);
  const [planCreatedAt, setPlanCreatedAt] = useState(null); // Date object
  const [planId,        setPlanId]        = useState(null);

  // ── Renewal banner state ──
  const [showBanner, setShowBanner] = useState(false);

  // ── Check-in state (scoped to today only) ──
  const [checkinMeals,    setCheckinMeals]    = useState({ breakfast: false, lunch: false, dinner: false, snack: false });
  const [checkinWorkouts, setCheckinWorkouts] = useState([]);
  const [savingLog,       setSavingLog]       = useState(false);
  const [logSaved,        setLogSaved]        = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');

  // ── PDF state ──
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  const API_URL       = import.meta.env.VITE_API_URL || '';
  const currentDayStr = getTodayStr();
  const todayDateStr  = getTodayDateStr();

  // ─── 1. Load plan on mount ─────────────────────────────────────────────────
  // Two-phase load strategy:
  //   Phase 1 — check React Router state (instant, no network call). This is set
  //             by Onboarding after generation, or by History when viewing a past plan.
  //   Phase 2 — if no router state (e.g. navigating back from Profile, refreshing the
  //             page, or typing the URL directly), fetch the user's latest plan from
  //             the database. This is the correct fallback — it only runs when needed.
  useEffect(() => {
    const controller = new AbortController();

    const loadPlan = async () => {
      // Phase 1: use router state if available
      const stateData = location.state?.planData;
      if (stateData?.plan) {
        setPlanData(stateData.plan);
        if (stateData.createdAt) setPlanCreatedAt(new Date(stateData.createdAt));
        if (stateData.planId)    setPlanId(stateData.planId);
        setPlanLoading(false);
        return;
      }

      // Phase 2: no router state — fetch the most recent plan from the database.
      // This handles: back-navigation from Profile, page refresh, direct URL access.
      try {
        const response = await axios.get(`${API_URL}/api/plan/history`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const plans = response.data.plans || [];
        if (plans.length > 0) {
          const latest = plans[0];
          setPlanData(latest.plan);
          setPlanCreatedAt(new Date(latest.createdAt));
          setPlanId(latest._id);
        }
        // plans.length === 0 → planData stays null → "No plan yet" guard renders
      } catch (err) {
        if (err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          console.error('Failed to fetch plan history:', err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setPlanLoading(false);
        }
      }
    };

    loadPlan();

    return () => controller.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Runs once on mount — token & location.state are captured at this point

  // ─── 2. Evaluate 7-day renewal banner once plan metadata is available ──────
  useEffect(() => {
    if (!planCreatedAt || !planId) return;

    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    const isPlanOld = Date.now() - planCreatedAt.getTime() >= sevenDays;
    if (!isPlanOld) return;

    const dismissKey = `fitforge_banner_dismissed_${planId}`;
    if (!localStorage.getItem(dismissKey)) {
      setShowBanner(true);
    }
  }, [planCreatedAt, planId]);

  // ─── 3. Fetch today's check-in log once plan is loaded ────────────────────
  useEffect(() => {
    if (!planData) return;

    const fetchTodayLog = async () => {
      const todayWorkouts = planData?.days?.[currentDayStr]?.workout || [];

      try {
        const response = await axios.get(`${API_URL}/api/progress/log`, {
          params:  { date: todayDateStr },
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.data.log) {
          const log = response.data.log;
          setCheckinMeals(log.meals || { breakfast: false, lunch: false, dinner: false, snack: false });
          // Align stored boolean array with current workout count (handles plan changes)
          const filled = todayWorkouts.map((_, i) => log.workouts?.[i] ?? false);
          setCheckinWorkouts(filled);
        } else {
          // No log yet — initialise empty checkboxes for today's workouts
          setCheckinWorkouts(new Array(todayWorkouts.length).fill(false));
        }
      } catch (err) {
        console.error('Failed to fetch today log:', err.message);
        setCheckinWorkouts(new Array(todayWorkouts.length).fill(false));
      }
    };

    fetchTodayLog();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planData]); // Re-runs only when plan data changes

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const handleSaveLog = useCallback(async () => {
    setSavingLog(true);
    setFeedbackMessage('');
    try {
      const response = await axios.post(
        `${API_URL}/api/checkin`,
        { date: todayDateStr, meals: checkinMeals, workouts: checkinWorkouts },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setLogSaved(true);
      if (response.data.message) {
        setFeedbackMessage(response.data.message);
      }
      setTimeout(() => setLogSaved(false), 3000);
    } catch (err) {
      console.error('Failed to save log:', err.message);
    } finally {
      setSavingLog(false);
    }
  }, [API_URL, todayDateStr, checkinMeals, checkinWorkouts, token]);

  const handleDismissBanner = () => {
    if (planId) {
      localStorage.setItem(`fitforge_banner_dismissed_${planId}`, String(Date.now()));
    }
    setShowBanner(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // ─── PDF export (unchanged logic, kept intact) ────────────────────────────
  const handleDownloadPDF = () => {
    if (isGeneratingPDF || !planData) return;
    setIsGeneratingPDF(true);

    setTimeout(() => {
      try {
        const { dailyCalories, macros, days } = planData;
        const pdf       = new jsPDF('p', 'mm', 'a4');
        const pageWidth  = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        const centerText = (text, y, size, isBold = false) => {
          pdf.setFontSize(size);
          pdf.setFont('helvetica', isBold ? 'bold' : 'normal');
          const textWidth = pdf.getTextWidth(text);
          pdf.text(text, (pageWidth - textWidth) / 2, y);
        };

        // PAGE 1: Summary
        pdf.setFillColor(15, 15, 15);
        pdf.rect(0, 0, pageWidth, pageHeight, 'F');

        pdf.setTextColor(255, 255, 255);
        centerText('FITFORGE', 40, 24, true);

        pdf.setTextColor(99, 102, 241);
        centerText('Personalized Fitness Plan', 50, 14, false);

        pdf.setFillColor(26, 26, 46);
        pdf.roundedRect(20, 70, pageWidth - 40, 60, 5, 5, 'F');

        pdf.setTextColor(255, 255, 255);
        centerText('Daily Target', 90, 16, true);

        pdf.setTextColor(34, 197, 94);
        centerText(`${dailyCalories} kcal / day`, 110, 22, true);

        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(12);
        pdf.text(`Protein: ${macros.protein}g`,            40,              150);
        pdf.text(`Carbs: ${macros.carbs}g`,                pageWidth / 2 - 20, 150);
        pdf.text(`Fat: ${macros.fat}g`,                    pageWidth - 65,  150);

        // PAGES 2-8: Daily breakdown
        DAY_NAMES.forEach((dayKey) => {
          const dayData = days[dayKey];
          if (!dayData) return;

          pdf.addPage();
          pdf.setFillColor(15, 15, 15);
          pdf.rect(0, 0, pageWidth, pageHeight, 'F');

          pdf.setTextColor(99, 102, 241);
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(20);
          pdf.text(dayKey.toUpperCase(), 20, 30);

          pdf.setTextColor(255, 255, 255);
          pdf.setFontSize(14);
          pdf.text('Meals', 20, 50);

          let yPos = 60;
          ['breakfast', 'lunch', 'dinner', 'snack'].forEach((mealType, i) => {
            if (i % 2 === 0) {
              pdf.setFillColor(26, 26, 46);
              pdf.rect(20, yPos - 6, pageWidth - 40, 12, 'F');
            }

            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(10);
            pdf.setTextColor(200, 200, 200);
            pdf.text(mealType.toUpperCase(), 25, yPos);

            pdf.setFont('helvetica', 'normal');
            pdf.setTextColor(255, 255, 255);

            const rawText   = dayData.meals[mealType] || 'N/A';
            const splitText = pdf.splitTextToSize(rawText, pageWidth - 80);

            if (splitText.length > 1) {
              pdf.setFillColor(26, 26, 46);
              pdf.rect(20, yPos - 6, pageWidth - 40, 12 + (splitText.length - 1) * 5, 'F');
            }

            pdf.text(splitText, 55, yPos);
            yPos += 10 + (splitText.length - 1) * 5;
          });

          yPos += 20;
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(14);
          pdf.setTextColor(255, 255, 255);
          pdf.text('Workout', 20, yPos);

          yPos += 10;
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(11);
          dayData.workout.forEach((exercise) => {
            pdf.setTextColor(34, 197, 94);
            pdf.text('•', 25, yPos);
            pdf.setTextColor(255, 255, 255);
            pdf.text(exercise, 30, yPos);
            yPos += 8;
          });
        });

        pdf.save('FitForge-Plan.pdf');
      } catch (error) {
        console.error('Failed to generate PDF', error);
        alert('Failed to generate PDF. Please try again.');
      } finally {
        setIsGeneratingPDF(false);
      }
    }, 50);
  };

  // ─── Framer variants ──────────────────────────────────────────────────────
  const containerVariants = {
    hidden:  { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };
  const itemVariants = {
    hidden:  { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } },
  };

  // ─── Loading state ────────────────────────────────────────────────────────
  if (planLoading) {
    return (
      <div className="plan-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <span className="spinner" style={{ margin: '0 auto 1.5rem' }}></span>
          <p style={{ color: 'var(--text-secondary)' }}>Loading your plan...</p>
        </div>
      </div>
    );
  }

  // ─── No plan yet (brand-new user landed here somehow) ────────────────────
  if (!planData) {
    return (
      <div className="plan-page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
        <h2 className="auth-title">No plan yet</h2>
        <p className="auth-subtitle">Generate your first personalised plan to get started.</p>
        <button className="btn-primary" onClick={() => navigate('/onboarding')}>
          Go to Onboarding
        </button>
      </div>
    );
  }

  const { dailyCalories, macros, days } = planData;

  const pieData = [
    { name: 'Protein', value: macros.protein },
    { name: 'Carbs',   value: macros.carbs   },
    { name: 'Fat',     value: macros.fat     },
  ];
  const COLORS = ['#6366f1', '#22c55e', '#f59e0b'];

  const CustomLegend = (props) => {
    const { payload } = props;
    return (
      <ul style={{ listStyle: 'none', display: 'flex', gap: '1rem', justifyContent: 'center', margin: 0, padding: 0, flexWrap: 'wrap' }}>
        {payload.map((entry, index) => {
          const dataEntry = pieData.find(d => d.name === entry.payload.name) || pieData[index];
          return (
            <li key={`item-${index}`} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem', color: '#e0e0e0', fontWeight: '500' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: entry.color, boxShadow: `0 0 8px ${entry.color}80` }}></span>
              {dataEntry.name} ({dataEntry.value}g)
            </li>
          );
        })}
      </ul>
    );
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <motion.div
      className="plan-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* ── Sticky Header ── */}
      <div className="plan-header">
        <div className="logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <span className="white">Fit</span>
          <span className="indigo">Forge</span>
        </div>
        <div className="header-actions">
          <button className="btn-ghost" onClick={() => navigate('/history')} title="History">
            <ClipboardList size={18} /> <span className="hide-mobile">History</span>
          </button>
          <button className="btn-ghost" onClick={() => navigate('/onboarding')} title="New Plan">
            <RotateCcw size={18} /> <span className="hide-mobile">New Plan</span>
          </button>
          <button className="btn-ghost" onClick={handleDownloadPDF} disabled={isGeneratingPDF} title="Download PDF">
            {isGeneratingPDF ? <span className="spinner-small" style={{ margin: 0 }}></span> : <FileDown size={18} />}
            <span className="hide-mobile">{isGeneratingPDF ? 'Exporting...' : 'PDF'}</span>
          </button>
          <button className="btn-ghost" onClick={() => navigate('/profile')} title="Profile">
            <UserCircle size={18} /> <span className="hide-mobile">Profile</span>
          </button>
          <button className="btn-ghost danger" onClick={handleLogout} title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* ── Renewal Banner ── */}
      <AnimatePresence>
        {showBanner && (
          <motion.div
            className="renewal-banner"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.35 }}
          >
            <span className="renewal-banner__text">
              🏁 Your week is complete — ready for a new plan?
            </span>
            <div className="renewal-banner__actions">
              <button
                className="btn-primary"
                style={{ padding: '8px 18px', fontSize: '0.875rem' }}
                onClick={() => navigate('/onboarding')}
              >
                Generate New Plan
              </button>
              <button
                className="btn-ghost"
                style={{ padding: '8px 14px', fontSize: '0.875rem' }}
                onClick={handleDismissBanner}
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="plan-content">
        {/* ── Dashboard Card (calories + macro chart) ── */}
        <motion.div
          className="dashboard-card glass-card"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="dashboard-left">
            <div className="target-label">Your Weekly Target</div>
            <div className="calories-value">
              {dailyCalories}<span>kcal / day</span>
            </div>
            <div className="macro-pills">
              <div className="macro-pill pill-protein">Protein: {macros.protein}g</div>
              <div className="macro-pill pill-carbs">Carbs: {macros.carbs}g</div>
              <div className="macro-pill pill-fat">Fat: {macros.fat}g</div>
            </div>
          </div>
          <div className="dashboard-right">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: 'rgba(15,15,15,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff', backdropFilter: 'blur(10px)' }}
                  itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                />
                <Legend content={<CustomLegend />} verticalAlign="bottom" height={36} wrapperStyle={{ paddingTop: '20px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* ── Week Grid ── */}
        <motion.div variants={containerVariants} initial="hidden" animate="visible">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2 className="section-title" style={{ marginBottom: 0 }}>Your 7-Day Plan</h2>
            <div className="mobile-swipe-hint">Swipe to see more <span>→</span></div>
          </div>

          <div className="week-grid-container">

            <div className="week-grid">
              {DAY_NAMES.map((dayKey) => {
                const dayData = days[dayKey];
                if (!dayData) return null;

                const isToday = dayKey === currentDayStr;

                return (
                  <motion.div
                    key={dayKey}
                    variants={itemVariants}
                    className={`day-card glass-card ${isToday ? 'today' : ''}`}
                  >
                    <div className="day-card__row">
                      {/* Left Column: Day Header */}
                      <div className="day-card__col day-card__col--header">
                        <div className="day-header-text">
                          {dayKey.substring(0, 3)}
                        </div>
                      </div>

                      {/* Middle Column: Meals Grid */}
                      <div className="day-card__col day-card__col--meals">
                        <div className="meals-grid">
                          {['breakfast', 'lunch', 'dinner', 'snack'].map((mealType) => (
                            <div key={mealType} className="meal-cell">
                              <div className="meal-label">
                                {MEAL_ICONS[mealType]} {mealType}
                              </div>
                              <div className="meal-food">
                                {dayData.meals[mealType] || 'N/A'}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Right Column: Workout Section */}
                      <div className="day-card__col day-card__col--workout">
                        <div className="workout-section">
                          <div className="workout-label">WORKOUT</div>
                          <ul className="workout-list">
                            {dayData.workout.map((exercise, i) => (
                              <li key={i}>{exercise}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* ── Daily Check-in (today only) ── */}
                    {isToday && (
                      <div className="checkin-section">
                        <div className="checkin-title">Today's Check-in</div>

                        <div className="checkin-content">
                          <div className="checkin-group">
                            <div className="checkin-subtitle">Meals eaten</div>
                            {['breakfast', 'lunch', 'dinner', 'snack'].map((meal) => (
                              <label key={meal} className="checkin-item">
                                <input
                                  type="checkbox"
                                  className="checkin-checkbox"
                                  checked={checkinMeals[meal]}
                                  onChange={(e) =>
                                    setCheckinMeals((prev) => ({ ...prev, [meal]: e.target.checked }))
                                  }
                                />
                                <span className="checkin-label">{meal}</span>
                              </label>
                            ))}
                          </div>

                          <div className="checkin-group">
                            <div className="checkin-subtitle">Workouts done</div>
                            {dayData.workout.map((exercise, i) => (
                              <label key={i} className="checkin-item">
                                <input
                                  type="checkbox"
                                  className="checkin-checkbox"
                                  checked={checkinWorkouts[i] ?? false}
                                  onChange={(e) => {
                                    setCheckinWorkouts((prev) => {
                                      const updated = [...prev];
                                      updated[i] = e.target.checked;
                                      return updated;
                                    });
                                  }}
                                />
                                <span className="checkin-label">{exercise}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <button
                          className={`btn-checkin ${logSaved ? 'btn-checkin--saved' : ''}`}
                          onClick={handleSaveLog}
                          disabled={savingLog}
                        >
                          {savingLog
                            ? <><span className="spinner-small"></span> Saving...</>
                            : logSaved
                              ? '✓ Saved!'
                              : 'Save Today\'s Log'}
                        </button>
                        {feedbackMessage && (
                          <div className="feedback-message" style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.3)', borderRadius: '8px', color: '#e0e0e0', fontSize: '0.9rem', lineHeight: '1.5' }}>
                            {feedbackMessage}
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>

      <style>{`
        @media (max-width: 600px) {
          .hide-mobile { display: none; }
          .header-actions { gap: 0.5rem; }
          .btn-ghost { padding: 8px 12px; }
        }
      `}</style>
    </motion.div>
  );
};

export default Plan;
