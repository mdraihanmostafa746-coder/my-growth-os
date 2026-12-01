import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Target, ChartNoAxesCombined, Timer, CalendarDays,
  Settings, BrainCircuit, GraduationCap, HeartPulse, MoonStar,
  UserRound, Users, Bell, Search, Flame, Clock3, CheckCircle2,
  ArrowUpRight, BookOpen, Bath, Utensils, ShieldCheck, Plus,
  TrendingUp, Activity, Sparkles, ChevronLeft, ChevronRight,
  Play, Pause, RotateCcw, Infinity as InfinityIcon,
  Maximize2, Minimize2
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { supabase } from "./lib/supabase";
import Auth from "./pages/Auth";
import { dailyRoutine, lifeCategories } from "./data/lifeSystem";

const categories = [
  { name: "AI Engineer", icon: BrainCircuit, color: "#579BFF" },
  { name: "College", icon: GraduationCap, color: "#A78BFA" },
  { name: "Health", icon: HeartPulse, color: "#34D399" },
  { name: "Spirituality", icon: MoonStar, color: "#C084FC" },
  { name: "Self Discipline", icon: ShieldCheck, color: "#FBBF24" },
  { name: "Personal Growth", icon: BookOpen, color: "#F472B6" },
  { name: "Relationships", icon: Users, color: "#94A3B8" },
];

const menu = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "My Goals", icon: Target },
  { name: "Activities", icon: Activity },
  { name: "Focus Timer", icon: Timer },
  { name: "Analytics", icon: ChartNoAxesCombined },
  { name: "History", icon: CalendarDays },
];

const goals = [
  { id: "sleep", title: "Sleep", detail: "6.5 hours of quality sleep", category: "Health", type: "number", unit: "hours", target: 6.5, icon: MoonStar },
  { id: "meditation", title: "Meditation / Workout", detail: "30 minutes", category: "Health", type: "number", unit: "minutes", target: 30, icon: HeartPulse },
  { id: "dsa", title: "DSA Practice", detail: "30 minutes of problem solving", category: "AI Engineer", type: "number", unit: "minutes", target: 30, icon: BrainCircuit },
  { id: "ai", title: "AI Engineer Roadmap", detail: "1.5 hours of focused learning", category: "AI Engineer", type: "number", unit: "minutes", target: 90, icon: BrainCircuit },
  { id: "college", title: "Semester / College", detail: "1.5 hours of study", category: "College", type: "number", unit: "minutes", target: 90, icon: GraduationCap },
  { id: "bath", title: "Cold Bath", detail: "Morning routine", category: "Health", type: "check", icon: Bath },
  { id: "food", title: "Healthy Food", detail: "Eat healthy throughout the day", category: "Health", type: "check", icon: Utensils },
  { id: "namaz", title: "5 Waqt Namaz", detail: "Track each prayer separately", category: "Spirituality", type: "prayers", icon: MoonStar },
  { id: "junk", title: "No Junk Food", detail: "Avoid junk food today", category: "Self Discipline", type: "check", icon: ShieldCheck },
  { id: "discipline", title: "Digital & Personal Discipline", detail: "Avoid masturbation, reels, social media and adult content", category: "Self Discipline", type: "check", icon: ShieldCheck },
  { id: "reading", title: "Book Reading", detail: "Read 5 pages", category: "Personal Growth", type: "number", unit: "pages", target: 5, icon: BookOpen },
  { id: "family", title: "Family & Relationships", detail: "Give meaningful time to family and friends", category: "Relationships", type: "check", icon: Users },
];

const prayerNames = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

function getToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function emptyDay() {
  return {
    values: {},
    checks: {},
    prayers: {},
    activities: [],
    routineChecks: {},
  };
}

function getGoalProgress(goal, day) {
  if (goal.type === "check") return day.checks[goal.id] ? 1 : 0;
  if (goal.type === "prayers") {
    return prayerNames.filter((p) => day.prayers[p]).length / 5;
  }
  const value = Number(day.values[goal.id] || 0);
  return Math.min(value / goal.target, 1);
}

function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [today, setToday] = useState(getToday);
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("growthos-history")) || {};
    } catch {
      return {};
    }
  });
  const [cloudReady, setCloudReady] = useState(false);

  const [activeMenu, setActiveMenu] = useState("Overview");
  const [goalCategoryFilter, setGoalCategoryFilter] = useState("All");
  const [activityName, setActivityName] = useState("");
  const [activityCategory, setActivityCategory] = useState(lifeCategories[0]?.name || "career");
  const [activityDuration, setActivityDuration] = useState(30);
  const [activityNotes, setActivityNotes] = useState("");

  const [timerMode, setTimerMode] = useState("focus");

  const [focusDuration, setFocusDuration] = useState(25);
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  const [normalMinutes, setNormalMinutes] = useState(5);
  const [normalInputSeconds, setNormalInputSeconds] = useState(0);
  const [normalSeconds, setNormalSeconds] = useState(5 * 60);
  const [normalRunning, setNormalRunning] = useState(false);

  const [isTimerFullscreen, setIsTimerFullscreen] = useState(false);

  const [now, setNow] = useState(new Date());

  const [calendarMonth, setCalendarMonth] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        setSession(currentSession);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const testConnection = async () => {
      try {
        const { error } = await supabase.auth.getSession();

        if (error) {
          console.error("Supabase connection failed:", error.message);
        } else {
          console.log("Supabase connected successfully!");
        }
      } catch (error) {
        console.error("Supabase error:", error.message);
      }
    };

    testConnection();
  }, []);

  useEffect(() => {
    if (!isTimerFullscreen) return;

    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setIsTimerFullscreen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isTimerFullscreen]);

  useEffect(() => {
    const clock = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(clock);
  }, []);

  const changeMonth = (direction) => {
    setCalendarMonth((current) =>
      new Date(current.getFullYear(), current.getMonth() + direction, 1)
    );
  };

  const monthLabel = calendarMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const currentDate = getToday();
      setToday((previous) => previous === currentDate ? previous : currentDate);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const day = history[today] || emptyDay();

  useEffect(() => {
    localStorage.setItem("growthos-history", JSON.stringify(history));
  }, [history]);

  // Load history from Supabase
  useEffect(() => {
    if (!session?.user?.id) return;

    const loadCloudHistory = async () => {
      setCloudReady(false);

      const { data, error } = await supabase
        .from("daily_progress")
        .select("progress_date, data");

      if (error) {
        console.error("Cloud load error:", error.message);
        return;
      }

      const cloudHistory = {};

      data.forEach((item) => {
        cloudHistory[item.progress_date] = item.data;
      });

      setHistory((localHistory) => ({
        ...cloudHistory,
        ...localHistory,
      }));

      setCloudReady(true);
    };

    loadCloudHistory();
  }, [session?.user?.id]);

  // Save today's progress to Supabase
  useEffect(() => {
    if (!cloudReady || !session?.user?.id) return;

    const saveCloud = async () => {
      const { error } = await supabase
        .from("daily_progress")
        .upsert(
          {
            user_id: session.user.id,
            progress_date: today,
            data: history[today] || emptyDay(),
          },
          { onConflict: "user_id,progress_date" }
        );

      if (error) {
        console.error("Cloud save error:", error.message);
      }
    };

    saveCloud();
  }, [history, cloudReady, session?.user?.id, today]);

  const updateDay = (updater) => {
    setHistory((previous) => {
      const current = {
        ...emptyDay(),
        ...(previous[today] || {}),
      };

      return {
        ...previous,
        [today]: updater(current),
      };
    });
  };

  const addActivity = (name, category, durationMinutes, notes = "") => {
    const duration = Number(durationMinutes);

    if (!name.trim() || !category || !Number.isFinite(duration) || duration <= 0) {
      return;
    }

    updateDay((current) => ({
      ...current,
      activities: [
        ...(current.activities || []),
        {
          id: crypto.randomUUID(),
          name: name.trim(),
          category,
          durationMinutes: duration,
          notes: notes.trim(),
          completedAt: new Date().toISOString(),
        },
      ],
    }));
  };

  const deleteActivity = (activityId) => {
    updateDay((current) => ({
      ...current,
      activities: (current.activities || []).filter(
        (activity) => activity.id !== activityId
      ),
    }));
  };

  const toggleRoutineActivity = (activityId) => {
    updateDay((current) => ({
      ...current,
      routineChecks: {
        ...(current.routineChecks || {}),
        [activityId]: !current.routineChecks?.[activityId],
      },
    }));
  };

  const activityMinutes = (categoryName) => {
    return (day.activities || [])
      .filter((activity) => activity.category === categoryName)
      .reduce((total, activity) => total + Number(activity.durationMinutes || 0), 0);
  };

  const updateValue = (id, value) => {
    if (value !== "" && (Number(value) < 0 || !Number.isFinite(Number(value)))) return;
    updateDay((current) => ({
      ...current,
      values: { ...current.values, [id]: value },
    }));
  };

  const toggleCheck = (id) => {
    updateDay((current) => ({
      ...current,
      checks: { ...current.checks, [id]: !current.checks[id] },
    }));
  };

  const togglePrayer = (name) => {
    updateDay((current) => ({
      ...current,
      prayers: { ...current.prayers, [name]: !current.prayers[name] },
    }));
  };

  const goalProgress = goals.map((goal) => ({
    ...goal,
    progress: getGoalProgress(goal, day),
  }));

  const completed = goalProgress.filter((goal) => goal.progress >= 1).length;
  const progressPercent = Math.round(
    goalProgress.reduce((sum, goal) => sum + goal.progress, 0) / goals.length * 100
  );

  const focusMinutes = ["meditation", "dsa", "ai", "college"].reduce(
    (sum, id) => sum + Number(day.values[id] || 0), 0
  );

  const routineCategoryMap = {
    "Academic": "College",
    "Career": "AI Engineer",
    "Physical & Habits": "Health",
    "Recovery & Personal": "Personal Growth",
    "Recovery & Health": "Health",
    "Personal": "Personal Growth",
  };

  const routineStats = lifeCategories.map((category) => {
    const routineIds = dailyRoutine
      .filter((routine) => {
        const mappedCategory =
          routineCategoryMap[routine.category] || routine.category;

        return mappedCategory === category.name;
      })
      .flatMap((routine) =>
        (routine.tasks?.length ? routine.tasks : [routine.title]).map(
          (_, index) => `${routine.id}-${index}`
        )
      );

    const completedCount = routineIds.filter(
      (id) => day.routineChecks?.[id]
    ).length;

    return {
      name: category.name,
      color: category.color,
      completed: completedCount,
      total: routineIds.length,
      percentage: routineIds.length
        ? Math.round((completedCount / routineIds.length) * 100)
        : 0,
    };
  });

  const categoryStats = categories.map((category) => {
    const items = goalProgress.filter((goal) => goal.category === category.name);
    const value = items.length
      ? Math.round(items.reduce((sum, goal) => sum + goal.progress, 0) / items.length * 100)
      : 0;
    return { ...category, value, count: items.length };
  });

  const weeklyData = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const offset = date.getTimezoneOffset();
      const key = new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
      const record = history[key] || emptyDay();
      const score = Math.round(
        goals.reduce((sum, goal) => sum + getGoalProgress(goal, record), 0) / goals.length * 100
      );
      return {
        label: date.toLocaleDateString("en", { weekday: "short" }),
        score,
      };
    });
  }, [history, today]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const cells = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push(null);
    }

    for (let dayNumber = 1; dayNumber <= totalDays; dayNumber++) {
      const date = new Date(year, month, dayNumber);
      const offset = date.getTimezoneOffset();

      const key = new Date(date.getTime() - offset * 60000)
        .toISOString()
        .slice(0, 10);

      const record = history[key] || emptyDay();

      const score = Math.round(
        goals.reduce(
          (sum, goal) => sum + getGoalProgress(goal, record),
          0
        ) / goals.length * 100
      );

      cells.push({
        day: dayNumber,
        key,
        score,
        isToday: key === today,
        isFuture: key > today,
        hasRecord: !!history[key],
      });
    }

    return cells;
  }, [calendarMonth, history, today]);

  const liveTime = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const liveDate = now.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const completionData = [
    {
      name: "Completed",
      value: goalProgress.reduce((sum, goal) => sum + goal.progress, 0),
      color: "#34D399",
    },
    {
      name: "Remaining",
      value: goals.length - goalProgress.reduce(
        (sum, goal) => sum + goal.progress, 0
      ),
      color: "#263449",
    },
  ];

  const streak = useMemo(() => {
    let count = 0;
    const date = new Date();
    const todayRecord = history[today] || emptyDay();
    const todayScore = goals.filter((goal) => getGoalProgress(goal, todayRecord) >= 1).length;

    if (todayScore === goals.length) {
      count = 1;
      date.setDate(date.getDate() - 1);
    }

    while (true) {
      const offset = date.getTimezoneOffset();
      const key = new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
      const record = history[key];
      if (!record) break;
      const score = goals.filter((goal) => getGoalProgress(goal, record) >= 1).length;
      if (score !== goals.length) break;
      count++;
      date.setDate(date.getDate() - 1);
    }
    return count;
  }, [history, today]);

  const dateLabel = new Date(`${today}T12:00:00`).toLocaleDateString("en", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });

  const activeSeconds =
    timerMode === "focus" ? focusSeconds : normalSeconds;

  const isRunning =
    timerMode === "focus" ? focusRunning : normalRunning;

  const totalSeconds =
    timerMode === "focus"
      ? focusDuration * 60
      : normalMinutes * 60 + normalInputSeconds;

  const timerProgress =
    totalSeconds > 0
      ? ((totalSeconds - activeSeconds) / totalSeconds) * 100
      : 0;

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      if (timerMode === "focus") {
        setFocusSeconds((prev) => {
          if (prev <= 1) {
            setFocusRunning(false);
            return 0;
          }
          return prev - 1;
        });
      } else {
        setNormalSeconds((prev) => {
          if (prev <= 1) {
            setNormalRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, timerMode]);

  const startTimer = () => {
    if (activeSeconds <= 0) return;

    if (timerMode === "focus") {
      setNormalRunning(false);
      setFocusRunning(true);
    } else {
      setFocusRunning(false);
      setNormalRunning(true);
    }
  };

  const pauseTimer = () => {
    setFocusRunning(false);
    setNormalRunning(false);
  };

  const resetTimer = () => {
    pauseTimer();

    if (timerMode === "focus") {
      setFocusSeconds(focusDuration * 60);
    } else {
      setNormalSeconds(normalMinutes * 60 + normalInputSeconds);
    }
  };

  const selectFocusDuration = (minutes) => {
    pauseTimer();
    setFocusDuration(minutes);
    setFocusSeconds(minutes * 60);
  };

  const updateNormalTimer = (minutes, seconds) => {
    pauseTimer();

    const safeMinutes = Math.max(0, Math.min(999, Number(minutes) || 0));
    const safeSeconds = Math.max(0, Math.min(59, Number(seconds) || 0));

    setNormalMinutes(safeMinutes);
    setNormalInputSeconds(safeSeconds);
    setNormalSeconds(safeMinutes * 60 + safeSeconds);
  };

  if (authLoading) {
    return <div className="auth-loading">Loading My Growth OS...</div>;
  }

  if (!session) {
    return <Auth />;
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><BrainCircuit size={23} /></div>
          <div><h2>Growth<span>OS</span></h2><p>PERSONAL WORKSPACE</p></div>
        </div>

        <p className="nav-label">WORKSPACE</p>
        <nav>
          {menu.map((item) => (
            <button
              className={`nav-item ${activeMenu === item.name ? "active" : ""}`}
              key={item.name}
              onClick={() => setActiveMenu(item.name)}
            >
              <item.icon size={19} />
              <span>{item.name}</span>
              {activeMenu === item.name && <div className="active-dot" />}
            </button>
          ))}
        </nav>

        <p className="nav-label category-label">YOUR CATEGORIES</p>
        <div className="category-list">
          {categories.map((cat) => (
            <div className="category-item" key={cat.name}>
              <cat.icon size={17} color={cat.color} />
              <span>{cat.name}</span>
              <small>{goals.filter((g) => g.category === cat.name).length}</small>
            </div>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">R</div>
            <div><strong>My Workspace</strong><small>Personal account</small></div>
            <Settings size={17} />
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><span className="breadcrumb">Workspace / </span><strong>{activeMenu}</strong></div>
          <div className="live-clock">
            <div className="live-clock-icon">
              <Clock3 size={17} />
            </div>
            <div>
              <strong>{liveTime}</strong>
              <small>{liveDate}</small>
            </div>
          </div>
          <div className="top-actions">
            <button className="icon-button"><Search size={18} /></button>
            <button className="icon-button"><Bell size={18} /></button>
            <div className="avatar small-avatar">R</div>
          </div>
        </header>

        {(activeMenu === "Overview" || activeMenu === "My Goals") && (
          <section className="welcome hero-v2">
            <div className="hero-content">
              <p className="eyebrow">✦ YOUR PERSONAL GROWTH SPACE</p>
              <h1>Build your future,<br />
                <span>one day at a time.</span>
              </h1>
              <p className="subheading">
                {dateLabel} · Every small action moves you forward.
              </p>

              <div className="hero-actions">
                <button onClick={() => setActiveMenu("My Goals")}>
                  <Target size={17} /> View My Goals
                </button>
                <button onClick={() => setActiveMenu("Focus Timer")}>
                  <Clock3 size={17} /> Start Focus
                </button>
              </div>
            </div>

            <div className="hero-progress">
              <div className="hero-progress-ring">
                <svg viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="48" className="ring-bg" />
                  <circle
                    cx="60" cy="60" r="48"
                    className="ring-value"
                    style={{
                      strokeDasharray: `${Math.min(100, progressPercent) * 3.016} 302`
                    }}
                  />
                </svg>
                <div>
                  <strong>{progressPercent}%</strong>
                  <small>Today's progress</small>
                </div>
              </div>
              <p>{completed} of {goals.length} goals completed</p>
            </div>
          </section>
        )}

        {activeMenu === "Overview" || activeMenu === "My Goals" ? (
          <>
            <section className="stats">
              <div className="stat-card">
                <div className="stat-top"><span>Daily Progress</span><Target color="#579BFF" /></div>
                <h2>{progressPercent}<span>%</span></h2>
                <div className="progress-track"><div style={{ width: `${progressPercent}%` }} /></div>
                <small>{completed} of {goals.length} goals fully completed</small>
              </div>
              <div className="stat-card">
                <div className="stat-top"><span>Current Streak</span><Flame color="#FBBF24" /></div>
                <h2>{streak} <span>days</span></h2>
                <small>Full-goal completion streak</small>
              </div>
              <div className="stat-card">
                <div className="stat-top"><span>Focus Time</span><Clock3 color="#34D399" /></div>
                <h2>{Math.floor(focusMinutes / 60)}<span>h {focusMinutes % 60}m</span></h2>
                <small>Study, practice and workout time</small>
              </div>
              <div className="stat-card">
                <div className="stat-top"><span>Completed</span><CheckCircle2 color="#C084FC" /></div>
                <h2>{completed}</h2>
                <small>Fully completed goals today</small>
              </div>
            </section>

            <section className="dashboard-grid">
              <div className="panel goals-panel">
                <div className="panel-heading">
                  <div><h3>{activeMenu === "My Goals" ? "My 12 Life Goals" : "Today's Goals"}</h3><p>Track your daily commitments</p></div>
                  <span className="goal-count">{goals.length} goals</span>
                </div>

                {activeMenu === "My Goals" && (
                  <div className="goal-filters">
                    {["All", ...categories.map((cat) => cat.name)].map((name) => (
                      <button
                        key={name}
                        className={`goal-filter ${
                          goalCategoryFilter === name ? "active" : ""
                        }`}
                        onClick={() => setGoalCategoryFilter(name)}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                )}

                <div className="goal-list">
                  {(activeMenu === "My Goals" && goalCategoryFilter !== "All"
                    ? goalProgress.filter((goal) => goal.category === goalCategoryFilter)
                    : goalProgress
                  ).map((goal) => {
                    const Icon = goal.icon;
                    const category = categories.find((c) => c.name === goal.category);
                    const remaining = Math.max(
                      0,
                      goal.target - (Number(day.values[goal.id]) || 0)
                    );
                    const isComplete = goal.progress >= 1;

                    return (
                      <div className="goal-row" key={goal.id}>
                        <div className="goal-icon" style={{ color: category.color, background: `${category.color}18` }}>
                          <Icon size={19} />
                        </div>
                        <div className="goal-info">
                          <strong>{goal.title}</strong>
                          <small>{goal.detail}</small>
                          {goal.type === "number" && (
                            <div className="goal-input-wrap">
                              <input
                                type="number"
                                min="0"
                                step={goal.unit === "hours" ? "0.5" : "1"}
                                value={day.values[goal.id] ?? ""}
                                placeholder="0"
                                onChange={(e) => updateValue(goal.id, e.target.value)}
                              />
                              <span>{goal.unit} / {goal.target} {goal.unit}</span>
                            </div>
                          )}
                          {goal.type === "prayers" && (
                            <div className="prayer-list">
                              {prayerNames.map((name) => (
                                <label className="prayer-check" key={name}>
                                  <input type="checkbox" checked={!!day.prayers[name]} onChange={() => togglePrayer(name)} />
                                  {name}
                                </label>
                              ))}
                            </div>
                          )}
                          {goal.type === "check" && (
                            <label className="goal-check">
                              <input type="checkbox" checked={!!day.checks[goal.id]} onChange={() => toggleCheck(goal.id)} />
                              <span>{day.checks[goal.id] ? "Completed today" : "Mark as completed"}</span>
                            </label>
                          )}
                          <div className="goal-mini-track">
                            <div style={{ width: `${Math.round(goal.progress * 100)}%`, background: category.color }} />
                          </div>
                        </div>
                        <div className="goal-status">
                          <strong className={isComplete ? "status-complete" : "status-pending"}>
                            {isComplete ? "Completed" : `${Math.round(goal.progress * 100)}%`}
                          </strong>

                          {goal.type === "number" && !isComplete && (
                            <small>
                              {remaining} {goal.unit} left
                            </small>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="panel categories-panel">
                <div className="panel-heading">
                  <div><h3>Life Categories</h3><p>Balance across your priorities</p></div>
                </div>
                <div className="category-progress">
                  {categoryStats.map((cat) => {
                    const routineStat = routineStats.find((r) => r.name === cat.name);

                    return (
                      <div className="category-progress-item" key={cat.name}>
                        <div className="category-progress-heading">
                          <span><cat.icon size={16} color={cat.color} /> {cat.name}</span>
                          <small>
                            {cat.value}%
                            {routineStat && routineStat.total > 0
                              ? ` · Routine ${routineStat.completed}/${routineStat.total}`
                              : ""}
                          </small>
                        </div>
                        <div className="progress-track"><div style={{ width: `${cat.value}%`, background: cat.color }} /></div>
                      </div>
                    );
                  })}
                </div>
                <div className="insight-card">
                  <Sparkles size={18} />
                  <div><strong>Daily Insight</strong><p>{progressPercent === 0 ? "Your tracking starts today. Record your first activity." : `${completed} goals fully completed. Keep building consistency.`}</p></div>
                </div>
              </div>
            </section>
          </>
        ) : activeMenu === "Activities" ? (
          <section className="activities-page">
            {(() => {
              const routineChecks = day.routineChecks || {};
              const loggedActivities = day.activities || [];

              return (
                <>
                  <div className="analytics-intro">
                    <div>
                      <p className="eyebrow">YOUR DAILY ACTIVITY TRACKER</p>
                      <h2>Track your <span>activities.</span></h2>
                      <p>Record what you actually did and where your time went.</p>
                    </div>
                  </div>

                  <div className="panel" style={{ padding: 24 }}>
                    <div className="panel-heading">
                      <div>
                        <h3>Add Activity</h3>
                        <p>Record your completed work for today</p>
                      </div>
                      <Activity size={23} />
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        addActivity(
                          activityName,
                          activityCategory,
                          activityDuration,
                          activityNotes
                        );
                        setActivityName("");
                        setActivityDuration(30);
                        setActivityNotes("");
                      }}
                      style={{ display: "grid", gap: 14 }}
                    >
                      <label>
                        Activity Name
                        <input
                          required
                          value={activityName}
                          onChange={(e) => setActivityName(e.target.value)}
                          placeholder="e.g. Machine Learning practice"
                        />
                      </label>

                      <label>
                        Category
                        <select
                          value={activityCategory}
                          onChange={(e) => setActivityCategory(e.target.value)}
                        >
                          {lifeCategories.map((category) => (
                            <option key={category.id} value={category.name}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label>
                        Duration (minutes)
                        <input
                          type="number"
                          min="1"
                          max="1440"
                          required
                          value={activityDuration}
                          onChange={(e) => setActivityDuration(e.target.value)}
                        />
                      </label>

                      <label>
                        Notes (optional)
                        <input
                          value={activityNotes}
                          onChange={(e) => setActivityNotes(e.target.value)}
                          placeholder="What did you work on?"
                        />
                      </label>

                      <button type="submit" className="timer-start">
                        <Plus size={17} /> Save Activity
                      </button>
                    </form>
                  </div>

                  <div className="panel" style={{ padding: 24, marginTop: 20 }}>
                    <div className="panel-heading">
                      <div>
                        <h3>Today's Activities</h3>
                        <p>{loggedActivities.length} activities recorded</p>
                      </div>
                    </div>

                    {loggedActivities.length === 0 ? (
                      <p className="history-empty">
                        No activities recorded yet. Add your first activity above.
                      </p>
                    ) : (
                      loggedActivities
                        .slice()
                        .reverse()
                        .map((item) => (
                          <div
                            key={item.id}
                            className="history-row"
                            style={{ display: "flex", justifyContent: "space-between", gap: 12 }}
                          >
                            <div>
                              <strong>{item.name}</strong>
                              <p style={{ margin: "5px 0", color: "#94A3B8" }}>
                                {item.category} · {item.durationMinutes} minutes · {activityMinutes(item.category)}m total in category
                              </p>
                              {item.notes && <small>{item.notes}</small>}
                            </div>
                            <button
                              className="icon-button"
                              type="button"
                              title="Delete activity"
                              onClick={() => deleteActivity(item.id)}
                            >
                              ×
                            </button>
                          </div>
                        ))
                    )}
                  </div>

                  <div className="panel" style={{ padding: 24, marginTop: 20 }}>
                    <div className="panel-heading">
                      <div>
                        <h3>Daily Routine Checklist</h3>
                        <p>Check off recurring activities across your life system</p>
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: 16 }}>
                      {dailyRoutine.map((routine) => {
                        const tasks = routine.tasks?.length ? routine.tasks : [routine.title];

                        return (
                          <div key={routine.id} className="history-row">
                            <strong>{routine.title}</strong>
                            <small style={{ display: "block", color: "#94A3B8", marginTop: 2 }}>
                              {routine.category}
                            </small>
                            <div className="prayer-list" style={{ marginTop: 8 }}>
                              {tasks.map((taskLabel, index) => {
                                const routineId = `${routine.id}-${index}`;

                                return (
                                  <label className="prayer-check" key={routineId}>
                                    <input
                                      type="checkbox"
                                      checked={!!routineChecks[routineId]}
                                      onChange={() => toggleRoutineActivity(routineId)}
                                    />
                                    {taskLabel}
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              );
            })()}
          </section>
        ) : activeMenu === "Analytics" ? (
          <section className="analytics-page">

            <div className="analytics-intro">
              <div>
                <p className="eyebrow">YOUR PERSONAL GROWTH REPORT</p>
                <h2>Measure your <span>progress.</span></h2>
                <p>Every small action adds up to a better version of you.</p>
              </div>
              <div className="analytics-date">
                <CalendarDays size={17} />
                Last 30 days
              </div>
            </div>

            <div className="analytics-summary">
              <div className="analytics-summary-card green-card">
                <div className="summary-icon"><TrendingUp size={20} /></div>
                <span>Today's Progress</span>
                <strong>{progressPercent}%</strong>
                <small>Across all 12 goals</small>
              </div>

              <div className="analytics-summary-card purple-card">
                <div className="summary-icon"><Target size={20} /></div>
                <span>Goals Completed</span>
                <strong>{completed}/12</strong>
                <small>Fully completed today</small>
              </div>

              <div className="analytics-summary-card orange-card">
                <div className="summary-icon"><Flame size={20} /></div>
                <span>Current Streak</span>
                <strong>{streak} days</strong>
                <small>Full completion streak</small>
              </div>
            </div>

            <div className="analytics-grid">

              <div className="panel chart-panel trend-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Weekly Growth Trend</h3>
                    <p>Your daily progress over the last 7 days</p>
                  </div>
                  <span className="chart-tag green-tag">WEEKLY</span>
                </div>

                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weeklyData} margin={{ top: 15, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#34D399" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#34D399" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#29384A" strokeDasharray="4 5" vertical={false} />
                      <XAxis dataKey="label" stroke="#8393A8" tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 100]} stroke="#8393A8" tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          background: "#172536",
                          border: "1px solid #35506A",
                          borderRadius: "12px",
                          color: "#fff",
                        }}
                        formatter={(value) => [`${value}%`, "Progress"]}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#34D399"
                        strokeWidth={3}
                        fill="url(#growthGradient)"
                        activeDot={{ r: 6, fill: "#34D399" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="panel chart-panel completion-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Today's Completion</h3>
                    <p>Overall goal completion ratio</p>
                  </div>
                </div>

                <div className="donut-area">
                  <div className="donut-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={completionData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius="70%"
                          outerRadius="95%"
                          paddingAngle={4}
                          stroke="none"
                          startAngle={90}
                          endAngle={-270}
                        >
                          {completionData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            background: "#172536",
                            border: "1px solid #35506A",
                            borderRadius: "10px",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center">
                      <strong>{progressPercent}%</strong>
                      <small>Progress</small>
                    </div>
                  </div>

                  <div className="donut-legend">
                    <div><span className="legend-dot completed-dot" /> Completed progress</div>
                    <div><span className="legend-dot remaining-dot" /> Remaining progress</div>
                    <p>Based on the progress of all 12 goals.</p>
                  </div>
                </div>
              </div>

              <div className="panel chart-panel category-chart-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Category Performance</h3>
                    <p>Which areas of life need more attention?</p>
                  </div>
                </div>

                <div className="category-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={categoryStats}
                      layout="vertical"
                      margin={{ top: 5, right: 25, left: 5, bottom: 5 }}
                    >
                      <CartesianGrid stroke="#29384A" strokeDasharray="4 5" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} stroke="#8393A8" />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={105}
                        stroke="#C2D0DF"
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "#172536",
                          border: "1px solid #35506A",
                          borderRadius: "10px",
                        }}
                        formatter={(value) => [`${value}%`, "Progress"]}
                      />
                      <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={17}>
                        {categoryStats.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="panel chart-panel monthly-panel">
                <div className="calendar-heading">
                  <div>
                    <h3>{monthLabel}</h3>
                    <p>Daily consistency calendar</p>
                  </div>

                  <div className="calendar-controls">
                    <button onClick={() => changeMonth(-1)} aria-label="Previous month">
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      onClick={() => setCalendarMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
                      aria-label="Current month"
                      className="today-button"
                    >
                      Today
                    </button>
                    <button onClick={() => changeMonth(1)} aria-label="Next month">
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>

                <div className="calendar-grid">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                    <div className="calendar-weekday" key={day}>{day}</div>
                  ))}

                  {calendarDays.map((item, index) => (
                    <div
                      key={item ? item.key : `blank-${index}`}
                      className={
                        item
                          ? `calendar-day ${item.isToday ? "calendar-today" : ""} ${item.isFuture ? "calendar-future" : ""} ${
                              item.score >= 75 ? "calendar-high" :
                              item.score >= 40 ? "calendar-medium" :
                              item.score > 0 ? "calendar-low" :
                              "calendar-empty"
                            }`
                          : "calendar-day calendar-blank"
                      }
                      title={
                        item
                          ? `${item.key} · ${item.isFuture ? "Upcoming" : `${item.score}% progress`}`
                          : ""
                      }
                    >
                      {item && (
                        <>
                          <span>{item.day}</span>
                          {!item.isFuture && item.hasRecord && (
                            <small>{item.score}%</small>
                          )}
                          {item.isToday && <i />}
                        </>
                      )}
                    </div>
                  ))}
                </div>

                <div className="calendar-legend">
                  <span>Progress</span>
                  <span><i className="legend-level level-empty" /> No activity</span>
                  <span><i className="legend-level level-low" /> Low</span>
                  <span><i className="legend-level level-medium" /> Medium</span>
                  <span><i className="legend-level level-high" /> High</span>
                </div>
              </div>

            </div>

            <div className="panel insight-panel">
              <div className="insight-symbol"><Sparkles size={23} /></div>
              <div>
                <h3>Your Growth Insight</h3>
                <p>
                  {progressPercent === 0
                    ? "Your journey begins with one recorded action. Start tracking your goals to build your personal growth report."
                    : `You have made ${progressPercent}% progress today. Keep showing up consistently. Small improvements matter more than perfect days.`}
                </p>
              </div>
            </div>

          </section>
        ) : activeMenu === "History" ? (
          <section className="panel">
            <div className="panel-heading"><div><h3>Daily History</h3><p>Your saved daily records</p></div></div>
            {Object.keys(history).sort().reverse().length === 0 ? (
              <p className="history-empty">No history yet. Start recording your goals today.</p>
            ) : Object.keys(history).sort().reverse().map((date) => {
              const record = history[date];
              const score = Math.round(goals.reduce((sum, goal) => sum + getGoalProgress(goal, record), 0) / goals.length * 100);
              return <div className="history-row" key={date}><span>{date}</span><strong>{score}% progress</strong></div>;
            })}
          </section>
        ) : (
          <section className="timer-page">

            <div className="timer-welcome">
              <div>
                <span className="timer-eyebrow">TIME MANAGEMENT</span>
                <h2>Make Every Minute Count.</h2>
                <p>Stay focused. Take control of your time.</p>
              </div>
              <div className="timer-welcome-icon">
                <Clock3 size={34} />
              </div>
            </div>

            <div className={`timer-panel ${isTimerFullscreen ? "timer-panel-fullscreen" : ""}`}>

              <div className="timer-tabs">
                <button
                  className={timerMode === "focus" ? "selected" : ""}
                  onClick={() => {
                    pauseTimer();
                    setTimerMode("focus");
                  }}
                >
                  <Target size={17} /> Focus Timer
                </button>

                <button
                  className={timerMode === "normal" ? "selected" : ""}
                  onClick={() => {
                    pauseTimer();
                    setTimerMode("normal");
                  }}
                >
                  <Clock3 size={17} /> Normal Timer
                </button>

                <button
                  className="timer-fullscreen-btn"
                  onClick={() => setIsTimerFullscreen(!isTimerFullscreen)}
                  title={isTimerFullscreen ? "Exit Full Screen" : "Full Screen"}
                >
                  {isTimerFullscreen ? (
                    <><Minimize2 size={17} /> Exit</>
                  ) : (
                    <><Maximize2 size={17} /> Full Screen</>
                  )}
                </button>
              </div>

              <div className="timer-main">

                <div
                  className="timer-circle"
                  style={{
                    background: `conic-gradient(#34D399 ${timerProgress}%, #263C3A ${timerProgress}% 100%)`
                  }}
                >
                  <div className="timer-circle-inner">
                    <span className="timer-mode-label">
                      {timerMode === "focus" ? "FOCUS SESSION" : "COUNTDOWN"}
                    </span>

                    <strong>{formatTime(activeSeconds)}</strong>

                    <small>
                      {activeSeconds === 0
                        ? "Time's up!"
                        : isRunning
                        ? "Timer is running"
                        : "Ready when you are"}
                    </small>
                  </div>
                </div>

                <div className="timer-controls">
                  <button
                    className="timer-start"
                    onClick={isRunning ? pauseTimer : startTimer}
                    disabled={activeSeconds === 0}
                  >
                    {isRunning ? <><Pause size={17} /> Pause</> : <><Play size={17} /> Start</>}
                  </button>

                  <button className="timer-reset" onClick={resetTimer}>
                    <RotateCcw size={17} /> Reset
                  </button>
                </div>

              </div>

              {timerMode === "focus" ? (
                <div className="timer-settings">
                  <h3>Choose Focus Duration</h3>
                  <p>Select how long you want to concentrate.</p>

                  <div className="duration-options">
                    {[25, 50, 90].map((minutes) => (
                      <button
                        key={minutes}
                        className={focusDuration === minutes ? "active" : ""}
                        disabled={isRunning}
                        onClick={() => selectFocusDuration(minutes)}
                      >
                        <strong>{minutes}</strong>
                        <span>Minutes</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="timer-settings">
                  <h3>Set Your Own Timer</h3>
                  <p>Choose any duration you want.</p>

                  <div className="normal-time-inputs">
                    <div>
                      <label>Minutes</label>
                      <input
                        type="number"
                        min="0"
                        max="999"
                        value={normalMinutes}
                        disabled={isRunning}
                        onChange={(e) =>
                          updateNormalTimer(e.target.value, normalInputSeconds)
                        }
                      />
                    </div>

                    <span>:</span>

                    <div>
                      <label>Seconds</label>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={normalInputSeconds}
                        disabled={isRunning}
                        onChange={(e) =>
                          updateNormalTimer(normalMinutes, e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="timer-footer">
                <InfinityIcon size={17} />
                <span>
                  {timerMode === "focus"
                    ? "One session. One goal. Full concentration."
                    : "Your time, your rules. Use it your way."}
                </span>
              </div>

            </div>
          </section>
        )}

        <footer className="footer">
          <span>GrowthOS · Your progress, your journey.</span>
          <span><span className="online-dot" /> Daily tracking active</span>
        </footer>
      </main>
    </div>
  );
}

export default App;