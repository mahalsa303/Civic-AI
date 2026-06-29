"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Home, 
  PlusCircle, 
  Map, 
  BarChart2, 
  Award, 
  Bell, 
  AlertTriangle, 
  Settings, 
  HelpCircle, 
  ChevronRight, 
  Search, 
  ThumbsUp, 
  Check, 
  Clock, 
  User, 
  DollarSign, 
  Activity, 
  MapPin, 
  X,
  Sun,
  Moon,
  Info
} from "lucide-react";

import { 
  generateDemoIssues, 
  DEFAULT_ANNOUNCEMENTS, 
  DEFAULT_NOTIFICATIONS, 
  MOCK_REPUTATION_LEADERBOARD,
  CATEGORIES_POOL 
} from "./data";

export default function CivicApp() {
  // --- STATE SYSTEM ---
  const [demoMode, setDemoMode] = useState(true);
  const [theme, setTheme] = useState("dark");
  const [reporterName, setReporterName] = useState("Ananya Sen");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [searchTerm, setSearchTerm] = useState("");
  
  // Filters
  const [statusFilter, setStatusFilter] = useState("All");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Database State
  const [issues, setIssues] = useState([]);
  const [leaderboard, setLeaderboard] = useState(MOCK_REPUTATION_LEADERBOARD);
  const [notifications, setNotifications] = useState(DEFAULT_NOTIFICATIONS);
  const [announcements] = useState(DEFAULT_ANNOUNCEMENTS);
  
  // Interactive Modals & Workflow States
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [pendingIssue, setPendingIssue] = useState(null);
  const [duplicateIssue, setDuplicateIssue] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Form Fields for Issue Report
  const [formReporter, setFormReporter] = useState("Ananya Sen");
  const [formDesc, setFormDesc] = useState("");
  const [formLat, setFormLat] = useState(16.435);
  const [formLon, setFormLon] = useState(81.521);
  const [formImage, setFormImage] = useState(null);
  const [formImagePreview, setFormImagePreview] = useState(null);

  // Load / Sync Issues based on Demo Mode
  useEffect(() => {
    if (demoMode) {
      setIssues(generateDemoIssues());
      setLeaderboard(MOCK_REPUTATION_LEADERBOARD);
    } else {
      // Clear or set to empty mock
      setIssues([]);
      setLeaderboard([]);
    }
  }, [demoMode]);

  // Sync Form Reporter Name
  useEffect(() => {
    setFormReporter(reporterName);
  }, [reporterName]);

  // Toggle Theme helper
  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    if (typeof window !== "undefined") {
      document.documentElement.setAttribute("data-theme", nextTheme);
    }
  };

  // --- BUSINESS LOGIC ---
  // Coordinate Distance Calculation (flat-earth projection, accurate for local check)
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const latDist = (lat1 - lat2) * 111139.0;
    const avgLatRad = ((lat1 + lat2) / 2.0) * (Math.PI / 180.0);
    const lonDist = (lon1 - lon2) * 111139.0 * Math.cos(avgLatRad);
    return Math.sqrt(latDist * latDist + lonDist * lonDist);
  };

  // Upvote / Verify Logic
  const handleVote = (id, type = "up") => {
    setIssues(prevIssues => {
      return prevIssues.map(issue => {
        if (issue.doc_id === id) {
          const upvotes = type === "up" ? issue.upvotes + 1 : issue.upvotes;
          const downvotes = type === "down" ? issue.downvotes + 1 : issue.downvotes;
          const score = upvotes - downvotes;
          
          let status = issue.status;
          let ptsDelta = 0;
          let isVerifiedUpgrade = false;

          if (type === "up" && upvotes >= 5 && issue.status === "Open") {
            status = "Verified";
            ptsDelta = 10;
            isVerifiedUpgrade = true;
          }

          // Adjust user points if they are the reporter
          if (ptsDelta > 0 && issue.reporter !== "Anonymous") {
            adjustUserPoints(issue.reporter, ptsDelta, "verified_reports");
          }

          // Add notification
          if (isVerifiedUpgrade) {
            const newNotif = {
              id: Date.now(),
              title: "Issue Automatically Verified",
              message: `"${issue.category}" reported by ${issue.reporter} has reached 5 votes and is now Verified.`,
              timestamp: "Just now",
              type: "success"
            };
            setNotifications(prev => [newNotif, ...prev]);
          }

          return {
            ...issue,
            upvotes,
            downvotes,
            verification_score: score,
            status
          };
        }
        return issue;
      });
    });
  };

  // Adjust Leaderboard Points
  const adjustUserPoints = (name, delta, field = null) => {
    setLeaderboard(prev => {
      const exists = prev.find(u => u.name.toLowerCase() === name.toLowerCase());
      if (exists) {
        return prev.map(u => {
          if (u.name.toLowerCase() === name.toLowerCase()) {
            return {
              ...u,
              points: Math.max(0, u.points + delta),
              verified_reports: field === "verified_reports" ? u.verified_reports + 1 : u.verified_reports,
              resolved_reports: field === "resolved_reports" ? u.resolved_reports + 1 : u.resolved_reports,
              bad_reports: field === "bad_reports" ? u.bad_reports + 1 : u.bad_reports,
            };
          }
          return u;
        });
      } else {
        return [
          ...prev,
          {
            name,
            points: Math.max(0, delta),
            verified_reports: field === "verified_reports" ? 1 : 0,
            resolved_reports: field === "resolved_reports" ? 1 : 0,
            bad_reports: field === "bad_reports" ? 1 : 0,
          }
        ];
      }
    });
  };

  // Simulate AI Analysis of issue text
  const analyzeIssueText = (text) => {
    const textLower = text.toLowerCase();
    
    // Default fallback values
    let match = CATEGORIES_POOL[0]; // Road Damage default
    
    if (textLower.includes("water") || textLower.includes("leak") || textLower.includes("pipe") || textLower.includes("leakage") || textLower.includes("burst")) {
      match = CATEGORIES_POOL[2]; // Water Supply
    } else if (textLower.includes("light") || textLower.includes("lamp") || textLower.includes("dark") || textLower.includes("bulb") || textLower.includes("flicker")) {
      match = CATEGORIES_POOL[1]; // Street Lighting
    } else if (textLower.includes("garbage") || textLower.includes("waste") || textLower.includes("trash") || textLower.includes("refuse") || textLower.includes("bin")) {
      match = CATEGORIES_POOL[3]; // Sanitation
    } else if (textLower.includes("manhole") || textLower.includes("junction") || textLower.includes("drain") || textLower.includes("sewage")) {
      match = CATEGORIES_POOL[4]; // Traffic & Roads (or Public Health)
      if (textLower.includes("sewage") || textLower.includes("odor") || textLower.includes("smell")) {
        match = CATEGORIES_POOL[6]; // Public Health
      }
    } else if (textLower.includes("tree") || textLower.includes("park") || textLower.includes("sidewalk") || textLower.includes("green")) {
      match = CATEGORIES_POOL[5]; // Environment
    } else if (textLower.includes("pothole") || textLower.includes("road") || textLower.includes("crack") || textLower.includes("tarmac")) {
      match = CATEGORIES_POOL[0]; // Road Damage
    }

    return {
      category: match.category,
      severity: match.severity,
      priority_score: match.priority,
      department: match.department,
      impact: `A community ${match.desc.toLowerCase()} reported in SVEC locality, affecting visibility and flow.`,
      suggested_action: match.suggested_action,
      resolution_time: match.resTime,
      confidence_score: Math.floor(Math.random() * 10) + 88,
      duplicate_probability: Math.floor(Math.random() * 20),
      estimated_resolution_cost: match.cost,
      official_complaint_summary: `OFFICIAL COMPLAINT: ${match.category} failure reported near coordinates. Direct attention required.`,
      category_explanation: match.categoryExplanation,
      department_explanation: match.departmentExplanation,
      priority_explanation: match.priorityExplanation,
    };
  };

  // Submit Issue form
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!formDesc.trim() && !formImage) {
      alert("Please provide either a description or an image upload.");
      return;
    }

    setIsSubmitting(true);

    // Simulate AI parsing delay
    setTimeout(() => {
      const aiResult = analyzeIssueText(formDesc);
      
      const newIssue = {
        ...aiResult,
        doc_id: `user_doc_${Date.now()}`,
        status: "Open",
        upvotes: 0,
        downvotes: 0,
        verification_score: 0,
        latitude: Number(formLat),
        longitude: Number(formLon),
        reporter: formReporter || "Anonymous",
        created_at: new Date().toISOString(),
        image_url: formImagePreview
      };

      // Check Duplicates
      let duplicate = null;
      for (const item of issues) {
        if (item.category === newIssue.category) {
          const dist = calculateDistance(newIssue.latitude, newIssue.longitude, item.latitude, item.longitude);
          if (dist <= 100.0) {
            duplicate = item;
            break;
          }
        }
      }

      setIsSubmitting(false);

      if (duplicate) {
        setPendingIssue(newIssue);
        setDuplicateIssue(duplicate);
      } else {
        finalizeIssueSubmission(newIssue);
      }
    }, 1500);
  };

  const finalizeIssueSubmission = (issue) => {
    setIssues(prev => [issue, ...prev]);
    
    // Add Points to reporter
    if (issue.reporter !== "Anonymous") {
      adjustUserPoints(issue.reporter, 5);
    }

    // Trigger Notification
    const newNotif = {
      id: Date.now(),
      title: "New Report Submitted",
      message: `"${issue.category}" successfully logged by ${issue.reporter}. Proximity verification passed.`,
      timestamp: "Just now",
      type: "info"
    };
    setNotifications(prev => [newNotif, ...prev]);

    // Reset Form
    setFormDesc("");
    setFormImage(null);
    setFormImagePreview(null);
    setFormLat(16.435);
    setFormLon(81.521);

    // Switch to Dashboard or My Reports
    setActiveTab("dashboard");
  };

  // Image Upload handler
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // --- FILTERS & COMPUTATIONS ---
  const filteredIssues = useMemo(() => {
    return issues.filter(issue => {
      const matchSearch = 
        issue.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.reporter.toLowerCase().includes(searchTerm.toLowerCase()) ||
        issue.impact.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = statusFilter === "All" || issue.status === statusFilter;
      const matchSeverity = severityFilter === "All" || issue.severity === severityFilter;
      const matchCategory = categoryFilter === "All" || issue.category === categoryFilter;

      return matchSearch && matchStatus && matchSeverity && matchCategory;
    });
  }, [issues, searchTerm, statusFilter, severityFilter, categoryFilter]);

  // Unique Categories dynamically loaded
  const uniqueCategories = useMemo(() => {
    const cats = issues.map(i => i.category);
    return Array.from(new Set(cats));
  }, [issues]);

  // Computed Dashboard Metrics
  const metrics = useMemo(() => {
    const total = issues.length;
    const open = issues.filter(i => i.status === "Open").length;
    const verified = issues.filter(i => i.status === "Verified").length;
    const progress = issues.filter(i => i.status === "In Progress").length;
    const resolved = issues.filter(i => i.status === "Resolved").length;

    // Health Score calculation (Penalizes unresolved high severity by 5, medium by 2)
    const activeHigh = issues.filter(i => i.severity === "High" && i.status !== "Resolved" && i.status !== "Rejected").length;
    const activeMedium = issues.filter(i => i.severity === "Medium" && i.status !== "Resolved" && i.status !== "Rejected").length;
    const healthVal = Math.max(0, 100 - (activeHigh * 5 + activeMedium * 2));

    return { total, open, verified, progress, resolved, healthVal };
  }, [issues]);

  // AI Command Center Brief Aggregate Insights
  const aiCommandCenterBrief = useMemo(() => {
    if (issues.length === 0) return "AI System Ready. Enable Demo Mode or submit reports to compile local community statistics.";
    const activeIssues = issues.filter(i => i.status !== "Resolved" && i.status !== "Rejected");
    const roadIssues = activeIssues.filter(i => i.category === "Road Damage").length;
    const waterIssues = activeIssues.filter(i => i.category === "Water Supply").length;
    
    let mainDept = "Public Works";
    const deptMap = {};
    activeIssues.forEach(i => {
      deptMap[i.department] = (deptMap[i.department] || 0) + 1;
    });
    let maxVal = 0;
    Object.entries(deptMap).forEach(([dept, val]) => {
      if (val > maxVal) {
        maxVal = val;
        mainDept = dept;
      }
    });

    return `AI Executive Briefing: The municipal backlog is predominantly routed to ${mainDept} (active count: ${maxVal}). Spatial analysis maps a significant congestion risk clusters surrounding the hostel quarters (Water mains) and gate junction road damage. Immediate actions recommend prioritizing potholes repair and dispatching crews for sewer inspections to stabilize the Community Health Rating (${metrics.healthVal}%).`;
  }, [issues, metrics.healthVal]);

  return (
    <div style={styles.appContainer} className="app-container">
      {/* --- SIDEBAR NAVIGATION --- */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <div style={styles.logoCircle}>🚨</div>
          <div>
            <h2 style={styles.logoText}>CivicAI</h2>
            <span style={styles.logoTagline}>Community Hero Portal</span>
          </div>
        </div>

        <nav style={styles.navMenu}>
          {[
            { id: "dashboard", label: "Dashboard", icon: Home },
            { id: "report", label: "Report Issue", icon: PlusCircle },
            { id: "my-reports", label: "My Reports", icon: User },
            { id: "map", label: "Community Map", icon: Map },
            { id: "analytics", label: "Analytics", icon: BarChart2 },
            { id: "leaderboard", label: "Leaderboard", icon: Award },
            { id: "announcements", label: "Announcements", icon: Bell },
            { id: "settings", label: "Settings", icon: Settings },
            { id: "help", label: "Help & AI", icon: HelpCircle },
          ].map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                style={{
                  ...styles.navItem,
                  background: active ? "var(--primary)" : "transparent",
                  color: active ? "#ffffff" : "var(--text-muted)",
                }}
              >
                <Icon size={18} style={{ marginRight: 12 }} />
                <span>{item.label}</span>
                {active && (
                  <motion.div
                    layoutId="activeIndicator"
                    style={styles.activeIndicator}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div style={styles.sidebarFooter}>
          <div style={styles.demoBanner}>
            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Source Feed</span>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
              <span style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: demoMode ? "var(--color-low)" : "var(--primary-light)",
                boxShadow: demoMode ? "0 0 8px var(--color-low)" : "none"
              }} />
              <strong style={{ fontSize: 13, color: "var(--text-main)" }}>
                {demoMode ? "Demo Sandbox" : "Live Firestore"}
              </strong>
            </div>
          </div>
        </div>
      </aside>

      {/* --- MAIN PAGE VIEW CONTENT --- */}
      <div style={styles.mainContainer}>
        {/* --- HEADER NAVBAR --- */}
        <header style={styles.navbar}>
          <div style={styles.searchContainer}>
            <Search size={18} style={styles.searchIcon} />
            <input
              type="text"
              id="search-input"
              placeholder="Search reports, categories, locations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
          </div>

          <div style={styles.navbarActions}>
            {/* Active Location Display */}
            <div style={styles.locationSelector}>
              <MapPin size={14} style={{ color: "var(--primary-light)" }} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>{activeLocationText(activeTab)}</span>
            </div>

            {/* Notification Popover Button */}
            <div style={{ position: "relative" }}>
              <button
                id="notif-bell-btn"
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfileMenu(false);
                }}
                style={styles.notifButton}
              >
                <Bell size={20} />
                {notifications.length > 0 && (
                  <span style={styles.notifBadge}>{notifications.length}</span>
                )}
              </button>
              
              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 15 }}
                    style={styles.popoverMenu}
                  >
                    <div style={styles.popoverHeader}>
                      <h4>Alert Center</h4>
                      <button onClick={() => setNotifications([])} style={styles.clearNotifBtn}>Clear all</button>
                    </div>
                    <div style={styles.popoverList}>
                      {notifications.length === 0 ? (
                        <div style={{ padding: 20, textAlign: "center", color: "var(--text-muted)" }}>
                          No unread notifications
                        </div>
                      ) : (
                        notifications.map(notif => (
                          <div key={notif.id} style={styles.popoverItem}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                              <strong style={{ fontSize: 13, color: "var(--text-main)" }}>
                                {notif.type === "success" ? "✅ " : "🔵 "}
                                {notif.title}
                              </strong>
                              <span style={{ fontSize: 10, color: "var(--text-muted)" }}>{notif.timestamp}</span>
                            </div>
                            <p style={{ fontSize: 11.5, color: "var(--text-muted)", lineHeight: 1.4 }}>
                              {notif.message}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Dark Mode Toggle */}
            <button
              id="theme-toggle-btn"
              onClick={toggleTheme}
              style={styles.themeToggle}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* User Profile initials */}
            <div style={{ position: "relative" }}>
              <button
                id="profile-avatar-btn"
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowNotifications(false);
                }}
                style={styles.profileAvatar}
              >
                {reporterName ? reporterName.charAt(0).toUpperCase() : "A"}
              </button>
              
              <AnimatePresence>
                {showProfileMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 15 }}
                    style={{ ...styles.popoverMenu, right: 0 }}
                  >
                    <div style={{ padding: 15, borderBottom: "1px solid var(--border)" }}>
                      <h4 style={{ fontSize: 14 }}>{reporterName || "Anonymous User"}</h4>
                      <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Verified Contributor</span>
                    </div>
                    <div style={{ padding: 15 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 8 }}>
                        <span>Diamond Level:</span>
                        <strong style={{ color: "var(--primary-light)" }}>Bronze</strong>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                        <span>Total Reputation:</span>
                        <strong style={{ color: "var(--color-medium)" }}>125 pts</strong>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* --- DYNAMIC TAB VIEWS WITH FRAMER MOTION TRANSITIONS --- */}
        <main style={styles.contentBody}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              style={{ height: "100%", overflowY: "auto", paddingBottom: 30 }}
            >
              {activeTab === "dashboard" && renderDashboardTab()}
              {activeTab === "report" && renderReportTab()}
              {activeTab === "my-reports" && renderMyReportsTab()}
              {activeTab === "map" && renderMapTab()}
              {activeTab === "analytics" && renderAnalyticsTab()}
              {activeTab === "leaderboard" && renderLeaderboardTab()}
              {activeTab === "announcements" && renderAnnouncementsTab()}
              {activeTab === "settings" && renderSettingsTab()}
              {activeTab === "help" && renderHelpTab()}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* --- DIALOG MODALS --- */}
      <AnimatePresence>
        {/* Issue Details Modal */}
        {selectedIssue && (
          <div style={styles.modalOverlay} onClick={() => setSelectedIssue(null)}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={styles.detailsModal}
            >
              <div style={styles.modalHeader}>
                <h3>📋 Issue Deep-Dive: {selectedIssue.category}</h3>
                <button onClick={() => setSelectedIssue(null)} style={styles.closeModalBtn}>
                  <X size={20} />
                </button>
              </div>

              <div style={styles.modalBody}>
                {/* Timeline Row */}
                <div style={{ marginBottom: 25 }}>
                  <h4 style={{ fontSize: 13, textTransform: "uppercase", color: "var(--text-muted)", marginBottom: 12 }}>
                    Processing Status
                  </h4>
                  <div style={styles.timelineRow}>
                    {["Open", "Verified", "In Progress", "Resolved"].map((step, idx) => {
                      const statuses = ["open", "verified", "in progress", "resolved"];
                      const currentIdx = statuses.indexOf(selectedIssue.status.toLowerCase());
                      const isDone = idx <= currentIdx;
                      return (
                        <div key={step} style={styles.timelineStep}>
                          <div style={{
                            ...styles.timelinePoint,
                            background: isDone ? "var(--primary)" : "var(--border)",
                            boxShadow: isDone ? "0 0 10px var(--primary-light)" : "none"
                          }}>
                            {isDone ? <Check size={12} color="#ffffff" /> : <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--text-muted)" }} />}
                          </div>
                          <span style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: isDone ? "var(--text-main)" : "var(--text-muted)",
                            marginTop: 6
                          }}>{step}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                  {/* Left Column Parameters */}
                  <div>
                    <h4 style={styles.subHeading}>AI parameters</h4>
                    <div style={styles.paramGrid}>
                      <div style={styles.paramRow}>
                        <span>Confidence Level:</span>
                        <strong>{selectedIssue.confidence_score}%</strong>
                      </div>
                      <div style={styles.paramRow}>
                        <span>Priority Rating:</span>
                        <strong>{selectedIssue.priority_score} / 100</strong>
                      </div>
                      <div style={styles.paramRow}>
                        <span>Assigned Office:</span>
                        <strong>{selectedIssue.department}</strong>
                      </div>
                      <div style={styles.paramRow}>
                        <span>Estimated Cost:</span>
                        <strong>{selectedIssue.estimated_resolution_cost}</strong>
                      </div>
                      <div style={styles.paramRow}>
                        <span>Estimated Time:</span>
                        <strong>{selectedIssue.resolution_time}</strong>
                      </div>
                    </div>

                    <h4 style={{ ...styles.subHeading, marginTop: 20 }}>Reporter Metadata</h4>
                    <div style={styles.paramGrid}>
                      <div style={styles.paramRow}>
                        <span>Reporter Name:</span>
                        <strong>{selectedIssue.reporter}</strong>
                      </div>
                      <div style={styles.paramRow}>
                        <span>GPS Coordinates:</span>
                        <strong>{selectedIssue.latitude}, {selectedIssue.longitude}</strong>
                      </div>
                      <div style={styles.paramRow}>
                        <span>Submitted Time:</span>
                        <strong>{new Date(selectedIssue.created_at).toLocaleDateString()}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Right Column Rationale */}
                  <div>
                    <h4 style={styles.subHeading}>AI Rationale Decision</h4>
                    <div style={styles.infoCard}>
                      <div style={styles.infoCardRow}>
                        <strong>Routing:</strong>
                        <p>{selectedIssue.category_explanation}</p>
                      </div>
                      <div style={styles.infoCardRow}>
                        <strong>Department:</strong>
                        <p>{selectedIssue.department_explanation}</p>
                      </div>
                      <div style={styles.infoCardRow}>
                        <strong>Priority Score:</strong>
                        <p>{selectedIssue.priority_explanation}</p>
                      </div>
                    </div>

                    <h4 style={{ ...styles.subHeading, marginTop: 20 }}>Verification Details</h4>
                    <div style={{ display: "flex", gap: 15, marginTop: 10 }}>
                      <button
                        onClick={() => {
                          handleVote(selectedIssue.doc_id, "up");
                          setSelectedIssue(prev => ({
                            ...prev,
                            upvotes: prev.upvotes + 1,
                            verification_score: prev.verification_score + 1,
                            status: prev.upvotes + 1 >= 5 && prev.status === "Open" ? "Verified" : prev.status
                          }));
                        }}
                        style={styles.voteBtn}
                      >
                        👍 Verify (+1)
                      </button>
                      <button
                        onClick={() => {
                          handleVote(selectedIssue.doc_id, "down");
                          setSelectedIssue(prev => ({
                            ...prev,
                            downvotes: prev.downvotes + 1,
                            verification_score: prev.verification_score - 1
                          }));
                        }}
                        style={{ ...styles.voteBtn, background: "rgba(239, 68, 68, 0.15)", color: "#EF4444", border: "1px solid rgba(239, 68, 68, 0.2)" }}
                      >
                        👎 Flag (+1)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Duplicate Intercept Modal */}
        {pendingIssue && duplicateIssue && (
          <div style={styles.modalOverlay}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              style={{ ...styles.detailsModal, maxWidth: 650 }}
            >
              <div style={{ ...styles.modalHeader, background: "rgba(245, 158, 11, 0.15)", color: "var(--color-medium)" }}>
                <h3>🚨 Possible Duplicate Report Detected</h3>
              </div>

              <div style={styles.modalBody}>
                <p style={{ fontSize: 13.5, color: "var(--text-muted)", marginBottom: 20 }}>
                  Our AI model detected a highly similar issue filed within 100 meters of your coordinates. Please compare details below:
                </p>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 25 }}>
                  <div style={{ ...styles.saasCard, border: "1px solid var(--primary-glow)", padding: 15 }}>
                    <h4 style={{ color: "var(--primary-light)", fontSize: 14, marginBottom: 10 }}>Your New Report</h4>
                    <div style={{ fontSize: 12.5, display: "grid", gap: 6 }}>
                      <div><b>Category:</b> {pendingIssue.category}</div>
                      <div><b>Severity:</b> {pendingIssue.severity}</div>
                      <div><b>Description:</b> {pendingIssue.impact}</div>
                    </div>
                  </div>

                  <div style={{ ...styles.saasCard, border: "1px solid var(--bg-medium)", padding: 15 }}>
                    <h4 style={{ color: "var(--color-medium)", fontSize: 14, marginBottom: 10 }}>Existing Report Nearby</h4>
                    <div style={{ fontSize: 12.5, display: "grid", gap: 6 }}>
                      <div><b>Category:</b> {duplicateIssue.category}</div>
                      <div><b>Status:</b> {duplicateIssue.status}</div>
                      <div><b>Reporter:</b> {duplicateIssue.reporter}</div>
                      <div><b>Description:</b> {duplicateIssue.impact}</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 15 }}>
                  <button
                    onClick={() => {
                      finalizeIssueSubmission(pendingIssue);
                      setPendingIssue(null);
                      setDuplicateIssue(null);
                    }}
                    style={{ ...styles.primaryButton, flex: 1 }}
                  >
                    Ignore warning & submit anyway
                  </button>
                  <button
                    onClick={() => {
                      setPendingIssue(null);
                      setDuplicateIssue(null);
                    }}
                    style={{ ...styles.secondaryButton, flex: 1 }}
                  >
                    Cancel submission
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  // --- SUB-TABS RENDER METHODS ---

  // 1. DASHBOARD TAB
  function renderDashboardTab() {
    return (
      <div style={styles.tabGrid}>
        {/* Onboarding Campaign Banner */}
        <div style={styles.heroSection}>
          <div style={{ maxWidth: "60%" }}>
            <h1 style={styles.heroTitle}>Report Smarter.<br />Resolve Faster.</h1>
            <p style={styles.heroText}>
              CivicAI is a community hero dashboard powered by Gemini AI that automatically structures descriptions and files verified complaints to the correct offices.
            </p>
            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={() => setActiveTab("report")} style={styles.heroBtnPrimary}>
                🚨 File a Report
              </button>
              <button onClick={() => setActiveTab("analytics")} style={styles.heroBtnSecondary}>
                📊 Track Analytics
              </button>
            </div>
          </div>
          <div style={styles.heroIllustration} className="floating">
            🏢🏙️🌳
          </div>
        </div>

        {/* Dynamic Metric Cards Grid */}
        <div style={styles.metricsGrid}>
          {[
            { title: "Total Issues", val: metrics.total, delta: "↑ 12% this week", color: "var(--primary-light)", icon: "📂", points: "2,20 20,18 40,22 60,10 80,15 100,5" },
            { title: "Open backlog", val: metrics.open, delta: "↑ 8% this week", color: "var(--color-medium)", icon: "🚨", points: "2,15 20,22 40,18 60,25 80,22 100,28" },
            { title: "In Progress", val: metrics.progress, delta: "↓ 5% this week", color: "var(--primary)", icon: "⚙️", points: "2,25 20,20 40,18 60,12 80,10 100,12" },
            { title: "Resolved", val: metrics.resolved, delta: "↑ 20% this week", color: "var(--color-low)", icon: "✅", points: "2,28 20,25 40,20 60,15 80,8 100,4" },
            { title: "Community Health Rating", val: `${metrics.healthVal}%`, delta: "Calculated", color: "var(--color-high)", icon: "❤️", points: "2,12 20,12 40,12 60,12 80,12 100,12" },
          ].map((card, idx) => (
            <motion.div
              whileHover={{ y: -4, scale: 1.01 }}
              key={card.title}
              style={{ ...styles.metricCard, borderLeft: `4px solid ${card.color}` }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>{card.title}</span>
                <span style={{ fontSize: 16 }}>{card.icon}</span>
              </div>
              <div style={{ fontSize: 26, fontWeight: 800, color: "var(--text-main)", marginBottom: 2 }}>{card.val}</div>
              <span style={{ fontSize: 10, color: "var(--text-muted)" }}>{card.delta}</span>
              {/* Sparkline */}
              <div style={{ height: 20, marginTop: 10, opacity: 0.8 }}>
                <svg width="100%" height="100%" viewBox="0 0 100 30" preserveAspectRatio="none">
                  <motion.polyline
                    fill="none"
                    stroke={card.color}
                    strokeWidth="2.5"
                    points={card.points}
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, delay: idx * 0.1 }}
                  />
                </svg>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Dashboard Columns (Left: Issues feed, Right: AI command, announcements) */}
        <div style={styles.dashboardSplit}>
          <div style={{ flex: 1.3, display: "flex", flexDirection: "column", gap: 15 }}>
            <div style={styles.saasCard}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 15 }}>
                <h3 style={{ fontSize: 16 }}>Recent Community Reports</h3>
                <button onClick={() => setActiveTab("map")} style={styles.linkText}>View map</button>
              </div>
              
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {filteredIssues.slice(0, 3).map((iss, idx) => (
                  <div key={iss.doc_id} style={{
                    ...styles.reportRow,
                    borderBottom: idx === 2 ? "none" : "1px solid var(--border)"
                  }}>
                    <div style={{
                      ...styles.categoryTag,
                      background: iss.severity === "High" ? "var(--bg-high)" : iss.severity === "Medium" ? "var(--bg-medium)" : "var(--bg-low)",
                      color: iss.severity === "High" ? "var(--color-high)" : iss.severity === "Medium" ? "var(--color-medium)" : "var(--color-low)",
                    }}>
                      {iss.category}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{ fontSize: 13.5, color: "var(--text-main)", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {iss.official_complaint_summary.replace("OFFICIAL COMPLAINT:", "").trim()}
                      </strong>
                      <span style={{ fontSize: 11, color: "var(--text-muted)" }}>📍 {iss.latitude}, {iss.longitude} • by {iss.reporter}</span>
                    </div>
                    
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <button
                        onClick={() => handleVote(iss.doc_id, "up")}
                        style={styles.miniVoteBtn}
                      >
                        👍 {iss.upvotes}
                      </button>
                      <button onClick={() => setSelectedIssue(iss)} style={styles.trackBtn}>
                        Track
                      </button>
                    </div>
                  </div>
                ))}
                {filteredIssues.length === 0 && (
                  <div style={{ padding: 30, textAlign: "center", color: "var(--text-muted)" }}>
                    No reports match active filters.
                  </div>
                )}
              </div>
            </div>

            {/* AI Command Center Narrative Panel */}
            <div style={{
              ...styles.saasCard,
              background: "linear-gradient(135deg, rgba(30, 27, 75, 0.45) 0%, rgba(30, 27, 75, 0.25) 100%)",
              border: "1px solid rgba(109, 40, 217, 0.25)"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <span style={{ fontSize: 20 }}>🤖</span>
                <h3 style={{ fontSize: 15, color: "#fff" }}>AI Command Center</h3>
              </div>
              <p style={{ fontSize: 12.5, color: "#E9D5FF", lineHeight: 1.5 }}>{aiCommandCenterBrief}</p>
            </div>
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 15 }}>
            {/* Announcements Panel */}
            <div style={styles.saasCard}>
              <h3 style={{ fontSize: 15, marginBottom: 12 }}>Announcements Bulletin</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {announcements.slice(0, 3).map((ann, idx) => (
                  <div key={ann.title} style={{
                    ...styles.announcementRow,
                    borderBottom: idx === 2 ? "none" : "1px solid var(--border)"
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: "var(--primary-light)", textTransform: "uppercase" }}>{ann.category}</span>
                      <span style={{ fontSize: 9, background: ann.bg, color: ann.color, padding: "1px 4px", borderRadius: 3, fontWeight: "bold" }}>{ann.badge}</span>
                    </div>
                    <strong style={{ fontSize: 12.5, color: "var(--text-main)", display: "block" }}>{ann.title}</strong>
                    <p style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2, lineHeight: 1.4 }}>{ann.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick action buttons */}
            <div style={styles.saasCard}>
              <h3 style={{ fontSize: 15, marginBottom: 12 }}>Quick Municipal Operations</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <button onClick={() => setActiveTab("report")} style={styles.quickActionButton}>
                  ➕ Log Issue
                </button>
                <button onClick={() => setActiveTab("map")} style={styles.quickActionButton}>
                  📍 View Map
                </button>
                <button onClick={() => setActiveTab("analytics")} style={styles.quickActionButton}>
                  📈 Workloads
                </button>
                <button onClick={() => setActiveTab("leaderboard")} style={styles.quickActionButton}>
                  🏆 Champions
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. REPORT ISSUE TAB (Split screen ChatGPT style)
  function renderReportTab() {
    return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <div style={{ marginBottom: 15 }}>
          <h2>📝 Report a New Civic Issue</h2>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Submit an issue with text or a photograph. The AI parses the submission, routes it to the proper office, and analyzes nearby coordinates.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, flex: 1 }}>
          {/* Left Form Column */}
          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 15, marginBottom: 15, borderBottom: "1px solid var(--border)", paddingBottom: 10 }}>
              Issue Submission Form
            </h3>
            
            <form onSubmit={handleFormSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={styles.inputLabel}>Reporter Name</label>
                <input
                  type="text"
                  value={formReporter}
                  onChange={(e) => setFormReporter(e.target.value)}
                  placeholder="Enter name to gain leaderpoints..."
                  style={styles.formInput}
                />
              </div>

              <div>
                <label style={styles.inputLabel}>Upload Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  style={{ display: "none" }}
                  id="image-file-input"
                />
                <div 
                  onClick={() => document.getElementById("image-file-input").click()}
                  style={styles.imageDropzone}
                >
                  {formImagePreview ? (
                    <img src={formImagePreview} alt="Preview" style={styles.imagePreview} />
                  ) : (
                    <div style={{ textAlign: "center", color: "var(--text-muted)" }}>
                      <span style={{ fontSize: 24, display: "block", marginBottom: 6 }}>📷</span>
                      Click to choose or upload a photograph
                    </div>
                  )}
                </div>
              </div>

              <div style={{ textAlign: "center", fontSize: 11, color: "var(--text-muted)", fontWeight: "bold" }}>
                OR
              </div>

              <div>
                <label style={styles.inputLabel}>Text Description</label>
                <textarea
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Describe the issue. (e.g. Broken streetlight causing complete darkness near Block A park entrance.)"
                  style={styles.formTextarea}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={styles.inputLabel}>Latitude</label>
                  <input
                    type="number"
                    step="0.00001"
                    value={formLat}
                    onChange={(e) => setFormLat(e.target.value)}
                    style={styles.formInput}
                  />
                </div>
                <div>
                  <label style={styles.inputLabel}>Longitude</label>
                  <input
                    type="number"
                    step="0.00001"
                    value={formLon}
                    onChange={(e) => setFormLon(e.target.value)}
                    style={styles.formInput}
                  />
                </div>
              </div>

              <button
                type="submit"
                id="submit-report-btn"
                disabled={isSubmitting}
                style={{ ...styles.primaryButton, marginTop: 10 }}
              >
                {isSubmitting ? "🤖 AI Analyzing..." : "Submit & Analyze Report 🚀"}
              </button>
            </form>
          </div>

          {/* Right AI Preview Panel */}
          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 15, marginBottom: 15, borderBottom: "1px solid var(--border)", paddingBottom: 10 }}>
              Live AI Preview Panel
            </h3>

            <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {isSubmitting ? (
                <div style={{ width: "100%" }}>
                  <div style={styles.skeletonCard} className="skeleton">
                    <div style={{ height: 20, width: "50%", marginBottom: 10, background: "rgba(255,255,255,0.15)" }}></div>
                    <div style={{ height: 12, width: "90%", marginBottom: 6, background: "rgba(255,255,255,0.15)" }}></div>
                    <div style={{ height: 12, width: "85%", marginBottom: 6, background: "rgba(255,255,255,0.15)" }}></div>
                    <div style={{ height: 12, width: "60%", marginBottom: 15, background: "rgba(255,255,255,0.15)" }}></div>
                    <div style={{ height: 35, width: "30%", background: "rgba(255,255,255,0.15)" }}></div>
                  </div>
                </div>
              ) : (
                <div style={{ textAlignment: "center", color: "var(--text-muted)", padding: 30, textAlign: "center" }}>
                  <span style={{ fontSize: 48, display: "block", marginBottom: 10 }}>🤖</span>
                  <strong style={{ display: "block", fontSize: 14, color: "var(--text-main)", marginBottom: 6 }}>
                    Waiting for Input
                  </strong>
                  <p style={{ fontSize: 12.5, lineHeight: 1.4 }}>
                    Write a detailed text description or upload an image and click submit. Gemini AI's parsing predictions, routing, and cost evaluations will appear here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. MY REPORTS TAB
  function renderMyReportsTab() {
    const myIssues = issues.filter(
      (i) => i.reporter.toLowerCase().trim() === reporterName.toLowerCase().trim()
    );

    return (
      <div>
        <div style={{ marginBottom: 15 }}>
          <h2>📂 My Submitted Reports</h2>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Displaying complaints logged by active profile name: <strong>{reporterName}</strong>.
          </p>
        </div>

        <div style={styles.issuesGrid}>
          {myIssues.map((iss) => (
            <div key={iss.doc_id} style={styles.issueGridCard}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                <span style={{
                  fontSize: 10,
                  fontWeight: "bold",
                  color: "var(--primary-light)",
                  background: "var(--primary-glow)",
                  padding: "2px 6px",
                  borderRadius: 4
                }}>
                  {iss.status}
                </span>
                <span style={{
                  fontSize: 10,
                  fontWeight: "bold",
                  color: iss.severity === "High" ? "var(--color-high)" : iss.severity === "Medium" ? "var(--color-medium)" : "var(--color-low)",
                  background: iss.severity === "High" ? "var(--bg-high)" : iss.severity === "Medium" ? "var(--bg-medium)" : "var(--bg-low)",
                  padding: "2px 6px",
                  borderRadius: 4
                }}>
                  {iss.severity} Severity
                </span>
              </div>
              <h4 style={{ fontSize: 14, marginBottom: 6 }}>{iss.category}</h4>
              <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: 1.4, marginBottom: 12, height: 34, overflow: "hidden" }}>
                {iss.impact}
              </p>
              
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-muted)", marginBottom: 12 }}>
                <span>🔥 Priority: {iss.priority_score}</span>
                <span>👍 {iss.upvotes} votes</span>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => setSelectedIssue(iss)} style={{ ...styles.secondaryButton, padding: "5px 10px", fontSize: 11.5, flex: 1 }}>
                  Track Issue 🔍
                </button>
                <button onClick={() => handleVote(iss.doc_id, "up")} style={{ ...styles.primaryButton, padding: "5px 10px", fontSize: 11.5, flex: 1 }}>
                  👍 Upvote
                </button>
              </div>
            </div>
          ))}

          {myIssues.length === 0 && (
            <div style={{ gridColumn: "1 / -1", padding: 50, textAlign: "center", border: "1px dashed var(--border)", borderRadius: 12 }}>
              <span style={{ fontSize: 40, display: "block", marginBottom: 10 }}>📂</span>
              <strong style={{ fontSize: 14, color: "var(--text-main)", display: "block", marginBottom: 5 }}>
                No Submitted Reports Found
              </strong>
              <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                You have not filed any reports under the name <b>"{reporterName}"</b> in this session. Change name in settings or submit a new issue.
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. COMMUNITY MAP TAB
  function renderMapTab() {
    return (
      <div>
        <div style={{ marginBottom: 15 }}>
          <h2>🗺 Interactive Community Map</h2>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            A localized grid representing Bhimavaram SVEC Gate sectors. Red points indicate High severity issues, Orange Medium, Green Low.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "3fr 1.2fr", gap: 20 }}>
          {/* Custom SVG Interactive Blueprint Map */}
          <div style={styles.saasCard}>
            <div style={styles.mapContainer}>
              <svg width="100%" height="450" viewBox="0 0 800 450" style={{ background: "rgba(15,23,42,0.9)", borderRadius: 8 }}>
                {/* Grid Background */}
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(109, 40, 217, 0.08)" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />

                {/* Stylized roads */}
                <path d="M 0 225 L 800 225" stroke="rgba(255,255,255,0.06)" strokeWidth="20" fill="none" />
                <path d="M 400 0 L 400 450" stroke="rgba(255,255,255,0.06)" strokeWidth="20" fill="none" />
                <path d="M 150 0 L 650 450" stroke="rgba(255,255,255,0.04)" strokeWidth="12" fill="none" />

                {/* Campus Boundary Outline */}
                <rect x="250" y="80" width="300" height="290" rx="10" fill="none" stroke="var(--primary-dark)" strokeWidth="2" strokeDasharray="5,5" />
                <text x="400" y="105" textAnchor="middle" fill="var(--text-muted)" fontSize="10" fontWeight="bold" letterSpacing="1">
                  SVEC CAMPUS BOUNDARY
                </text>

                {/* Road Labels */}
                <text x="80" y="215" fill="var(--text-muted)" fontSize="9" opacity="0.6">Bhimavaram College Road</text>
                <text x="415" y="380" fill="var(--text-muted)" fontSize="9" opacity="0.6" transform="rotate(90,415,380)">Hostel Sector Avenue</text>

                {/* Interactive Pins */}
                {filteredIssues.map((iss) => {
                  // Coordinate Mapping bounds:
                  // Lat range: 16.425 -> 16.445 (difference: 0.02)
                  // Lon range: 81.510 -> 81.532 (difference: 0.022)
                  const latSpan = 0.02;
                  const lonSpan = 0.022;
                  
                  const x = ((iss.longitude - 81.510) / lonSpan) * 800;
                  const y = ((16.445 - iss.latitude) / latSpan) * 450;

                  // Safety constraint checks
                  if (x < 0 || x > 800 || y < 0 || y > 450) return null;

                  const pinColor = iss.severity === "High" ? "var(--color-high)" : iss.severity === "Medium" ? "var(--color-medium)" : "var(--color-low)";

                  return (
                    <g key={iss.doc_id} style={{ cursor: "pointer" }} onClick={() => setSelectedIssue(iss)}>
                      {/* Pulsing Radar Circle */}
                      <circle cx={x} cy={y} r="15" fill={pinColor} opacity="0.15" className="radar-pulse" />
                      {/* Inner Pin */}
                      <circle cx={x} cy={y} r="6" fill={pinColor} stroke="#ffffff" strokeWidth="1.5" />
                      {/* Label tooltip trigger */}
                      <title>{iss.category} ({iss.severity} priority: {iss.priority_score})</title>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Details Legend */}
          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 15, marginBottom: 12 }}>Map Legend</h3>
            <div style={{ display: "grid", gap: 10, fontSize: 12.5, color: "var(--text-muted)", marginBottom: 15 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--color-high)" }} />
                <span>High Severity - Immediate Danger</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--color-medium)" }} />
                <span>Medium Severity - Maintenance Backlog</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: "var(--color-low)" }} />
                <span>Low Severity - Sidewalk Cleanups</span>
              </div>
            </div>

            <hr style={{ borderColor: "var(--border)", margin: "15px 0" }} />
            
            <h3 style={{ fontSize: 15, marginBottom: 12 }}>Active Pins</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {filteredIssues.slice(0, 5).map(iss => (
                <div
                  onClick={() => setSelectedIssue(iss)}
                  key={iss.doc_id}
                  style={styles.mapPinRow}
                >
                  <strong style={{ fontSize: 12.5, color: "var(--text-main)" }}>{iss.category}</strong>
                  <span style={{ fontSize: 10, color: "var(--text-muted)" }}>📍 {iss.latitude}, {iss.longitude}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 5. ANALYTICS TAB
  function renderAnalyticsTab() {
    // Computations for charts
    const categoryStats = {};
    const severityStats = { High: 0, Medium: 0, Low: 0 };
    const departmentStats = {};

    filteredIssues.forEach(iss => {
      categoryStats[iss.category] = (categoryStats[iss.category] || 0) + 1;
      severityStats[iss.severity] = (severityStats[iss.severity] || 0) + 1;
      departmentStats[iss.department] = (departmentStats[iss.department] || 0) + 1;
    });

    const categoryArray = Object.entries(categoryStats).map(([cat, val]) => ({ name: cat, count: val }));
    const departmentArray = Object.entries(departmentStats).map(([dept, val]) => ({ name: dept, count: val }));

    return (
      <div>
        <div style={{ marginBottom: 15 }}>
          <h2>📊 City Analytics Dashboard</h2>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Visualizing report allocations, severity indices, and departmental backlog ratios.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          {/* Donut Chart (Categories) */}
          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 14, marginBottom: 15 }}>Reports by Category</h3>
            <div style={{ height: 200, display: "flex", justifyContent: "center", alignItems: "center" }}>
              {categoryArray.length === 0 ? (
                <span style={{ color: "var(--text-muted)", fontSize: 12 }}>No data to plot</span>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                  {/* SVG Donut */}
                  <svg width="150" height="150" viewBox="0 0 40 40">
                    <circle cx="20" cy="20" r="15.915" fill="none" stroke="var(--border)" strokeWidth="4" />
                    {categoryArray.reduce((acc, cat, idx) => {
                      const total = filteredIssues.length;
                      const percent = (cat.count / total) * 100;
                      const offset = 100 - acc.currentOffset;
                      acc.currentOffset += percent;
                      
                      const strokeColors = ["#8B5CF6", "#EF4444", "#3B82F6", "#F59E0B", "#10B981", "#EC4899", "#14B8A6"];
                      const color = strokeColors[idx % strokeColors.length];

                      return {
                        elements: [
                          ...acc.elements,
                          <circle
                            key={cat.name}
                            cx="20"
                            cy="20"
                            r="15.915"
                            fill="none"
                            stroke={color}
                            strokeWidth="4.2"
                            strokeDasharray={`${percent} ${100 - percent}`}
                            strokeDashoffset={offset}
                            transform="rotate(-90 20 20)"
                          />
                        ],
                        currentOffset: acc.currentOffset
                      };
                    }, { elements: [], currentOffset: 0 }).elements}
                  </svg>
                  {/* Legends */}
                  <div style={{ display: "grid", gap: 6, fontSize: 11.5 }}>
                    {categoryArray.map((cat, idx) => {
                      const strokeColors = ["#8B5CF6", "#EF4444", "#3B82F6", "#F59E0B", "#10B981", "#EC4899", "#14B8A6"];
                      return (
                        <div key={cat.name} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ width: 8, height: 8, background: strokeColors[idx % strokeColors.length], borderRadius: 2 }} />
                          <span>{cat.name}: <b>{cat.count}</b></span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bar Chart (Severity) */}
          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 14, marginBottom: 15 }}>Severity Breakdown</h3>
            <div style={{ height: 200, display: "flex", alignItems: "flex-end", justifyContent: "space-around", padding: "0 20px" }}>
              {[
                { label: "High", count: severityStats.High, color: "var(--color-high)" },
                { label: "Medium", count: severityStats.Medium, color: "var(--color-medium)" },
                { label: "Low", count: severityStats.Low, color: "var(--color-low)" }
              ].map(bar => {
                const max = Math.max(severityStats.High, severityStats.Medium, severityStats.Low) || 1;
                const pct = (bar.count / max) * 120 + 20; // scale between 20px and 140px

                return (
                  <div key={bar.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 60 }}>
                    <span style={{ fontSize: 11, color: "var(--text-main)", fontWeight: "bold", marginBottom: 6 }}>{bar.count}</span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: pct }}
                      style={{
                        width: 32,
                        background: bar.color,
                        borderRadius: "6px 6px 0 0",
                        boxShadow: `0 0 10px ${bar.color}33`
                      }}
                    />
                    <span style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>{bar.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Horizontal Bar Chart (Department Workloads) */}
          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 14, marginBottom: 15 }}>Department Workload Backlog</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {departmentArray.slice(0, 4).map(dept => {
                const total = filteredIssues.length || 1;
                const pct = (dept.count / total) * 100;
                
                return (
                  <div key={dept.name}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                      <span>{dept.name}</span>
                      <strong>{dept.count} cases</strong>
                    </div>
                    <div style={{ height: 8, background: "var(--border)", borderRadius: 4, overflow: "hidden" }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        style={{ height: "100%", background: "var(--primary-light)", borderRadius: 4 }}
                      />
                    </div>
                  </div>
                );
              })}
              {departmentArray.length === 0 && (
                <div style={{ textAlign: "center", color: "var(--text-muted)", padding: 20 }}>No workloads logged</div>
              )}
            </div>
          </div>

          {/* Health index timeline chart */}
          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 14, marginBottom: 15 }}>Community Health Rating Trend</h3>
            <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {/* Animated Path Chart */}
              <svg width="100%" height="150" viewBox="0 0 300 120">
                {/* Trend line */}
                <motion.path
                  d="M 20 90 L 100 80 L 180 50 L 260 25"
                  fill="none"
                  stroke="var(--color-low)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1 }}
                />
                {/* Coordinate Markers */}
                <circle cx="20" cy="90" r="4" fill="var(--color-low)" />
                <circle cx="100" cy="80" r="4" fill="var(--color-low)" />
                <circle cx="180" cy="50" r="4" fill="var(--color-low)" />
                <circle cx="260" cy="25" r="4" fill="var(--color-low)" />
                
                {/* Text points */}
                <text x="20" y="110" fontSize="8" fill="var(--text-muted)">April</text>
                <text x="100" y="110" fontSize="8" fill="var(--text-muted)">May</text>
                <text x="180" y="110" fontSize="8" fill="var(--text-muted)">June (Base)</text>
                <text x="260" y="110" fontSize="8" fill="var(--text-muted)">Today</text>

                <text x="20" y="80" fontSize="8" fill="var(--text-main)" fontWeight="bold">75%</text>
                <text x="100" y="70" fontSize="8" fill="var(--text-main)" fontWeight="bold">80%</text>
                <text x="180" y="40" fontSize="8" fill="var(--text-main)" fontWeight="bold">86%</text>
                <text x="260" y="15" fontSize="8" fill="var(--text-main)" fontWeight="bold">{metrics.healthVal}%</text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 6. LEADERBOARD TAB
  function renderLeaderboardTab() {
    // Filter leaderboard rankings
    const rankingUsers = leaderboard.filter(u => u.name.toLowerCase() !== "anonymous");

    return (
      <div>
        <div style={{ marginBottom: 15 }}>
          <h2>🏆 Contributor Leaderboard</h2>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Recognizing citizens who submit issues and upvote local repairs. Earn reputation badges for public action.
          </p>
        </div>

        {/* Podium Top 3 */}
        {rankingUsers.length >= 3 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20, marginBottom: 30 }}>
            {/* 2nd Place */}
            <div style={{ ...styles.saasCard, border: "2px solid #94A3B8", textAlign: "center", order: 1 }}>
              <span style={{ fontSize: 32 }}>🥈</span>
              <h3 style={{ fontSize: 15, margin: "6px 0 2px 0" }}>{rankingUsers[1].name}</h3>
              <strong style={{ fontSize: 16, color: "#94A3B8" }}>{rankingUsers[1].points} pts</strong>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>
                Verified: {rankingUsers[1].verified_reports} | Resolved: {rankingUsers[1].resolved_reports}
              </div>
            </div>

            {/* 1st Place */}
            <div style={{ ...styles.saasCard, border: "2px solid #F59E0B", textAlign: "center", order: 2, scale: 1.03 }}>
              <span style={{ fontSize: 36 }}>🥇</span>
              <h3 style={{ fontSize: 16, margin: "6px 0 2px 0" }}>{rankingUsers[0].name}</h3>
              <strong style={{ fontSize: 18, color: "#F59E0B" }}>{rankingUsers[0].points} pts</strong>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>
                Verified: {rankingUsers[0].verified_reports} | Resolved: {rankingUsers[0].resolved_reports}
              </div>
            </div>

            {/* 3rd Place */}
            <div style={{ ...styles.saasCard, border: "2px solid #D6D3D1", textAlign: "center", order: 3 }}>
              <span style={{ fontSize: 32 }}>🥉</span>
              <h3 style={{ fontSize: 15, margin: "6px 0 2px 0" }}>{rankingUsers[2].name}</h3>
              <strong style={{ fontSize: 16, color: "#A8A29E" }}>{rankingUsers[2].points} pts</strong>
              <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 6 }}>
                Verified: {rankingUsers[2].verified_reports} | Resolved: {rankingUsers[2].resolved_reports}
              </div>
            </div>
          </div>
        )}

        {/* Detailed Leaderboard list */}
        <div style={styles.saasCard}>
          <h3 style={{ fontSize: 15, marginBottom: 15 }}>Rankings & Badges</h3>
          <table style={styles.table}>
            <thead>
              <tr style={styles.tableHeaderRow}>
                <th style={styles.tableCellHead}>Rank</th>
                <th style={styles.tableCellHead}>Name</th>
                <th style={styles.tableCellHead}>Points</th>
                <th style={styles.tableCellHead}>Badges</th>
              </tr>
            </thead>
            <tbody>
              {rankingUsers.map((user, idx) => {
                let badge = "🔰 Active Member";
                if (user.points >= 50) badge = "🥇 Community Champion";
                else if (user.points >= 30) badge = "🛡️ Road Guardian";
                else if (user.points >= 15) badge = "🌱 Green Hero";

                return (
                  <tr key={user.name} style={styles.tableRow}>
                    <td style={styles.tableCell}><b>#{idx + 1}</b></td>
                    <td style={styles.tableCell}>{user.name}</td>
                    <td style={styles.tableCell}><strong style={{ color: "var(--primary-light)" }}>{user.points} pts</strong></td>
                    <td style={styles.tableCell}>{badge}</td>
                  </tr>
                );
              })}
              {rankingUsers.length === 0 && (
                <tr>
                  <td colSpan="4" style={{ padding: 20, textAlign: "center", color: "var(--text-muted)" }}>
                    No leaderboard profiles registered
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 7. ANNOUNCEMENTS TAB
  function renderAnnouncementsTab() {
    return (
      <div>
        <div style={{ marginBottom: 15 }}>
          <h2>📢 City Announcements & Bulletins</h2>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Municipal scheduling, cleanup volunteer drives, and pipeline repairs updates.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 15 }}>
          {announcements.map(bull => (
            <div key={bull.title} style={{ ...styles.saasCard, borderLeft: `6px solid ${bull.color}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 11, fontWeight: "bold", color: bull.color, background: bull.bg, padding: "2px 6px", borderRadius: 4, textTransform: "uppercase" }}>
                  {bull.category}
                </span>
                <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Published: {bull.date}</span>
              </div>
              <h3 style={{ fontSize: 16, marginBottom: 6 }}>{bull.title}</h3>
              <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
                {bull.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 8. SETTINGS TAB
  function renderSettingsTab() {
    return (
      <div>
        <div style={{ marginBottom: 15 }}>
          <h2>⚙️ System Settings</h2>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Configure profile states and toggles for hackathon presentations.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Profile Name Card */}
          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 15, marginBottom: 12 }}>👤 Reporter Profile</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <label style={styles.inputLabel}>Default Reporter Profile Name</label>
              <input
                type="text"
                id="settings-reporter-name"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                style={styles.formInput}
              />
              <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                This profile name maps reports and handles point accruals in leaderboards.
              </span>
            </div>
          </div>

          {/* Demo Mode Toggle */}
          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 15, marginBottom: 12 }}>💡 Hackathon Showcase Mode</h3>
            <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 15, lineHeight: 1.5 }}>
              Enable Demo Mode to pre-populate charts, maps, and activity logs with 35 realistic reports in Bhimavaram sector. This simulates database entries for demo purposes.
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                id="demo-toggle-btn"
                onClick={() => setDemoMode(!demoMode)}
                style={{
                  ...styles.primaryButton,
                  background: demoMode ? "var(--color-low)" : "var(--primary)",
                  maxWidth: 200
                }}
              >
                {demoMode ? "Demo Mode: Active" : "Activate Demo Mode"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 9. HELP TAB
  function renderHelpTab() {
    return (
      <div style={{ maxWidth: 750 }}>
        <div style={{ marginBottom: 15 }}>
          <h2>❓ Help & Explainable AI</h2>
          <p style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Understanding the underlying AI models, routing mechanics, and trust boundaries.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 15 }}>
          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>What is CivicAI?</h3>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
              CivicAI is a next-generation community reporting engine. Instead of filling complex forms, citizens type descriptions in natural language or upload photographs. Gemini AI models analyze the text instantly, converting descriptions to structured parameters.
            </p>
          </div>

          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>How does Explain AI work?</h3>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
              Traditional machine learning operates in black-boxes. To ensure transparency, CivicAI requires Gemini to explain <b>why</b> a report category was chosen, <b>why</b> it was routed to that department, and <b>how</b> the priority level was calculated. Municipal officials review these explanations inside the "Track Issue" details modal.
            </p>
          </div>

          <div style={styles.saasCard}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>How are duplicates intercepted?</h3>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
              Our geospatial detector compares coordinates. If a new report of the same category lies within 100 meters, it checks semantic text similarity. A similarity above 60% halts submission and brings up a dialog to let the user review current local reports, stopping duplicate entries.
            </p>
          </div>
        </div>
      </div>
    );
  }
}

// Active Location Header Text Helper
function activeLocationText(tab) {
  if (tab === "dashboard" || tab === "map") return "📍 Bhimavaram SVEC Sectors";
  if (tab === "report") return "📝 New Report Routing";
  if (tab === "analytics") return "📊 Local Office Metrics";
  return "🌐 Community Feed Connected";
}

// --- CSS STYLING OBJECTS ---
const styles = {
  appContainer: {
    display: "flex",
    width: "100vw",
    height: "100vh",
    overflow: "hidden",
    background: "var(--background)",
  },
  sidebar: {
    width: 240,
    background: "var(--sidebar-bg)",
    borderRight: "var(--card-border)",
    display: "flex",
    flexDirection: "column",
    padding: "20px 0",
    flexShrink: 0,
    zIndex: 10,
  },
  sidebarHeader: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "0 20px 20px 20px",
    borderBottom: "1px solid var(--border)",
  },
  logoCircle: {
    width: 38,
    height: 38,
    borderRadius: "50%",
    background: "var(--primary-glow)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 20,
    boxShadow: "0 0 12px rgba(109, 40, 217, 0.2)",
  },
  logoText: {
    fontSize: 18,
    fontWeight: 800,
    letterSpacing: -0.5,
  },
  logoTagline: {
    fontSize: 10,
    color: "var(--text-muted)",
    fontWeight: 500,
  },
  navMenu: {
    flex: 1,
    padding: "20px 10px",
    display: "flex",
    flexDirection: "column",
    gap: 4,
    overflowY: "auto",
  },
  navItem: {
    display: "flex",
    alignItems: "center",
    padding: "10px 15px",
    borderRadius: 8,
    border: "none",
    fontSize: 13.5,
    fontWeight: 600,
    cursor: "pointer",
    textAlign: "left",
    position: "relative",
    transition: "color 0.2s ease, background-color 0.2s ease",
  },
  activeIndicator: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 8,
    borderLeft: "4px solid #ffffff",
    zIndex: -1,
  },
  sidebarFooter: {
    padding: "15px 20px",
    borderTop: "1px solid var(--border)",
  },
  demoBanner: {
    background: "rgba(255,255,255,0.02)",
    border: "var(--card-border)",
    borderRadius: 8,
    padding: 10,
  },
  mainContainer: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    position: "relative",
  },
  navbar: {
    height: 64,
    borderBottom: "var(--card-border)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 24px",
    background: "var(--sidebar-bg)",
    zIndex: 5,
  },
  searchContainer: {
    display: "flex",
    alignItems: "center",
    background: "rgba(255,255,255,0.03)",
    border: "var(--card-border)",
    borderRadius: 999,
    padding: "0 14px",
    width: 280,
  },
  searchIcon: {
    color: "var(--text-muted)",
    marginRight: 8,
  },
  searchInput: {
    background: "transparent",
    border: "none",
    outline: "none",
    color: "var(--text-main)",
    fontSize: 13,
    padding: "8px 0",
    width: "100%",
  },
  navbarActions: {
    display: "flex",
    alignItems: "center",
    gap: 15,
  },
  locationSelector: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    background: "rgba(255,255,255,0.03)",
    border: "var(--card-border)",
    padding: "6px 12px",
    borderRadius: 999,
  },
  notifButton: {
    background: "transparent",
    border: "none",
    color: "var(--text-muted)",
    cursor: "pointer",
    padding: 6,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    transition: "background 0.2s",
    ":hover": {
      background: "var(--border)"
    }
  },
  notifBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    background: "#EF4444",
    color: "#fff",
    fontSize: 9,
    fontWeight: "bold",
    borderRadius: "50%",
    padding: "1px 4px",
    border: "2px solid var(--sidebar-bg)",
  },
  popoverMenu: {
    position: "absolute",
    top: "calc(100% + 10px)",
    right: -10,
    width: 280,
    background: "var(--sidebar-bg)",
    border: "var(--card-border)",
    boxShadow: "var(--shadow-lg)",
    borderRadius: 8,
    zIndex: 100,
    overflow: "hidden",
  },
  popoverHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 15px",
    borderBottom: "1px solid var(--border)",
  },
  clearNotifBtn: {
    background: "transparent",
    border: "none",
    fontSize: 11,
    color: "var(--primary-light)",
    cursor: "pointer",
  },
  popoverList: {
    maxHeight: 250,
    overflowY: "auto",
  },
  popoverItem: {
    padding: "10px 15px",
    borderBottom: "1px solid var(--border)",
  },
  themeToggle: {
    background: "transparent",
    border: "none",
    color: "var(--text-muted)",
    cursor: "pointer",
    padding: 6,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  profileAvatar: {
    width: 32,
    height: 32,
    borderRadius: "50%",
    background: "var(--primary)",
    color: "#fff",
    fontSize: 13,
    fontWeight: "bold",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "2px solid #ffffff",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
    cursor: "pointer",
  },
  contentBody: {
    flex: 1,
    padding: 24,
    overflowY: "hidden",
  },
  tabGrid: {
    display: "flex",
    flexDirection: "column",
    gap: 20,
  },
  heroSection: {
    background: "linear-gradient(135deg, rgba(30, 41, 59, 0.4) 0%, rgba(15, 23, 42, 0.45) 100%)",
    border: "var(--card-border)",
    borderRadius: 16,
    padding: "30px 40px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 240,
    boxShadow: "var(--shadow-md)",
  },
  heroTitle: {
    fontSize: 42,
    fontWeight: 800,
    lineHeight: 1.1,
    marginBottom: 10,
  },
  heroText: {
    fontSize: 14.5,
    color: "var(--text-muted)",
    marginBottom: 20,
    lineHeight: 1.5,
  },
  heroBtnPrimary: {
    background: "var(--primary)",
    color: "#fff",
    border: "none",
    padding: "10px 20px",
    borderRadius: 8,
    fontWeight: 600,
    cursor: "pointer",
    fontSize: 13.5,
    transition: "background-color 0.2s",
  },
  heroBtnSecondary: {
    background: "rgba(255,255,255,0.05)",
    border: "var(--card-border)",
    color: "var(--text-main)",
    padding: "10px 20px",
    borderRadius: 8,
    fontWeight: 600,
    cursor: "pointer",
    fontSize: 13.5,
  },
  heroIllustration: {
    fontSize: 72,
    opacity: 0.85,
    userSelect: "none",
  },
  metricsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(5, 1fr)",
    gap: 15,
  },
  metricCard: {
    background: "var(--card-bg)",
    backdropFilter: "blur(10px)",
    border: "var(--card-border)",
    borderRadius: 12,
    padding: 15,
    boxShadow: "var(--shadow-sm)",
  },
  dashboardSplit: {
    display: "flex",
    gap: 20,
  },
  saasCard: {
    background: "var(--card-bg)",
    backdropFilter: "blur(10px)",
    border: "var(--card-border)",
    borderRadius: 16,
    padding: 20,
    boxShadow: "var(--shadow-md)",
    height: "100%",
  },
  linkText: {
    background: "none",
    border: "none",
    color: "var(--primary-light)",
    fontSize: 12.5,
    fontWeight: 600,
    cursor: "pointer",
  },
  reportRow: {
    display: "flex",
    alignItems: "center",
    gap: 15,
    padding: "12px 0",
  },
  categoryTag: {
    fontSize: 9.5,
    fontWeight: "bold",
    padding: "3px 8px",
    borderRadius: 4,
    textTransform: "uppercase",
    minWidth: 90,
    textAlign: "center",
  },
  miniVoteBtn: {
    background: "rgba(255,255,255,0.02)",
    border: "var(--card-border)",
    color: "var(--text-main)",
    padding: "4px 8px",
    borderRadius: 6,
    fontSize: 11,
    fontWeight: "bold",
    cursor: "pointer",
  },
  trackBtn: {
    background: "var(--primary)",
    color: "#fff",
    border: "none",
    padding: "4px 10px",
    borderRadius: 6,
    fontSize: 11,
    fontWeight: "bold",
    cursor: "pointer",
  },
  announcementRow: {
    padding: "10px 0",
  },
  quickActionButton: {
    background: "rgba(255,255,255,0.02)",
    border: "var(--card-border)",
    color: "var(--text-main)",
    padding: 12,
    borderRadius: 8,
    fontSize: 12.5,
    fontWeight: "bold",
    cursor: "pointer",
    textAlign: "center",
    transition: "background 0.2s",
    ":hover": {
      background: "rgba(255,255,255,0.05)"
    }
  },
  inputLabel: {
    display: "block",
    fontSize: 12,
    fontWeight: 600,
    color: "var(--text-muted)",
    marginBottom: 6,
    textTransform: "uppercase",
  },
  formInput: {
    width: "100%",
    background: "rgba(255,255,255,0.02)",
    border: "var(--card-border)",
    borderRadius: 8,
    color: "var(--text-main)",
    padding: 10,
    fontSize: 13,
    outline: "none",
  },
  formTextarea: {
    width: "100%",
    background: "rgba(255,255,255,0.02)",
    border: "var(--card-border)",
    borderRadius: 8,
    color: "var(--text-main)",
    padding: 10,
    fontSize: 13,
    minHeight: 90,
    outline: "none",
    resize: "none",
  },
  imageDropzone: {
    border: "2px dashed var(--border)",
    borderRadius: 8,
    padding: "20px 10px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  imagePreview: {
    maxWidth: "100%",
    maxHeight: 120,
    borderRadius: 4,
  },
  primaryButton: {
    background: "var(--primary)",
    color: "#fff",
    border: "none",
    padding: 12,
    borderRadius: 8,
    fontSize: 13,
    fontWeight: "bold",
    cursor: "pointer",
    textAlign: "center",
    width: "100%",
  },
  secondaryButton: {
    background: "rgba(255,255,255,0.05)",
    border: "var(--card-border)",
    color: "var(--text-main)",
    padding: 12,
    borderRadius: 8,
    fontSize: 13,
    fontWeight: "bold",
    cursor: "pointer",
    textAlign: "center",
    width: "100%",
  },
  skeletonCard: {
    background: "rgba(255,255,255,0.02)",
    border: "2px dashed var(--border)",
    borderRadius: 12,
    padding: 25,
    height: 180,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
  issuesGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: 15,
  },
  issueGridCard: {
    background: "var(--card-bg)",
    border: "var(--card-border)",
    borderRadius: 12,
    padding: 15,
  },
  mapContainer: {
    width: "100%",
    borderRadius: 8,
    overflow: "hidden",
  },
  mapPinRow: {
    background: "rgba(255,255,255,0.02)",
    border: "var(--card-border)",
    borderRadius: 8,
    padding: "8px 12px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    cursor: "pointer",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  tableHeaderRow: {
    borderBottom: "1px solid var(--border)",
  },
  tableCellHead: {
    textAlign: "left",
    padding: 10,
    fontSize: 12,
    color: "var(--text-muted)",
    textTransform: "uppercase",
  },
  tableRow: {
    borderBottom: "1px solid var(--border)",
  },
  tableCell: {
    padding: 12,
    fontSize: 13,
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0, 0, 0, 0.65)",
    backdropFilter: "blur(4px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
    padding: 20,
  },
  detailsModal: {
    background: "var(--background)",
    border: "var(--card-border)",
    borderRadius: 16,
    width: "100%",
    maxWidth: 750,
    boxShadow: "var(--shadow-lg)",
    overflow: "hidden",
  },
  modalHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "15px 20px",
    background: "var(--sidebar-bg)",
    borderBottom: "1px solid var(--border)",
  },
  closeModalBtn: {
    background: "transparent",
    border: "none",
    color: "var(--text-muted)",
    cursor: "pointer",
  },
  modalBody: {
    padding: 24,
    maxHeight: "75vh",
    overflowY: "auto",
  },
  timelineRow: {
    display: "flex",
    justifyContent: "space-between",
    position: "relative",
    padding: "0 10px",
  },
  timelineStep: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    flex: 1,
    position: "relative",
  },
  timelinePoint: {
    width: 24,
    height: 24,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  subHeading: {
    fontSize: 13.5,
    textTransform: "uppercase",
    color: "var(--text-muted)",
    borderBottom: "1px solid var(--border)",
    paddingBottom: 6,
    marginBottom: 10,
  },
  paramGrid: {
    display: "grid",
    gap: 8,
    fontSize: 13,
  },
  paramRow: {
    display: "flex",
    justifyContent: "space-between",
    borderBottom: "1px solid rgba(255,255,255,0.02)",
    paddingBottom: 4,
  },
  infoCard: {
    background: "rgba(255,255,255,0.02)",
    border: "var(--card-border)",
    borderRadius: 8,
    padding: 15,
    display: "grid",
    gap: 12,
  },
  infoCardRow: {
    fontSize: 12.5,
    lineHeight: 1.4,
  },
  voteBtn: {
    flex: 1,
    background: "var(--primary-glow)",
    color: "var(--primary-light)",
    border: "1px solid rgba(109, 40, 217, 0.2)",
    padding: "8px 16px",
    borderRadius: 8,
    fontSize: 12.5,
    fontWeight: "bold",
    cursor: "pointer",
  },
};
