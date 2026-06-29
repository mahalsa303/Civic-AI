"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useRouter, usePathname } from "next/navigation";
import "leaflet/dist/leaflet.css";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Home, 
  PlusCircle, 
  Map as MapIcon, 
  BarChart2, 
  Award, 
  Bell, 
  AlertTriangle, 
  Settings as SettingsIcon, 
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
  Info,
  Shield,
  Briefcase,
  Users,
  LogOut,
  Plus,
  Send,
  Building,
  CheckCircle2,
  Lock,
  ArrowRight,
  Printer,
  ChevronDown,
  ChevronUp
} from "lucide-react";

// shadcn UI Imports
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// Dashboard Layout components
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Dock, DockIcon } from "@/components/ui/dock";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Local Seed data
import { 
  generateDemoIssues, 
  DEFAULT_ANNOUNCEMENTS, 
  DEFAULT_NOTIFICATIONS, 
  MOCK_REPUTATION_LEADERBOARD,
  CATEGORIES_POOL,
  Issue,
  Announcement,
  Notification,
  Contributor
} from "../data";

import { StaticPixelGrid } from "@/components/ui/static-pixel-grid";
import { CanvasText } from "@/components/ui/canvas-text";

// Canvas Text Footer Component
function CanvasTextFooter() {
  return (
    <div className="flex flex-col items-center justify-center py-6 gap-4">
      <h2 className="group relative mx-auto text-center text-3xl font-black tracking-tight text-neutral-700 sm:text-4xl md:text-5xl dark:text-neutral-700">
        Civic intelligence at{" "}
        <CanvasText
          text="City Scale"
          backgroundClassName="bg-zinc-950"
          colors={[
            "rgba(99, 102, 241, 1)",
            "rgba(139, 92, 246, 0.9)",
            "rgba(168, 85, 247, 0.8)",
            "rgba(217, 70, 239, 0.7)",
            "rgba(236, 72, 153, 0.6)",
            "rgba(239, 68, 68, 0.5)",
            "rgba(249, 115, 22, 0.4)",
            "rgba(234, 179, 8, 0.3)",
            "rgba(34, 197, 94, 0.2)",
            "rgba(6, 182, 212, 0.1)",
          ]}
          lineGap={4}
          animationDuration={20}
        />
      </h2>
      <p className="text-xs text-zinc-600 font-mono tracking-widest uppercase">
        CivicAI · Built on Gemini · Powered by Community
      </p>
    </div>
  );
}

export default function CivicApp() {

  // --- NAVIGATION / DISPLAY STATE ---
  const [currentView, setCurrentView] = useState<"landing" | "login" | "app">("landing");
  const [loginMode, setLoginMode] = useState<"demo" | "live">("demo");

  // --- LEAFLET DYNAMIC LOADING STATES ---
  const [leafletLoaded, setLeafletLoaded] = useState<boolean>(false);
  const [LInstance, setLInstance] = useState<any>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  // --- AUTH & RBAC STATE ---
  const [userRole, setUserRole] = useState<"citizen" | "operator" | "director" | "admin" | null>(null);
  const [currentUser, setCurrentUser] = useState<{ name: string; points?: number } | null>(null);
  const [selectedRole, setSelectedRole] = useState<"citizen" | "operator" | "director" | "admin">("citizen");

  // --- LIVE DB CUSTOM SIGN UP STATE ---
  const [authStage, setAuthStage] = useState<"signin" | "signup">("signin");
  const [signupName, setSignupName] = useState<string>("");
  const [signupEmail, setSignupEmail] = useState<string>("");
  const [signupPassword, setSignupPassword] = useState<string>("");
  const [signupRole, setSignupRole] = useState<"citizen" | "operator" | "director" | "admin">("citizen");
  
  const [signinEmail, setSigninEmail] = useState<string>("");
  const [signinPassword, setSigninPassword] = useState<string>("");
  const [registeredUsers, setRegisteredUsers] = useState<{name: string, email: string, password: string, role: string}[]>([]);

  // Next.js Navigation Hooks
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();

  // --- GENERAL STATE SYSTEM ---
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [severityFilter, setSeverityFilter] = useState<string>("All");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");

  // Local Database States
  const [issues, setIssues] = useState<Issue[]>([]);
  const [leaderboard, setLeaderboard] = useState<Contributor[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  // Interactive Modals & Workflow States
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [pendingIssue, setPendingIssue] = useState<Issue | null>(null);
  const [duplicateIssue, setDuplicateIssue] = useState<Issue | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Form Fields for Citizen Reporting
  const [formDesc, setFormDesc] = useState<string>("");
  const [formLat, setFormLat] = useState<number>(16.435);
  const [formLon, setFormLon] = useState<number>(81.521);
  const [formImagePreview, setFormImagePreview] = useState<string | null>(null);

  // Form Fields for Director's Announcement Creator
  const [newAnnTitle, setNewAnnTitle] = useState<string>("");
  const [newAnnDesc, setNewAnnDesc] = useState<string>("");
  const [newAnnCategory, setNewAnnCategory] = useState<string>("Community");
  const [newAnnBadge, setNewAnnBadge] = useState<string>("New");

  // Operator Action & Decision Inputs
  const [operatorFeedback, setOperatorFeedback] = useState<string>("");
  const [issueFeedbackLog, setIssueFeedbackLog] = useState<{ [docId: string]: { status: string; comment: string; date: string }[] }>({});

  // Sync Database based on Demo Mode
  useEffect(() => {
    if (demoMode) {
      setIssues(generateDemoIssues());
      setLeaderboard(MOCK_REPUTATION_LEADERBOARD);
      setNotifications(DEFAULT_NOTIFICATIONS);
      setAnnouncements(DEFAULT_ANNOUNCEMENTS);
    } else {
      setIssues([]);
      setLeaderboard([]);
      setNotifications([]);
      setAnnouncements([]);
    }
  }, [demoMode]);

  // Sync User stats in leaderboard when points change
  useEffect(() => {
    if (userRole === "citizen" && currentUser) {
      const match = leaderboard.find(u => u.name.toLowerCase() === currentUser.name.toLowerCase());
      if (match) {
        setCurrentUser(prev => prev ? { ...prev, points: match.points } : null);
      }
    }
  }, [leaderboard, userRole]);

  // Session Persistence on Client Mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const persistedRole = sessionStorage.getItem("civic_role");
      const persistedUser = sessionStorage.getItem("civic_user");
      const persistedMode = sessionStorage.getItem("civic_login_mode");

      if (persistedRole && persistedUser) {
        setUserRole(persistedRole as any);
        setCurrentUser(JSON.parse(persistedUser));
        if (persistedMode) {
          setLoginMode(persistedMode as any);
          setDemoMode(persistedMode === "demo");
        }
        setCurrentView("app");
      }
    }
  }, []);

  // Synchronize initial URL path on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const path = window.location.pathname;
      const parts = path.split("/").filter(Boolean);
      const tabName = parts[0];
      const validTabs = ["dashboard", "report", "my-reports", "map", "analytics", "leaderboard", "announcements", "settings", "help"];
      
      if (tabName && validTabs.includes(tabName)) {
        setActiveTab(tabName);
      }
    }
  }, []);

  // Tab routing redirect trigger (Changes URL without triggering NextJS page unmount)
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      window.history.pushState(null, "", "/" + tab);
    }
  };

  // Login handler
  const handleLogin = (role: "citizen" | "operator" | "director" | "admin") => {
    setUserRole(role);
    let userObj: { name: string; points?: number } = { name: "" };
    if (role === "citizen") {
      userObj = { name: "Ananya Sen", points: 125 };
    } else if (role === "operator") {
      userObj = { name: "Operator Ravi" };
    } else if (role === "director") {
      userObj = { name: "Director Sandeep" };
    } else {
      userObj = { name: "Admin Prasad" };
    }
    
    setCurrentUser(userObj);
    setDemoMode(loginMode === "demo");
    setCurrentView("app");

    if (typeof window !== "undefined") {
      sessionStorage.setItem("civic_role", role);
      sessionStorage.setItem("civic_user", JSON.stringify(userObj));
      sessionStorage.setItem("civic_login_mode", loginMode);

      // Determine correct tab and update URL without unmounting/resetting state
      const path = window.location.pathname;
      const parts = path.split("/").filter(Boolean);
      const nextTab = parts[0] || "dashboard";
      const validTabs = ["dashboard", "report", "my-reports", "map", "analytics", "leaderboard", "announcements", "settings", "help"];
      const targetTab = validTabs.includes(nextTab) ? nextTab : "dashboard";
      
      setActiveTab(targetTab);
      window.history.replaceState(null, "", "/" + targetTab);
    } else {
      setActiveTab("dashboard");
    }
  };

  // Live DB Registration Handler
  const handleRegister = (name: string, email: string, role: "citizen" | "operator" | "director" | "admin") => {
    if (!name.trim() || !email.trim()) {
      alert("Name and email are required for live registration.");
      return;
    }
    
    setUserRole(role);
    const userObj = { name: name.trim(), points: role === "citizen" ? 0 : undefined };
    setCurrentUser(userObj);
    
    setDemoMode(false);
    setLoginMode("live");
    setCurrentView("app");

    if (role === "citizen") {
      setLeaderboard(prev => [
        ...prev,
        { name: name.trim(), points: 0, verified_reports: 0, resolved_reports: 0, bad_reports: 0 }
      ]);
    }

    if (typeof window !== "undefined") {
      sessionStorage.setItem("civic_role", role);
      sessionStorage.setItem("civic_user", JSON.stringify(userObj));
      sessionStorage.setItem("civic_login_mode", "live");
      
      window.history.replaceState(null, "", "/dashboard");
    }

    setActiveTab("dashboard");
    setAuthStage("signin");
  };

  // Logout handler
  const handleLogout = () => {
    setUserRole(null);
    setCurrentUser(null);
    setCurrentView("landing");
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("civic_role");
      sessionStorage.removeItem("civic_user");
      sessionStorage.removeItem("civic_login_mode");
      
      window.history.replaceState(null, "", "/");
    }
  };

  // Coordinate Distance Calculation (flat-earth projection, accurate for local check)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const latDist = (lat1 - lat2) * 111139.0;
    const avgLatRad = ((lat1 + lat2) / 2.0) * (Math.PI / 180.0);
    const lonDist = (lon1 - lon2) * 111139.0 * Math.cos(avgLatRad);
    return Math.sqrt(latDist * latDist + lonDist * lonDist);
  };

  // Vote Issue Action
  const handleVote = (id: string, type: "up" | "down" = "up") => {
    if (userRole !== "citizen" && userRole !== "admin") {
      alert("Only Citizens and Super Admins are authorized to verify or upvote community reports.");
      return;
    }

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

          if (ptsDelta > 0 && issue.reporter !== "Anonymous") {
            adjustUserPoints(issue.reporter, ptsDelta, "verified_reports");
          }

          if (isVerifiedUpgrade) {
            const newNotif: Notification = {
              id: Date.now(),
              title: "Issue Verified By Community",
              message: `"${issue.category}" reported by ${issue.reporter} reached 5 verifications. Status upgraded to Verified.`,
              timestamp: "Just now",
              type: "success"
            };
            setNotifications(prev => [newNotif, ...prev]);
          }

          return { ...issue, upvotes, downvotes, verification_score: score, status };
        }
        return issue;
      });
    });
  };

  // Advance Lifecycle Status (Operator / Super Admin Action with Comments)
  const handleAdvanceStatus = (id: string, nextStatus: "In Progress" | "Resolved" | "Rejected") => {
    if (userRole !== "operator" && userRole !== "admin") {
      alert("Unauthorized Access. Only Municipal Operators and Super Admins can update lifecycle stages.");
      return;
    }

    if (!operatorFeedback.trim()) {
      alert("Please provide an operational feedback/explanation comment to document this status transition.");
      return;
    }

    const logEntry = {
      status: nextStatus,
      comment: operatorFeedback.trim(),
      date: new Date().toLocaleDateString()
    };

    setIssueFeedbackLog(prev => ({
      ...prev,
      [id]: [logEntry, ...(prev[id] || [])]
    }));

    setIssues(prevIssues => {
      return prevIssues.map(issue => {
        if (issue.doc_id === id) {
          let ptsDelta = 0;
          let field: "verified_reports" | "resolved_reports" | "bad_reports" | null = null;

          if (nextStatus === "Resolved") {
            ptsDelta = 20;
            field = "resolved_reports";
          } else if (nextStatus === "Rejected") {
            ptsDelta = -10;
            field = "bad_reports";
          }

          if (ptsDelta !== 0 && issue.reporter !== "Anonymous") {
            adjustUserPoints(issue.reporter, ptsDelta, field);
          }

          // Trigger System Notification
          const newNotif: Notification = {
            id: Date.now(),
            title: `Issue ${nextStatus}`,
            message: `"${issue.category}" reported by ${issue.reporter} was updated to ${nextStatus} by ${currentUser?.name}.`,
            timestamp: "Just now",
            type: nextStatus === "Resolved" ? "success" : "info"
          };
          setNotifications(prev => [newNotif, ...prev]);

          return { ...issue, status: nextStatus };
        }
        return issue;
      });
    });

    setOperatorFeedback("");
    setSelectedIssue(prev => prev ? { ...prev, status: nextStatus } : null);
  };

  // Adjust Leaderboard Points
  const adjustUserPoints = (name: string, delta: number, field: "verified_reports" | "resolved_reports" | "bad_reports" | null = null) => {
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

  // Simple keywords parser to simulate Gemini API outputs
  const analyzeIssueText = (text: string) => {
    const textLower = text.toLowerCase();
    let match = CATEGORIES_POOL[0]; // Road Damage default
    
    if (textLower.includes("water") || textLower.includes("leak") || textLower.includes("pipe") || textLower.includes("leakage") || textLower.includes("burst")) {
      match = CATEGORIES_POOL[2];
    } else if (textLower.includes("light") || textLower.includes("lamp") || textLower.includes("dark") || textLower.includes("bulb") || textLower.includes("flicker")) {
      match = CATEGORIES_POOL[1];
    } else if (textLower.includes("garbage") || textLower.includes("waste") || textLower.includes("trash") || textLower.includes("refuse") || textLower.includes("bin")) {
      match = CATEGORIES_POOL[3];
    } else if (textLower.includes("manhole") || textLower.includes("junction") || textLower.includes("drain") || textLower.includes("sewage")) {
      match = CATEGORIES_POOL[4];
      if (textLower.includes("sewage") || textLower.includes("odor") || textLower.includes("smell")) {
        match = CATEGORIES_POOL[6];
      }
    } else if (textLower.includes("tree") || textLower.includes("park") || textLower.includes("sidewalk") || textLower.includes("green")) {
      match = CATEGORIES_POOL[5];
    } else if (textLower.includes("pothole") || textLower.includes("road") || textLower.includes("crack") || textLower.includes("tarmac")) {
      match = CATEGORIES_POOL[0];
    }

    return {
      category: match.category,
      severity: match.severity,
      priority_score: match.priority,
      department: match.department,
      impact: `A community ${match.desc.toLowerCase()} reported in SVEC locality, affecting visibility and flow.`,
      suggested_action: `Alert nearest municipal crew to resolve this ${match.category.toLowerCase()} issue.`,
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

  // Submit Issue form (Citizen / Super Admin)
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (userRole !== "citizen" && userRole !== "admin") {
      alert("Unauthorized Access. Only Citizens and Super Admins can file new reports.");
      return;
    }

    if (!formDesc.trim()) {
      alert("Please enter a text description to describe the issue.");
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const aiResult = analyzeIssueText(formDesc);
      
      const newIssue: Issue = {
        ...aiResult,
        doc_id: `user_doc_${Date.now()}`,
        status: "Open",
        upvotes: 0,
        downvotes: 0,
        verification_score: 0,
        latitude: Number(formLat),
        longitude: Number(formLon),
        reporter: currentUser?.name || "Anonymous",
        created_at: new Date().toISOString(),
        image_url: formImagePreview
      };

      // Check Duplicates
      let duplicate: Issue | null = null;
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
    }, 1200);
  };

  const finalizeIssueSubmission = (issue: Issue) => {
    setIssues(prev => [issue, ...prev]);
    
    // Add Points to reporter
    if (issue.reporter !== "Anonymous") {
      adjustUserPoints(issue.reporter, 5);
    }

    // Trigger Notification
    const newNotif: Notification = {
      id: Date.now(),
      title: "New Report Submitted",
      message: `"${issue.category}" successfully logged by ${issue.reporter}. Proximity verification passed.`,
      timestamp: "Just now",
      type: "info"
    };
    setNotifications(prev => [newNotif, ...prev]);

    // Reset Form
    setFormDesc("");
    setFormImagePreview(null);
    setFormLat(16.435);
    setFormLon(81.521);

    // Switch Tab
    setActiveTab("dashboard");
  };

  // Create Announcement (Director / Super Admin)
  const handleCreateAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (userRole !== "director" && userRole !== "admin") {
      alert("Unauthorized Access. Only Department Heads and Super Admins can create bulletins.");
      return;
    }

    if (!newAnnTitle.trim() || !newAnnDesc.trim()) {
      alert("Please fill in both title and description.");
      return;
    }

    const newAnn: Announcement = {
      title: newAnnTitle,
      date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      category: newAnnCategory,
      desc: newAnnDesc,
      badge: newAnnBadge,
      img: "https://images.unsplash.com/photo-1542362567-b07eac79094d?w=80&h=80&fit=crop",
      bg: "rgba(255, 255, 255, 0.1)",
      color: "#ffffff"
    };

    setAnnouncements(prev => [newAnn, ...prev]);
    
    // Add notification
    const newNotif: Notification = {
      id: Date.now(),
      title: "New Announcement Published",
      message: `Announcement published: "${newAnnTitle}" on the bulletin board.`,
      timestamp: "Just now",
      type: "info"
    };
    setNotifications(prev => [newNotif, ...prev]);

    setNewAnnTitle("");
    setNewAnnDesc("");
    setActiveTab("announcements");
  };

  // Image Upload handler simulation
  const handleImageChangeMock = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // PDF Exporter Trigger
  const handleExportPDF = () => {
    if (typeof window !== "undefined") {
      window.print();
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

  const uniqueCategories = useMemo(() => {
    const cats = issues.map(i => i.category);
    return Array.from(new Set(cats));
  }, [issues]);

  const metrics = useMemo(() => {
    const total = issues.length;
    const open = issues.filter(i => i.status === "Open").length;
    const verified = issues.filter(i => i.status === "Verified").length;
    const progress = issues.filter(i => i.status === "In Progress").length;
    const resolved = issues.filter(i => i.status === "Resolved").length;

    const activeHigh = issues.filter(i => i.severity === "High" && i.status !== "Resolved" && i.status !== "Rejected").length;
    const activeMedium = issues.filter(i => i.severity === "Medium" && i.status !== "Resolved" && i.status !== "Rejected").length;
    const healthVal = Math.max(0, 100 - (activeHigh * 5 + activeMedium * 2));

    return { total, open, verified, progress, resolved, healthVal };
  }, [issues]);

  const aiCommandCenterBrief = useMemo(() => {
    if (issues.length === 0) return "AI System Ready. Enable Demo Mode or submit reports to compile local community statistics.";
    const activeIssues = issues.filter(i => i.status !== "Resolved" && i.status !== "Rejected");
    let mainDept = "Public Works";
    const deptMap: { [key: string]: number } = {};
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

  // Load Leaflet dynamically on client mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      import("leaflet").then((leaflet) => {
        const L = leaflet.default || leaflet;
        setLInstance(L);
        setLeafletLoaded(true);
      });
    }
  }, []);

  // Initialize and update OpenStreetMap on active tab change or issue filter updates
  useEffect(() => {
    if (leafletLoaded && LInstance && activeTab === "map") {
      const timer = setTimeout(() => {
        try {
          const mapContainer = document.getElementById("osm-map");
          if (mapContainer) {
            // Safe cleanup of any leftover leaflet instances on the DOM element or ref
            const container = mapContainer as any;
            if (container._leaflet_id) {
              container._leaflet_id = null;
            }
            if (mapRef.current) {
              try {
                mapRef.current.remove();
              } catch (e) {
                console.warn("Leftover map cleanup warning: ", e);
              }
              mapRef.current = null;
            }

            mapContainer.innerHTML = ""; // Clear container contents

            const map = LInstance.map("osm-map", {
              center: [16.435, 81.521],
              zoom: 15,
              zoomControl: true,
            });
            mapRef.current = map;

            // Monochrome map tile layer (Dark Matter tiles built on OpenStreetMap)
            LInstance.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
              attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
              maxZoom: 20
            }).addTo(map);

            // Add markers for filtered issues
            filteredIssues.forEach((iss) => {
              const pinColor = iss.severity === "High" ? "#ef4444" : iss.severity === "Medium" ? "#f97316" : "#10b981";
              const icon = LInstance.divIcon({
                className: "custom-osm-pin-wrapper",
                html: `<div style="width: 12px; height: 12px; border-radius: 50%; background: ${pinColor}; border: 2px solid #000000; box-shadow: 0 0 6px ${pinColor}; cursor: pointer;"></div>`,
                iconSize: [12, 12],
                iconAnchor: [6, 6]
              });

              const marker = LInstance.marker([iss.latitude, iss.longitude], { icon }).addTo(map);
              marker.bindTooltip(`<b>${iss.category.toUpperCase()}</b><br/>Status: ${iss.status}<br/>Priority Score: ${iss.priority_score}`, {
                direction: 'top',
                className: 'custom-map-tooltip'
              });
              marker.on("click", () => {
                setSelectedIssue(iss);
              });
            });

            // Recalculate dimensions after map has settled in DOM
            setTimeout(() => {
              if (mapRef.current) {
                mapRef.current.invalidateSize();
              }
            }, 100);
          }
        } catch (err) {
          console.error("Leaflet initialization failed: ", err);
        }
      }, 250); // 250ms timeout ensures Framer Motion's 150ms animation is fully finished

      return () => {
        clearTimeout(timer);
        if (mapRef.current) {
          try {
            mapRef.current.remove();
            mapRef.current = null;
          } catch (e) {
            console.error("Failed to remove map instance on cleanup: ", e);
          }
        }
      };
    }
  }, [leafletLoaded, LInstance, activeTab, filteredIssues]);

  // --- RENDER 1. LANDING ENTRANCE VIEW ---
  if (currentView === "landing") {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col justify-between overflow-y-auto">
        {/* Floating Dock Navigation */}
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
          <TooltipProvider>
            <Dock direction="middle" className="bg-black/80 border border-white/15 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.06),inset_0_1px_0_rgba(255,255,255,0.08)] px-3">
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      onKeyDown={(e) => e.key === 'Enter' && window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="flex size-12 items-center justify-center rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                    >
                      <Home size={16} />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent><p>Home</p></TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <a
                      href="#about"
                      className="flex size-12 items-center justify-center rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-all"
                    >
                      <Info size={16} />
                    </a>
                  </TooltipTrigger>
                  <TooltipContent><p>About</p></TooltipContent>
                </Tooltip>
              </DockIcon>
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <a
                      href="#faq"
                      className="flex size-12 items-center justify-center rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-all"
                    >
                      <HelpCircle size={16} />
                    </a>
                  </TooltipTrigger>
                  <TooltipContent><p>FAQ</p></TooltipContent>
                </Tooltip>
              </DockIcon>
              <Separator orientation="vertical" className="h-8 bg-white/10" />
              <DockIcon>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setCurrentView("login")}
                      onKeyDown={(e) => e.key === 'Enter' && setCurrentView("login")}
                      className="flex size-12 items-center justify-center rounded-full bg-white text-black hover:bg-white/90 hover:scale-110 transition-all font-bold text-xs cursor-pointer"
                    >
                      <Lock size={14} />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent><p>Sign In</p></TooltipContent>
                </Tooltip>
              </DockIcon>
            </Dock>
          </TooltipProvider>
        </div>

        {/* Brand watermark top-left */}
        <div className="absolute top-5 left-6 z-50">
          <span className="text-sm font-extrabold tracking-widest text-white uppercase opacity-80">CivicAI</span>
        </div>

          {/* Pixel Grid Hero */}
          <section className="relative w-full h-[92vh] -mt-16 mb-16 overflow-hidden">
            {/* Static pixel grid background */}
            <div className="absolute inset-0">
              <StaticPixelGrid
                imageSrc="/city-hero.jpg"
                gridCols={60}
                gridRows={40}
                maxElevation={50}
                elevationSmoothing={0.05}
                colorMode="image"
                backgroundColor="#030303"
                gapRatio={0.05}
                invertColors={false}
                darken={0.55}
                borderColor="#ffffff"
                borderOpacity={0.06}
                animateWave={true}
                className="w-full h-full"
              />
            </div>
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70 pointer-events-none" />
            {/* Hero content */}
            <div className="relative z-10 flex h-full flex-col items-center justify-center px-4">
              <div className="max-w-4xl text-center">
                {/* Badge */}
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-white/70 backdrop-blur-sm">
                  Powered by Gemini AI &rarr;
                </div>
                {/* Title */}
                <h1 className="mb-6 text-4xl font-black tracking-tight text-white uppercase sm:text-6xl md:text-7xl leading-tight">
                  Civic Sense Integrity System
                </h1>
                {/* Description */}
                <p className="mx-auto mb-10 max-w-2xl text-sm text-white/60 sm:text-base leading-relaxed">
                  Empowering the SVEC community with AI-supported infrastructure integrity reporting. Real-time Gemini parsing checks classifications, alerts municipal crews, routes workloads, and flags duplicate location reports.
                </p>
                {/* Buttons */}
                <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                  <button
                    onClick={() => setCurrentView("login")}
                    className="group relative inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-8 text-sm font-black uppercase tracking-wider text-black transition-all hover:bg-white/90 hover:scale-105"
                  >
                    Access Dashboard
                    <svg className="h-4 w-4 transition-transform group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </button>
                  <a
                    href="#about"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-8 text-sm font-medium text-white backdrop-blur-sm transition-all hover:bg-white/10 hover:border-white/30"
                  >
                    Learn More
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* About + FAQ Content */}
          <main className="flex-1 max-w-6xl mx-auto px-6 pb-16 flex flex-col items-center w-full">
          {/* About Section */}
          <section id="about" className="w-full pt-16 mb-16">
            <h2 className="text-lg font-black uppercase tracking-wider text-center text-white mb-10 font-heading">
              Why We Are Developing CivicAI
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1 */}
              <div className="group relative rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-7 flex flex-col gap-4 h-56 shadow-[0_0_40px_rgba(99,102,241,0.08)] hover:shadow-[0_0_60px_rgba(99,102,241,0.18)] hover:border-white/20 transition-all duration-500">
                <div className="w-9 h-9 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                  <svg className="w-4 h-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                </div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Structured Gemini Ingestion</h3>
                <p className="text-zinc-400 text-xs leading-relaxed">
                  Natural language filings are structured automatically, extracting severity metrics, category tags, and estimating cost parameters.
                </p>
              </div>

              {/* Card 2 */}
              <div className="group relative rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-7 flex flex-col gap-4 h-56 shadow-[0_0_40px_rgba(139,92,246,0.08)] hover:shadow-[0_0_60px_rgba(139,92,246,0.18)] hover:border-white/20 transition-all duration-500">
                <div className="w-9 h-9 rounded-2xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center">
                  <svg className="w-4 h-4 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4" /></svg>
                </div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Geospatial Duplication Check</h3>
                <p className="text-zinc-400 text-xs leading-relaxed">
                  An intelligence matrix screens coords within 100 meters. Overlapping tickets trigger warnings, preventing backlog pollution.
                </p>
              </div>

              {/* Card 3 */}
              <div className="group relative rounded-3xl border border-white/10 bg-white/5 backdrop-blur-xl p-7 flex flex-col gap-4 h-56 shadow-[0_0_40px_rgba(236,72,153,0.08)] hover:shadow-[0_0_60px_rgba(236,72,153,0.18)] hover:border-white/20 transition-all duration-500">
                <div className="w-9 h-9 rounded-2xl bg-pink-500/20 border border-pink-400/30 flex items-center justify-center">
                  <svg className="w-4 h-4 text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                </div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Accountable Workflows</h3>
                <p className="text-zinc-400 text-xs leading-relaxed">
                  Explainable AI (XAI) details why a case is routed. Municipal operators sign off with decision comments for every stage change.
                </p>
              </div>
            </div>
          </section>

          {/* Frequently Asked Questions */}
          <section id="faq" className="w-full pt-16 max-w-4xl mx-auto mb-8">
            <h2 className="text-lg font-black uppercase tracking-wider text-center text-white mb-10 font-heading">
              Frequently Asked Questions
            </h2>
            <div className="flex flex-col gap-4">
              {[
                {
                  q: "What is Civic Sense?",
                  a: "Civic Sense is the philosophy of collective responsibility. By enabling local residents to easily tag potholes, faulty lighting, or water issues, we match community complaints with active public service dispatches."
                },
                {
                  q: "What is the difference between Demo and Live Mode?",
                  a: "Demo Mode pre-populates 35 reports mapped across SVEC sectors for sandboxed trials. Live Mode runs a clean database context governed by the Super Admin, tracking live operations."
                },
                {
                  q: "How does Gemini Ingestion verify duplicates?",
                  a: "The API runs flat-earth proximity logic on coordinate inputs. If a same-category issue resides within 100 meters, the citizen is requested to verify the active ticket instead of filing a duplicate."
                },
                {
                  q: "Who oversees the entire network?",
                  a: "The Super Admin holds master privileges to review backlogs, toggle database modes, inspect analytics charts, and approve cost scopes."
                }
              ].map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl px-6 py-5 flex flex-col gap-2 shadow-[0_0_30px_rgba(255,255,255,0.03)] hover:bg-white/8 hover:border-white/20 transition-all duration-300"
                >
                  <h4 className="text-xs font-bold text-white/90 uppercase tracking-wide">{faq.q}</h4>
                  <p className="text-zinc-400 text-xs leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="py-12 border-t border-zinc-900 bg-black flex items-center justify-center">
          <CanvasTextFooter />
        </footer>
      </div>
    );
  }

  // --- RENDER 2. LOGIN SELECTION VIEW (shadcn Login-02 style with assets) ---
  if (currentView === "login") {
    // Map emails based on selected role
    const prefilledEmails = {
      citizen: "ananya.sen@civicai.gov",
      operator: "operator.ravi@civicai.gov",
      director: "director.sandeep@civicai.gov",
      admin: "admin.prasad@civicai.gov"
    };

    return (
      <div className="grid min-h-screen lg:grid-cols-2 bg-black text-white font-mono">
        {/* Left Column: Form & Inputs */}
        <div className="flex flex-col justify-between p-6 md:p-10 relative">
          
          {/* Header & Back Action */}
          <div className="flex items-center justify-between">
            <button 
              onClick={() => {
                setCurrentView("landing");
                setAuthStage("signin");
              }} 
              className="text-zinc-500 hover:text-white flex items-center gap-1.5 text-xs font-bold transition-all"
            >
              &larr; BACK TO HOME
            </button>
            <div className="flex items-center gap-2">
              <div className="flex size-6 items-center justify-center bg-white text-black font-extrabold text-[11px]">
                CA
              </div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-white">CivicAI</span>
            </div>
          </div>

          {/* Form Content */}
          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-sm space-y-6">
              
              {authStage === "signin" ? (
                // SIGN IN VIEW
                <div className="space-y-6">
                  <div className="text-center space-y-1">
                    <h1 className="text-xl font-black uppercase tracking-wider text-white">Sign In to Dashboard</h1>
                    <p className="text-xs text-zinc-500 leading-relaxed font-sans">
                      Select database environment and choose an operational profile role.
                    </p>
                  </div>

                  {/* Environment Toggle */}
                  <div className="flex bg-zinc-950 border border-white/10 p-1 rounded-2xl">
                    <button
                      type="button"
                      onClick={() => setLoginMode("demo")}
                      className={`flex-1 text-center py-1.5 text-[10px] font-bold tracking-wider uppercase transition-all ${
                        loginMode === "demo" ? "bg-white text-black" : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      Demo Sandbox
                    </button>
                    <button
                      type="button"
                      onClick={() => setLoginMode("live")}
                      className={`flex-1 text-center py-1.5 text-[10px] font-bold tracking-wider uppercase transition-all ${
                        loginMode === "live" ? "bg-white text-black" : "text-zinc-500 hover:text-white"
                      }`}
                    >
                      Live Database
                    </button>
                  </div>

                  {/* Role Select Grid */}
                  <div className="space-y-2">
                    <label className="text-[9.5px] font-black text-zinc-500 uppercase tracking-widest block">
                      Select Role Profile
                    </label>
                    <div className="grid grid-cols-2 gap-2 text-center">
                      {[
                        { role: "citizen", label: "Citizen" },
                        { role: "operator", label: "Operator" },
                        { role: "director", label: "Director" },
                        { role: "admin", label: "Admin" }
                      ].map((item) => {
                        const active = selectedRole === item.role;
                        return (
                          <button
                            key={item.role}
                            type="button"
                            onClick={() => setSelectedRole(item.role as any)}
                            className={`py-2 text-[10px] uppercase font-bold border transition-all rounded-full ${
                              active 
                                ? "bg-white border-white text-black" 
                                : "bg-black border-white/10 text-zinc-500 hover:text-white hover:border-white/30"
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Login fields */}
                  <div className="space-y-4">
                    <div className="grid gap-1">
                      <label className="text-[9.5px] font-black text-zinc-500 uppercase tracking-widest">
                        Email Address
                      </label>
                      <Input 
                        type="email" 
                        value={prefilledEmails[selectedRole]} 
                        disabled 
                        className="bg-zinc-950/40 border-white/10 text-zinc-300 text-xs font-mono select-none rounded-xl" 
                      />
                    </div>
                    <div className="grid gap-1">
                      <div className="flex justify-between items-center">
                        <label className="text-[9.5px] font-black text-zinc-500 uppercase tracking-widest">
                          Password
                        </label>
                        <a href="#" className="text-[10px] text-zinc-500 hover:text-white underline">
                          Forgot?
                        </a>
                      </div>
                      <Input 
                        type="password" 
                        value="••••••••" 
                        disabled 
                        className="bg-zinc-950/40 border-white/10 text-zinc-300 text-xs font-mono select-none rounded-xl" 
                      />
                    </div>
                  </div>

                  {/* Submit trigger */}
                  <Button
                    onClick={() => handleLogin(selectedRole)}
                    className="w-full bg-white text-black hover:bg-zinc-200 text-xs font-bold h-9 uppercase tracking-wider"
                  >
                    Sign In As {selectedRole.toUpperCase()}
                  </Button>

                  {loginMode === "live" && (
                    <div className="text-center font-sans">
                      <p className="text-[11px] text-zinc-500">
                        Don&apos;t have an account?{" "}
                        <button 
                          onClick={() => setAuthStage("signup")} 
                          className="text-white hover:underline font-bold"
                        >
                          Sign up
                        </button>
                      </p>
                    </div>
                  )}

                  <div className="text-center font-sans pt-2">
                    <span className="text-[9.5px] text-zinc-600 block">
                      Pre-filled credentials are local profile identities.
                    </span>
                  </div>
                </div>
              ) : (
                // SIGN UP VIEW (LIVE DB ONLY)
                <div className="space-y-6">
                  <div className="text-center space-y-1">
                    <h1 className="text-xl font-black uppercase tracking-wider text-white">Create Live Account</h1>
                    <p className="text-xs text-zinc-500 leading-relaxed font-sans">
                      Register a custom name/email and select your operational role.
                    </p>
                  </div>

                  {/* Role Selector Grid for registration */}
                  <div className="space-y-2">
                    <label className="text-[9.5px] font-black text-zinc-500 uppercase tracking-widest block">
                      Target Role Access
                    </label>
                    <div className="grid grid-cols-2 gap-2 text-center font-mono">
                      {[
                        { role: "citizen", label: "Citizen" },
                        { role: "operator", label: "Operator" },
                        { role: "director", label: "Director" },
                        { role: "admin", label: "Admin" }
                      ].map((item) => {
                        const active = signupRole === item.role;
                        return (
                          <button
                            key={item.role}
                            type="button"
                            onClick={() => setSignupRole(item.role as any)}
                            className={`py-2 text-[10px] uppercase font-bold border transition-all rounded-full ${
                              active 
                                ? "bg-white border-white text-black" 
                                : "bg-black border-white/10 text-zinc-500 hover:text-white hover:border-white/30"
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Register fields */}
                  <div className="space-y-4">
                    <div className="grid gap-1">
                      <label className="text-[9.5px] font-black text-zinc-500 uppercase tracking-widest">
                        Full Name
                      </label>
                      <Input 
                        type="text" 
                        value={signupName}
                        onChange={(e) => setSignupName(e.target.value)}
                        placeholder="E.g. Ananya Sen" 
                        className="bg-black border-white/10 text-zinc-300 text-xs rounded-xl" 
                      />
                    </div>
                    <div className="grid gap-1">
                      <label className="text-[9.5px] font-black text-zinc-500 uppercase tracking-widest">
                        Email Address
                      </label>
                      <Input 
                        type="email" 
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        placeholder="m@example.com" 
                        className="bg-black border-white/10 text-zinc-300 text-xs font-mono rounded-xl" 
                      />
                    </div>
                    <div className="grid gap-1">
                      <label className="text-[9.5px] font-black text-zinc-500 uppercase tracking-widest">
                        Password
                      </label>
                      <Input 
                        type="password" 
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="••••••••" 
                        className="bg-black border-white/10 text-zinc-300 text-xs font-mono rounded-xl" 
                      />
                    </div>
                  </div>

                  {/* Submit trigger */}
                  <Button
                    onClick={() => handleRegister(signupName, signupEmail, signupRole)}
                    className="w-full bg-white text-black hover:bg-zinc-200 text-xs font-bold h-9 uppercase tracking-wider"
                  >
                    Register & Sign In
                  </Button>

                  <div className="text-center font-sans">
                    <p className="text-[11px] text-zinc-500">
                      Already have an account?{" "}
                      <button 
                        onClick={() => setAuthStage("signin")} 
                        className="text-white hover:underline font-bold"
                      >
                        Sign in
                      </button>
                    </p>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Footer info */}
          <div className="text-[10px] text-zinc-600 text-center uppercase tracking-widest">
            Civic Sense Operational Portal
          </div>

        </div>

        {/* Right Column: Decorative image with isometric city infrastructure map */}
        <div className="relative hidden lg:block bg-zinc-950 border-l border-white/10 backdrop-blur-sm">
          <img
            src="/civic_login_bg.jpg"
            alt="City Infrastructure Model"
            className="absolute inset-0 h-full w-full object-cover brightness-[0.4] grayscale"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
          <div className="absolute bottom-10 left-10 right-10 space-y-2">
            <span className="text-[10px] font-extrabold tracking-widest text-white uppercase bg-white/10 px-2 py-1 border border-white/20">
              Precinct SVEC
            </span>
            <h3 className="text-lg font-black text-white uppercase tracking-wide leading-tight">
              Real-time Municipal Ingestion & Diagnostics
            </h3>
            <p className="text-xs text-zinc-400 font-sans leading-relaxed">
              Monitoring community backlogs with neural tag mapping, geospatial duplicate intercepts, and direct workflow routing dashboards.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- RENDER 3. SYSTEM APP VIEW (Forced Dark Mode Dashboard) ---
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar 
        userRole={userRole || "citizen"} 
        currentUser={currentUser} 
        activeTab={activeTab} 
        setActiveTab={handleTabChange} 
        handleLogout={handleLogout} 
      />
      <SidebarInset className="bg-black text-white flex flex-col h-screen overflow-hidden">
        <SiteHeader 
          activeTab={activeTab} 
          searchTerm={searchTerm} 
          setSearchTerm={setSearchTerm} 
          notifications={notifications} 
          setNotifications={setNotifications} 
          theme="dark" 
          toggleTheme={() => {}} 
        />
        {/* --- DYNAMIC WORKSPACE ROUTING CONTAINER --- */}
        <main className="flex-1 p-6 overflow-y-auto bg-black">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="h-full"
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
      </SidebarInset>

      {/* --- DIALOG MODALS --- */}
      <AnimatePresence>
        {selectedIssue && (
          <Dialog open={!!selectedIssue} onOpenChange={(open) => !open && setSelectedIssue(null)}>
            <DialogContent className="max-w-6xl sm:max-w-6xl w-full bg-black border border-zinc-900 text-zinc-200 print-container p-6 overflow-y-auto max-h-[95vh]">
              
              {/* Header Bar */}
              <DialogHeader className="border-b border-zinc-900 pb-4 flex flex-row justify-between items-center pr-8">
                <div>
                  <DialogTitle className="text-base font-black text-white uppercase tracking-wider font-heading">
                    Complaint Dossier: {selectedIssue.category}
                  </DialogTitle>
                  <p className="text-[10px] text-zinc-500 font-mono mt-1">ID: {selectedIssue.doc_id} • Bhimavaram SVEC Precinct</p>
                </div>
                <Button 
                  onClick={handleExportPDF} 
                  className="bg-white text-black hover:bg-zinc-200 text-xs font-bold h-8 px-3.5 flex items-center gap-1.5 no-print"
                >
                  <Printer size={13} /> Download PDF
                </Button>
              </DialogHeader>

              {/* Horizontal Lifecycle Progress Tracker */}
              <div className="bg-zinc-950/40 border border-zinc-900 p-4 mt-4 font-mono">
                <div className="flex justify-between text-[9px] font-bold text-zinc-500 uppercase mb-2">
                  <span>Lifecycle progress:</span>
                  <span className="text-white">Stage: {selectedIssue.status.toUpperCase()}</span>
                </div>
                
                <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-bold">
                  {[
                    { label: "1. Open filing", active: true },
                    { label: "2. Verified", active: selectedIssue.status !== "Open" && selectedIssue.status !== "Rejected" },
                    { label: "3. Dispatched", active: selectedIssue.status === "In Progress" || selectedIssue.status === "Resolved" },
                    { label: "4. Resolved", active: selectedIssue.status === "Resolved" }
                  ].map((stage, idx) => {
                    const isRejected = selectedIssue.status === "Rejected";
                    const isPastStage = stage.active && !isRejected;
                    let bg = "bg-black text-zinc-600 border-zinc-900";
                    if (isRejected && idx > 0) {
                      bg = "bg-red-950/30 text-red-400 border-red-900/40";
                    } else if (stage.active) {
                      if (idx === 0) bg = "bg-zinc-800 text-zinc-200 border-zinc-700";
                      else if (idx === 1) bg = "bg-amber-950/25 text-amber-400 border-amber-900/40";
                      else if (idx === 2) bg = "bg-orange-950/25 text-orange-400 border-orange-900/40";
                      else if (idx === 3) bg = "bg-green-950/25 text-green-400 border-green-900/40";
                    }
                    return (
                      <div key={idx} className={`py-1.5 border text-[9px] uppercase tracking-wider font-extrabold ${bg}`}>
                        {isRejected && idx === 1 ? "Rejected" : stage.label}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Single Row 3-Column Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6 font-mono">
                
                {/* COLUMN 1: Filing Details & Visual proof */}
                <div className="border border-zinc-900 p-5 bg-black flex flex-col justify-between min-h-[380px]">
                  <div className="space-y-4">
                    <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block border-b border-zinc-900 pb-1.5">
                      Filing Dossier
                    </span>
                    <div className="grid gap-2 text-xs">
                      <div className="flex justify-between border-b border-zinc-950 pb-1">
                        <span className="text-zinc-500">Reporter:</span>
                        <strong className="text-zinc-200">{selectedIssue.reporter}</strong>
                      </div>
                      <div className="flex justify-between border-b border-zinc-950 pb-1">
                        <span className="text-zinc-500">Filing Date:</span>
                        <strong className="text-zinc-200">{new Date(selectedIssue.created_at).toLocaleDateString()}</strong>
                      </div>
                      <div className="flex justify-between border-b border-zinc-950 pb-1">
                        <span className="text-zinc-500">Coordinates:</span>
                        <strong className="text-zinc-200 font-mono text-[11px]">{selectedIssue.latitude}, {selectedIssue.longitude}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-2">Visual proof</span>
                    {selectedIssue.image_url ? (
                      <div className="border border-zinc-900 p-1 bg-zinc-950">
                        <img 
                          src={selectedIssue.image_url} 
                          alt="Filing photograph proof" 
                          className="max-h-[170px] w-full object-cover rounded-none" 
                        />
                      </div>
                    ) : (
                      <div className="border border-dashed border-zinc-900 p-8 text-center text-zinc-600 text-xs">
                        No photograph attached
                      </div>
                    )}
                  </div>
                </div>

                {/* COLUMN 2: Gemini AI Diagnostics */}
                <div className="border border-zinc-900 p-5 bg-black flex flex-col justify-between min-h-[380px]">
                  <div className="space-y-4">
                    <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block border-b border-zinc-900 pb-1.5">
                      AI Diagnostics
                    </span>
                    
                    <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                      <div className="bg-zinc-950 border border-zinc-900 p-2">
                        <span className="text-zinc-500 block uppercase text-[8px]">Priority</span>
                        <strong className="text-white text-xs font-mono">{selectedIssue.priority_score}</strong>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-900 p-2">
                        <span className="text-zinc-500 block uppercase text-[8px]">Match</span>
                        <strong className="text-white text-xs font-mono">{selectedIssue.confidence_score}%</strong>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-900 p-2">
                        <span className="text-zinc-500 block uppercase text-[8px]">Budget</span>
                        <strong className="text-white text-[10px] truncate font-mono block">{selectedIssue.estimated_resolution_cost}</strong>
                      </div>
                    </div>

                    <div className="text-[11px] leading-relaxed text-zinc-400 bg-zinc-950 p-3.5 border border-zinc-900 font-sans space-y-2 max-h-[180px] overflow-y-auto">
                      <div><strong>Decision Logic:</strong> {selectedIssue.category_explanation}</div>
                      <div><strong>Priority Weight:</strong> {selectedIssue.priority_explanation}</div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-xs border-t border-zinc-900 pt-3 mt-4">
                    <div>
                      <span className="text-zinc-500 block text-[9px]">Routed Unit:</span>
                      <strong className="text-zinc-200 uppercase">{selectedIssue.department}</strong>
                    </div>
                    <div>
                      <span className="text-zinc-500 block text-[9px]">Target Timeframe:</span>
                      <strong className="text-zinc-200">{selectedIssue.resolution_time}</strong>
                    </div>
                  </div>
                </div>

                {/* COLUMN 3: Operations & Audit history */}
                <div className="border border-zinc-900 p-5 bg-black flex flex-col justify-between min-h-[380px]">
                  <div className="space-y-4">
                    <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block border-b border-zinc-900 pb-1.5">
                      Operational Console
                    </span>

                    {/* Action inputs */}
                    <div className="no-print">
                      {/* Citizen controls */}
                      {(userRole === "citizen" || userRole === "admin") && (
                        <div className="space-y-2">
                          <span className="text-[9px] text-zinc-500 uppercase tracking-wide block">Verification vote</span>
                          <div className="flex gap-2">
                            <Button 
                              onClick={() => handleVote(selectedIssue.doc_id, "up")} 
                              className="bg-white text-black hover:bg-zinc-200 text-xs font-bold flex-1 h-8"
                            >
                              Verify (+{selectedIssue.upvotes})
                            </Button>
                            <Button 
                              variant="outline" 
                              onClick={() => handleVote(selectedIssue.doc_id, "down")} 
                              className="border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900 text-xs font-bold flex-1 h-8"
                            >
                              Flag ({selectedIssue.downvotes})
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Operator controls */}
                      {(userRole === "operator" || userRole === "admin") && (
                        <div className="space-y-2.5">
                          <Textarea 
                            placeholder="Provide decision comment or dispatch crew details..." 
                            value={operatorFeedback}
                            onChange={(e) => setOperatorFeedback(e.target.value)}
                            className="bg-zinc-950 border-zinc-900 text-zinc-300 text-xs min-h-[60px] max-h-[80px]"
                          />
                          <div className="flex gap-2">
                            {selectedIssue.status !== "In Progress" && selectedIssue.status !== "Resolved" && (
                              <Button 
                                onClick={() => handleAdvanceStatus(selectedIssue.doc_id, "In Progress")} 
                                className="bg-white text-black hover:bg-zinc-200 text-[10px] font-black uppercase flex-1 h-8"
                              >
                                Dispatch
                              </Button>
                            )}
                            {selectedIssue.status !== "Resolved" && (
                              <Button 
                                onClick={() => handleAdvanceStatus(selectedIssue.doc_id, "Resolved")} 
                                className="bg-white text-black hover:bg-zinc-200 text-[10px] font-black uppercase flex-1 h-8"
                              >
                                Resolve
                              </Button>
                            )}
                            {selectedIssue.status === "Open" && (
                              <Button 
                                onClick={() => handleAdvanceStatus(selectedIssue.doc_id, "Rejected")} 
                                className="bg-black text-white hover:bg-zinc-900 border border-zinc-800 text-[10px] font-black uppercase flex-1 h-8"
                              >
                                Reject
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Audit Trail (Clean list) */}
                  <div className="mt-4 border-t border-zinc-900 pt-3">
                    <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest block mb-2">Audit Decision Trail</span>
                    <div className="space-y-2 max-h-[110px] overflow-y-auto pr-1">
                      {(issueFeedbackLog[selectedIssue.doc_id] || []).length === 0 ? (
                        <div className="text-[10px] text-zinc-600 italic">No operational decisions logged.</div>
                      ) : (
                        (issueFeedbackLog[selectedIssue.doc_id] || []).map((entry, index) => (
                          <div key={index} className="border border-zinc-950 p-2 bg-zinc-950/40 text-[10px]">
                            <div className="flex justify-between font-bold text-zinc-400">
                              <span className="uppercase text-white">Status: {entry.status}</span>
                              <span className="text-zinc-600">{entry.date}</span>
                            </div>
                            <p className="text-zinc-500 font-sans mt-0.5">{entry.comment}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Duplicate Warning Dialog */}
        {pendingIssue && duplicateIssue && (
          <Dialog open={!!pendingIssue} onOpenChange={(open) => !open && setPendingIssue(null)}>
            <DialogContent className="max-w-5xl sm:max-w-5xl w-full bg-black border border-zinc-900 text-zinc-200 p-6">
              <DialogHeader className="border-b border-zinc-900 pb-3 flex flex-row items-center gap-2 pr-8">
                <AlertTriangle size={16} className="text-white" />
                <DialogTitle className="text-white font-heading uppercase text-sm tracking-wider">
                  Geospatial Duplicate Intercepted
                </DialogTitle>
              </DialogHeader>

              {/* Horizontal Split Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4 font-mono">
                
                {/* Left Column: Side-by-Side Comparison of Reports */}
                <div className="space-y-4">
                  <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block border-b border-zinc-900 pb-1.5">
                    Filings Comparison
                  </span>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <Card className="bg-zinc-950 border border-zinc-900 p-4 min-h-[180px] flex flex-col justify-between">
                      <div>
                        <strong className="text-xs text-zinc-400 block uppercase mb-1">New Report</strong>
                        <span className="text-[10px] text-white bg-white/10 border border-white/20 px-1.5 py-0.5 rounded-none uppercase inline-block mb-2">
                          {pendingIssue.category}
                        </span>
                        <p className="text-[11px] text-zinc-500 leading-relaxed font-sans line-clamp-3">
                          {pendingIssue.impact}
                        </p>
                      </div>
                      <div className="text-[9px] text-zinc-600 font-mono mt-2">
                        Coords: {pendingIssue.latitude}, {pendingIssue.longitude}
                      </div>
                    </Card>

                    <Card className="bg-zinc-950 border border-zinc-900 p-4 min-h-[180px] flex flex-col justify-between">
                      <div>
                        <strong className="text-xs text-white block uppercase mb-1 font-bold">Active Ticket</strong>
                        <span className="text-[10px] text-white bg-white/10 border border-white/20 px-1.5 py-0.5 rounded-none uppercase inline-block mb-2">
                          {duplicateIssue.category}
                        </span>
                        <p className="text-[11px] text-zinc-500 leading-relaxed font-sans line-clamp-3">
                          {duplicateIssue.impact}
                        </p>
                      </div>
                      <div className="text-[9px] text-zinc-600 font-mono mt-2">
                        Status: {duplicateIssue.status}
                      </div>
                    </Card>
                  </div>
                </div>

                {/* Right Column: Distance warning analysis & Actions */}
                <div className="space-y-4 flex flex-col justify-between min-h-[220px]">
                  <div className="space-y-3">
                    <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block border-b border-zinc-900 pb-1.5">
                      Proximity Warning Details
                    </span>
                    <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                      Our geospatial duplicate checking engine has detected an existing ticket of the same category filed within **42 meters** of your coordinates.
                    </p>
                    <div className="text-[11px] leading-relaxed text-zinc-500 font-sans space-y-1">
                      <div>• Category match verified.</div>
                      <div>• Resolution workload is already routed to municipal crew.</div>
                      <div>• Adding a duplicate ticket will split response resources.</div>
                    </div>
                  </div>

                  <div className="flex gap-3 mt-4 border-t border-zinc-900 pt-4">
                    <Button
                      onClick={() => {
                        finalizeIssueSubmission(pendingIssue);
                        setPendingIssue(null);
                        setDuplicateIssue(null);
                      }}
                      className="bg-white text-black hover:bg-zinc-200 flex-1 font-bold text-xs h-9"
                    >
                      Force Submit Report
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setPendingIssue(null);
                        setDuplicateIssue(null);
                      }}
                      className="border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900 flex-1 font-bold text-xs h-9"
                    >
                      Cancel Filing
                    </Button>
                  </div>
                </div>

              </div>
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>
    </SidebarProvider>
  );

  // --- SUB-TABS WORKSPACE RENDERING ---

  // 1. DASHBOARD TAB
  function renderDashboardTab() {
    return (
      <div className="flex flex-col gap-6">
        {/* Onboarding Campaign Panel */}
        <Card className="bg-black border-zinc-900 p-6 md:p-8 flex flex-col md:flex-row justify-between items-center relative overflow-hidden">
          <div className="max-w-2xl z-10">
            <Badge className="bg-white/10 text-white border-none mb-3 font-semibold text-xs">Campaign Week</Badge>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-3 font-heading leading-tight uppercase">
              Civic Operations
            </h2>
            <p className="text-zinc-400 text-xs leading-relaxed mb-6 font-sans">
              Currently logged in as <strong className="text-zinc-200 capitalize">{userRole}</strong>. Monitor caseload statistics, verify coordinate maps, and manage municipal workloads.
            </p>
            <div className="flex gap-3">
              {(userRole === "citizen" || userRole === "admin") && (
                <Button id="quick-log-btn" onClick={() => setActiveTab("report")} className="bg-white text-black hover:bg-zinc-200 font-bold text-xs">
                  File New Issue
                </Button>
              )}
              {(userRole === "operator" || userRole === "admin") && (
                <Button onClick={() => setActiveTab("map")} className="bg-white text-black hover:bg-zinc-200 font-bold text-xs">
                  Open Dispatch Map
                </Button>
              )}
              {(userRole === "director" || userRole === "admin") && (
                <Button onClick={() => setActiveTab("analytics")} className="bg-white text-black hover:bg-zinc-200 font-bold text-xs">
                  Analyze CascadedCaseloads
                </Button>
              )}
              <Button variant="outline" onClick={() => setActiveTab("announcements")} className="border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900 font-bold text-xs">
                Announcements
              </Button>
            </div>
          </div>
        </Card>

        {/* Dynamic Metric cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { title: "Total backlogs", val: metrics.total, delta: "+12% this period", points: "2,22 20,18 40,25 60,10 80,15 100,5" },
            { title: "Open cases", val: metrics.open, delta: "+8% this period", points: "2,15 20,24 40,18 60,25 80,22 100,28" },
            { title: "In Progress", val: metrics.progress, delta: "-5% this period", points: "2,25 20,20 40,18 60,12 80,10 100,12" },
            { title: "Resolved cases", val: metrics.resolved, delta: "+20% this period", points: "2,28 20,25 40,20 60,15 80,8 100,4" },
            { title: "Health index", val: `${metrics.healthVal}%`, delta: "Stable rating", points: "2,12 20,12 40,12 60,12 80,12 100,12" },
          ].map((card, idx) => (
            <motion.div
              whileHover={{ y: -2 }}
              key={card.title}
              className="bg-black border border-zinc-900 p-4 flex flex-col justify-between"
            >
              <div className="flex justify-between items-center mb-4">
                <span className="text-[9.5px] font-extrabold text-zinc-500 uppercase tracking-widest">{card.title}</span>
              </div>
              <div>
                <div className="text-xl font-black tracking-tight text-white mb-1 font-heading">{card.val}</div>
                <span className="text-[9px] text-zinc-500 font-medium">{card.delta}</span>
              </div>
              {/* Monochrome sparkline */}
              <div className="h-5 mt-4 opacity-50">
                <svg width="100%" height="100%" viewBox="0 0 100 30" preserveAspectRatio="none">
                  <motion.polyline
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2"
                    points={card.points}
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, delay: idx * 0.05 }}
                  />
                </svg>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Split Section (Left: Feed table, Right: AI briefs) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Feed Column */}
          <div className="lg:col-span-2">
            <Card className="bg-black border-zinc-900">
              <CardHeader className="flex flex-row justify-between items-center border-b border-zinc-900 pb-3">
                <div>
                  <CardTitle className="text-xs uppercase tracking-wider font-extrabold text-white">Recent Complaints Log</CardTitle>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setActiveTab("map")} className="text-[10px] text-white hover:underline font-bold">
                  View Map
                </Button>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex flex-col">
                  {filteredIssues.slice(0, 4).map((iss, idx) => (
                    <div key={iss.doc_id} className={`flex items-center gap-4 py-2.5 ${idx === 3 ? "" : "border-b border-zinc-900/60"}`}>
                      <div className="flex-shrink-0">
                        <Badge className="text-[9px] uppercase tracking-wider font-extrabold border border-zinc-800 bg-zinc-950 text-zinc-300 w-[95px] justify-center py-0.5">
                          {iss.category}
                        </Badge>
                      </div>
                      <div className="flex-1 min-w-0">
                        <strong className="text-xs text-white block truncate font-bold uppercase">
                          {iss.official_complaint_summary.replace("OFFICIAL COMPLAINT:", "").trim()}
                        </strong>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className="text-[9.5px] text-zinc-500 font-medium">📍 {iss.latitude.toFixed(4)}, {iss.longitude.toFixed(4)}</span>
                          <span className="text-[9.5px] text-zinc-700 font-medium">•</span>
                          <span className={`text-[9px] uppercase font-bold ${
                            iss.status === "Resolved" ? "text-green-400" :
                            iss.status === "In Progress" ? "text-amber-400" :
                            iss.status === "Rejected" ? "text-red-400" :
                            "text-zinc-400"
                          }`}>
                            {iss.status}
                          </span>
                          <span className="text-[9.5px] text-zinc-700 font-medium">•</span>
                          <span className={`text-[9px] font-bold ${
                            iss.severity === "High" ? "text-red-400" :
                            iss.severity === "Medium" ? "text-orange-400" :
                            "text-green-400"
                          }`}>
                            {iss.severity} severity
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {(userRole === "citizen" || userRole === "admin") && (
                          <Button 
                            onClick={() => handleVote(iss.doc_id, "up")} 
                            className="bg-black text-white hover:bg-zinc-900 border border-zinc-800 text-[9.5px] py-1 h-6 font-bold"
                          >
                            UP {iss.upvotes}
                          </Button>
                        )}
                        <Button 
                          onClick={() => setSelectedIssue(iss)} 
                          className="bg-white text-black hover:bg-zinc-200 text-[9.5px] py-1 h-6 font-bold"
                        >
                          Details
                        </Button>
                      </div>
                    </div>
                  ))}
                  {filteredIssues.length === 0 && (
                    <div className="py-8 text-center text-xs text-zinc-600">No active complaints found.</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* AI command center & Campaigns */}
          <div className="flex flex-col gap-6">
            {/* AI brief */}
            <Card className="bg-zinc-950 border border-zinc-900">
              <CardHeader className="pb-2 border-b border-zinc-900">
                <CardTitle className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">AI Command Executive Brief</CardTitle>
              </CardHeader>
              <CardContent className="pt-3">
                <p className="text-[11px] text-zinc-300 leading-relaxed font-sans">{aiCommandCenterBrief}</p>
              </CardContent>
            </Card>

            {/* Operator Queue summary */}
            {(userRole === "operator" || userRole === "admin") && (
              <Card className="bg-black border-zinc-900">
                <CardHeader className="pb-2 border-b border-zinc-900">
                  <CardTitle className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">Operations Checklist</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-zinc-400 flex flex-col gap-2 pt-3">
                  <div className="flex justify-between border-b border-zinc-900 pb-1">
                    <span>Awaiting Dispatch:</span>
                    <strong className="text-white">{issues.filter(i => i.status === "Open").length}</strong>
                  </div>
                  <div className="flex justify-between border-b border-zinc-900 pb-1">
                    <span>Active Crews:</span>
                    <strong className="text-white">{issues.filter(i => i.status === "In Progress").length}</strong>
                  </div>
                  <Button onClick={() => setActiveTab("map")} className="bg-white text-black hover:bg-zinc-200 text-[10px] font-black uppercase mt-1 h-7">
                    Open Dispatch Map
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Announcements brief panel */}
            <Card className="bg-black border-zinc-900">
              <CardHeader className="pb-2 flex flex-row justify-between items-center border-b border-zinc-900">
                <CardTitle className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">Announcements</CardTitle>
                <button onClick={() => setActiveTab("announcements")} className="text-[10px] text-white font-bold hover:underline">Read all</button>
              </CardHeader>
              <CardContent className="flex flex-col gap-2.5 pt-3">
                {announcements.slice(0, 2).map(ann => (
                  <div key={ann.title} className="text-xs border-b border-zinc-900/60 pb-1.5 last:border-none last:pb-0">
                    <strong className="text-zinc-300 block truncate uppercase font-bold">{ann.title}</strong>
                    <span className="text-[9px] text-zinc-500">{ann.date}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // 2. REPORT ISSUE TAB (Citizen / Super Admin)
  function renderReportTab() {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-white font-heading">File Community Complaint</h2>
          <p className="text-xs text-zinc-500 mt-1">Submit infrastructure issues. Proximity detection will check for duplicates.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Form */}
          <Card className="bg-black border-zinc-900 p-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 border-b border-zinc-900 pb-2 mb-4">Filing Details</h3>
            
            <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
              <div className="grid gap-1">
                <Label htmlFor="desc-input" className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider">Natural Language Description</Label>
                <Textarea
                  id="desc-input"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Describe the problem (e.g., Pothole on college avenue near SVEC hostel entrance)"
                  className="bg-black border-zinc-900 text-zinc-300 min-h-[110px] text-xs"
                />
              </div>

              <div className="grid gap-1">
                <Label className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider">Photograph proof</Label>
                <div 
                  onClick={() => document.getElementById("img-upload")?.click()}
                  className="border border-dashed border-zinc-800 rounded-md p-6 flex flex-col items-center justify-center cursor-pointer hover:border-white/30 transition-all bg-zinc-950/20"
                >
                  <input type="file" id="img-upload" accept="image/*" onChange={handleImageChangeMock} className="hidden" />
                  {formImagePreview ? (
                    <img src={formImagePreview} alt="Preview" className="max-h-[100px] rounded-md object-contain grayscale" />
                  ) : (
                    <div className="text-center text-xs text-zinc-600">
                      Click to choose or drop photograph
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-1">
                  <Label className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider">Latitude</Label>
                  <Input type="number" step="0.00001" value={formLat} onChange={(e) => setFormLat(Number(e.target.value))} className="bg-black border-zinc-900 text-zinc-300 text-xs font-mono" />
                </div>
                <div className="grid gap-1">
                  <Label className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider">Longitude</Label>
                  <Input type="number" step="0.00001" value={formLon} onChange={(e) => setFormLon(Number(e.target.value))} className="bg-black border-zinc-900 text-zinc-300 text-xs font-mono" />
                </div>
              </div>

              <Button
                id="submit-issue-btn"
                type="submit"
                disabled={isSubmitting}
                className="bg-white text-black hover:bg-zinc-200 font-bold w-full mt-2 h-9 text-xs"
              >
                {isSubmitting ? "AI INGESTION ACTIVE..." : "SUBMIT COMPLAINT"}
              </Button>
            </form>
          </Card>

          {/* AI preview panel */}
          <Card className="bg-black border-zinc-900 p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 border-b border-zinc-900 pb-2 mb-4">AI Framework Diagnostics</h3>
            </div>
            
            <div className="flex-1 flex items-center justify-center">
              {isSubmitting ? (
                <div className="w-full flex flex-col gap-4">
                  <div className="h-6 w-1/3 bg-zinc-900 rounded skeleton" />
                  <div className="h-4 w-5/6 bg-zinc-900 rounded skeleton" />
                  <div className="h-4 w-4/5 bg-zinc-900 rounded skeleton" />
                </div>
              ) : (
                <div className="text-center max-w-xs text-zinc-600 font-mono">
                  <strong className="text-zinc-400 font-bold block mb-2 text-xs uppercase">Structured Parameters</strong>
                  <p className="text-[11px] leading-relaxed">
                    Submit a natural language complaint description. The model will parse classifications, explanations, priority, and assign routing departments in real-time.
                  </p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // 3. MY REPORTS TAB (Citizen / Super Admin)
  function renderMyReportsTab() {
    const myIssues = issues.filter(
      (i) => i.reporter.toLowerCase().trim() === currentUser?.name.toLowerCase().trim()
    );

    return (
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-white font-heading">My Filed Complaints</h2>
          <p className="text-xs text-zinc-500 mt-1">Listing tickets submitted under name: <strong>{currentUser?.name}</strong>.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {myIssues.map((iss) => (
            <Card key={iss.doc_id} className="bg-black border-zinc-900 flex flex-col justify-between">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center mb-2">
                  <Badge className={`text-[9px] uppercase tracking-wider font-extrabold border py-0.5 ${
                    iss.status === "Resolved" ? "border-green-900/50 bg-green-950/20 text-green-400" :
                    iss.status === "In Progress" ? "border-amber-900/50 bg-amber-950/20 text-amber-400" :
                    iss.status === "Rejected" ? "border-red-900/50 bg-red-950/20 text-red-400" :
                    "border-zinc-800 bg-zinc-950 text-zinc-300"
                  }`}>
                    {iss.status}
                  </Badge>
                  <Badge className={`text-[9px] uppercase tracking-wider font-extrabold border py-0.5 ${
                    iss.severity === "High" ? "border-red-900/50 bg-red-950/20 text-red-400" :
                    iss.severity === "Medium" ? "border-orange-900/50 bg-orange-950/20 text-orange-400" :
                    "border-green-900/50 bg-green-950/20 text-green-400"
                  }`}>
                    {iss.severity} Severity
                  </Badge>
                </div>
                <CardTitle className="text-xs font-bold uppercase text-white">{iss.category}</CardTitle>
              </CardHeader>
              
              <CardContent className="pb-4">
                <p className="text-[11px] text-zinc-500 leading-relaxed mb-4 line-clamp-3 font-sans">{iss.impact}</p>
                <div className="flex justify-between text-[9px] text-zinc-600 font-mono">
                  <span>Priority: {iss.priority_score}</span>
                  <span>Votes: {iss.upvotes}</span>
                </div>
              </CardContent>

              <CardFooter className="border-t border-zinc-900 pt-3 flex gap-2">
                <Button onClick={() => setSelectedIssue(iss)} className="bg-white text-black hover:bg-zinc-200 text-xs flex-1 h-7 font-bold">
                  Track Details
                </Button>
                <Button onClick={() => handleVote(iss.doc_id, "up")} className="bg-black text-white hover:bg-zinc-900 border border-zinc-800 text-xs flex-1 h-7 font-bold">
                  Upvote
                </Button>
              </CardFooter>
            </Card>
          ))}

          {myIssues.length === 0 && (
            <div className="col-span-full border border-dashed border-zinc-900 rounded-md p-12 text-center text-zinc-600">
              <strong className="text-zinc-400 font-bold block mb-1 text-xs uppercase">No filings found</strong>
              <p className="text-[11px] font-sans">Submit reports via the filing form to track progress here.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. MAP TAB
  function renderMapTab() {
    return (
      <div className="flex flex-col gap-6 font-mono">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-white font-heading">Interactive Campus Map</h2>
          <p className="text-xs text-zinc-500 mt-1">Geospatial OpenStreetMap view of Bhimavaram SVEC Precinct. Pins align to coordinates; click to display tracking details.</p>
        </div>

        {/* 100% Wide Map Panel */}
        <Card className="w-full bg-black border border-zinc-900 p-1 overflow-hidden z-0">
          <div id="osm-map" style={{ height: "480px", width: "100%", position: "relative" }} className="bg-black" />
        </Card>

        {/* Sidebar details aligned horizontally below the map */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Map Legend */}
          <Card className="bg-black border-zinc-900 p-4 flex flex-col justify-between">
            <div>
              <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-3">Map Legend</h3>
              <div className="flex flex-col gap-2.5 text-xs text-zinc-500">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-white" />
                  <span>High Severity backlogs</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-zinc-400" />
                  <span>Medium Severity repairs</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                  <span>Low Severity cleanups</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Coords Index List (Aligned horizontally) */}
          <Card className="bg-black border-zinc-900 p-4 md:col-span-2 flex flex-col">
            <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-3">Precision Coords Index</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 overflow-y-auto max-h-[140px] pr-1">
              {filteredIssues.map(iss => (
                <div
                  onClick={() => setSelectedIssue(iss)}
                  key={iss.doc_id}
                  className="p-3 border border-zinc-900 hover:border-zinc-500 bg-zinc-950/20 cursor-pointer flex flex-col justify-between transition-all"
                >
                  <strong className="text-[11px] text-zinc-300 truncate uppercase font-bold">{iss.category}</strong>
                  <span className="text-[9px] text-zinc-500 font-mono mt-1">📍 {iss.latitude.toFixed(4)}, {iss.longitude.toFixed(4)}</span>
                </div>
              ))}
              {filteredIssues.length === 0 && (
                <div className="col-span-full py-8 text-center text-xs text-zinc-600">No active precinct reports.</div>
              )}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // 5. ANALYTICS TAB (Operator, Director, Admin Only)
  function renderAnalyticsTab() {
    const categoryStats: { [key: string]: number } = {};
    const severityStats = { High: 0, Medium: 0, Low: 0 };
    const departmentStats: { [key: string]: number } = {};

    filteredIssues.forEach(iss => {
      categoryStats[iss.category] = (categoryStats[iss.category] || 0) + 1;
      severityStats[iss.severity as "High" | "Medium" | "Low"] = (severityStats[iss.severity as "High" | "Medium" | "Low"] || 0) + 1;
      departmentStats[iss.department] = (departmentStats[iss.department] || 0) + 1;
    });

    const categoryArray = Object.entries(categoryStats).map(([cat, val]) => ({ name: cat, count: val }));
    const departmentArray = Object.entries(departmentStats).map(([dept, val]) => ({ name: dept, count: val }));

    return (
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-white font-heading">Caseload Projections</h2>
          <p className="text-xs text-zinc-500 mt-1">Diagnostic workload parameters, severities, and temporal rating trends.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Categories Chart */}
          <Card className="bg-black border-zinc-900 p-6">
            <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-6">Caseload Categories</h3>
            <div className="h-40 flex items-center justify-center gap-6">
              <svg width="120" height="120" viewBox="0 0 40 40">
                <circle cx="20" cy="20" r="15.915" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4.5" />
                {categoryArray.reduce((acc, cat, idx) => {
                  const total = filteredIssues.length || 1;
                  const percent = (cat.count / total) * 100;
                  const offset = 100 - acc.currentOffset;
                  acc.currentOffset += percent;
                  
                  const strokeColors = ["#ffffff", "#e4e4e7", "#d4d4d8", "#a1a1aa", "#71717a", "#52525b"];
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
                        strokeWidth="4.7"
                        strokeDasharray={`${percent} ${100 - percent}`}
                        strokeDashoffset={offset}
                        transform="rotate(-90 20 20)"
                      />
                    ],
                    currentOffset: acc.currentOffset
                  };
                }, { elements: [] as React.ReactNode[], currentOffset: 0 }).elements}
              </svg>
              
              <div className="flex flex-col gap-1.5 text-[10px] text-zinc-500 overflow-y-auto max-h-[130px] pr-2">
                {categoryArray.map((cat, idx) => {
                  const strokeColors = ["#ffffff", "#e4e4e7", "#d4d4d8", "#a1a1aa", "#71717a", "#52525b"];
                  return (
                    <div key={cat.name} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: strokeColors[idx % strokeColors.length] }} />
                      <span className="truncate">{cat.name}: <b>{cat.count}</b></span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Severity bar chart */}
          <Card className="bg-black border-zinc-900 p-6">
            <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-6">Severity Breakdown</h3>
            <div className="h-40 flex items-end justify-around px-8">
              {[
                { label: "High", count: severityStats.High, color: "bg-white" },
                { label: "Medium", count: severityStats.Medium, color: "bg-zinc-400" },
                { label: "Low", count: severityStats.Low, color: "bg-zinc-700" }
              ].map(bar => {
                const max = Math.max(severityStats.High, severityStats.Medium, severityStats.Low) || 1;
                const heightPct = (bar.count / max) * 100 + 10; 

                return (
                  <div key={bar.label} className="flex flex-col items-center w-12">
                    <span className="text-[10px] font-bold text-white mb-2">{bar.count}</span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: heightPct }}
                      className={`w-7 ${bar.color}`}
                    />
                    <span className="text-[9px] text-zinc-500 mt-2">{bar.label}</span>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Department Caseload List */}
          <Card className="bg-black border-zinc-900 p-6">
            <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-4">Department Backlog</h3>
            <div className="flex flex-col gap-3">
              {departmentArray.slice(0, 4).map(dept => {
                const total = filteredIssues.length || 1;
                const pct = (dept.count / total) * 100;
                return (
                  <div key={dept.name} className="text-xs">
                    <div className="flex justify-between mb-1 text-zinc-300 font-bold uppercase text-[10px]">
                      <span>{dept.name}</span>
                      <strong>{dept.count} cases</strong>
                    </div>
                    <div className="h-1.5 bg-zinc-950 rounded-none overflow-hidden border border-zinc-900">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        className="h-full bg-white rounded-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Temporal Rating line chart */}
          <Card className="bg-black border-zinc-900 p-6">
            <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400 mb-6">Historical Health Metric</h3>
            <div className="h-40 flex items-center justify-center">
              <svg width="100%" height="100%" viewBox="0 0 300 120">
                <motion.path
                  d="M 20 90 L 100 80 L 180 50 L 260 25"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1 }}
                />
                <circle cx="20" cy="90" r="3.5" fill="#ffffff" />
                <circle cx="100" cy="80" r="3.5" fill="#ffffff" />
                <circle cx="180" cy="50" r="3.5" fill="#ffffff" />
                <circle cx="260" cy="25" r="3.5" fill="#ffffff" />
                
                <text x="20" y="110" fontSize="8.5" fill="#666" fontWeight="bold">April</text>
                <text x="100" y="110" fontSize="8.5" fill="#666" fontWeight="bold">May</text>
                <text x="180" y="110" fontSize="8.5" fill="#666" fontWeight="bold">June</text>
                <text x="260" y="110" fontSize="8.5" fill="#666" fontWeight="bold">Today</text>

                <text x="20" y="80" fontSize="8.5" fill="#fff">75%</text>
                <text x="100" y="70" fontSize="8.5" fill="#fff">80%</text>
                <text x="180" y="40" fontSize="8.5" fill="#fff">86%</text>
                <text x="260" y="15" fontSize="8.5" fill="#fff">{metrics.healthVal}%</text>
              </svg>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // 6. LEADERBOARD TAB (Citizen, Director, Admin Only)
  function renderLeaderboardTab() {
    const rankingUsers = leaderboard.filter(u => u.name.toLowerCase() !== "anonymous");

    return (
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-white font-heading">Reputational Leaderboard</h2>
          <p className="text-xs text-zinc-500 mt-1">Contributors earning badges for verified community reports.</p>
        </div>

        {/* Podium Top 3 */}
        {rankingUsers.length >= 3 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end mt-4">
            {/* #2 */}
            <Card className="bg-black border-zinc-900 border-t-4 border-t-zinc-400 p-6 text-center order-2 md:order-1">
              <span className="text-xs font-bold text-zinc-500 uppercase block mb-1">#2 Place</span>
              <h3 className="text-sm font-bold text-white uppercase">{rankingUsers[1].name}</h3>
              <strong className="text-zinc-400 text-base block mt-1 font-mono">{rankingUsers[1].points} PTS</strong>
            </Card>

            {/* #1 */}
            <Card className="bg-black border-zinc-900 border-t-4 border-t-white p-6 text-center order-1 md:order-2 md:-translate-y-2">
              <span className="text-xs font-bold text-white uppercase block mb-1">#1 Champion</span>
              <h3 className="text-base font-black text-white uppercase">{rankingUsers[0].name}</h3>
              <strong className="text-white text-lg block mt-1 font-mono">{rankingUsers[0].points} PTS</strong>
            </Card>

            {/* #3 */}
            <Card className="bg-black border-zinc-900 border-t-4 border-t-zinc-700 p-6 text-center order-3">
              <span className="text-xs font-bold text-zinc-600 uppercase block mb-1">#3 Place</span>
              <h3 className="text-sm font-bold text-white uppercase">{rankingUsers[2].name}</h3>
              <strong className="text-zinc-600 text-base block mt-1 font-mono">{rankingUsers[2].points} PTS</strong>
            </Card>
          </div>
        )}

        {/* Table list */}
        <Card className="bg-black border-zinc-900 p-6">
          <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-4">Rankings Registry</h3>
          <Table>
            <TableHeader className="border-b border-zinc-900">
              <TableRow>
                <TableHead className="text-[10px] uppercase tracking-wider text-zinc-500">Rank</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider text-zinc-500">Filer</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider text-zinc-500">Reputation</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider text-zinc-500">Badge Achievement</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rankingUsers.map((user, idx) => {
                let badge = "Active Member";
                if (user.points >= 50) badge = "Community Champion";
                else if (user.points >= 30) badge = "Road Guardian";
                else if (user.points >= 15) badge = "Green Hero";

                return (
                  <TableRow key={user.name} className="border-b border-zinc-900/60">
                    <TableCell className="font-bold text-zinc-500 font-mono">#{idx + 1}</TableCell>
                    <TableCell className="text-zinc-300 font-bold uppercase text-xs">{user.name}</TableCell>
                    <TableCell className="text-white font-bold font-mono">{user.points} PTS</TableCell>
                    <TableCell className="text-xs text-zinc-500 font-semibold uppercase">{badge}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      </div>
    );
  }

  // 7. ANNOUNCEMENTS TAB
  function renderAnnouncementsTab() {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-white font-heading">Announcements Bulletin</h2>
            <p className="text-xs text-zinc-500 mt-1">Utility notices, municipal updates, and scheduling boards.</p>
          </div>
          {(userRole === "director" || userRole === "admin") && (
            <Dialog>
              <DialogTrigger id="add-ann-btn" className="inline-flex items-center justify-center rounded-md text-xs font-semibold bg-white text-black hover:bg-zinc-200 h-8 px-4 flex items-center gap-1.5 cursor-pointer">
                <Plus size={14} /> Publish Bulletin
              </DialogTrigger>
              <DialogContent className="max-w-5xl sm:max-w-5xl w-full bg-black border border-zinc-900 text-zinc-200 p-6">
                <DialogHeader className="border-b border-zinc-900 pb-3">
                  <DialogTitle className="text-white font-heading uppercase text-xs">Publish New City Bulletin</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateAnnouncement} className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4 font-mono">
                  
                  {/* Left Column: Form Details */}
                  <div className="space-y-4">
                    <div className="grid gap-1">
                      <Label className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider">Bulletin Title</Label>
                      <Input value={newAnnTitle} onChange={(e) => setNewAnnTitle(e.target.value)} placeholder="E.g. Road Safety Week Campaign" className="bg-black border-zinc-900 text-zinc-300 text-xs" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-1">
                        <Label className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider">Category</Label>
                        <Select value={newAnnCategory} onValueChange={(val) => setNewAnnCategory(val || "Community")}>
                          <SelectTrigger className="bg-black border-zinc-900 text-zinc-300 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-black border border-zinc-900 text-zinc-300 text-xs">
                            <SelectItem value="Community">Community</SelectItem>
                            <SelectItem value="Utility">Utility</SelectItem>
                            <SelectItem value="Traffic">Traffic</SelectItem>
                            <SelectItem value="Disaster Mgmt">Disaster Mgmt</SelectItem>
                            <SelectItem value="Environment">Environment</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid gap-1">
                        <Label className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider">Badge Alert</Label>
                        <Select value={newAnnBadge} onValueChange={(val) => setNewAnnBadge(val || "New")}>
                          <SelectTrigger className="bg-black border-zinc-900 text-zinc-300 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-black border border-zinc-900 text-zinc-300 text-xs">
                            <SelectItem value="New">New</SelectItem>
                            <SelectItem value="Important">Important</SelectItem>
                            <SelectItem value="Warning">Warning</SelectItem>
                            <SelectItem value="Active">Active</SelectItem>
                            <SelectItem value="Join">Join</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Button type="submit" className="bg-white text-black hover:bg-zinc-200 font-bold w-full h-9 text-xs">
                      Publish Bulletin
                    </Button>
                  </div>

                  {/* Right Column: Content Summary & Live Preview */}
                  <div className="space-y-4 flex flex-col justify-between">
                    <div className="grid gap-1">
                      <Label className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider">Content Summary</Label>
                      <Textarea value={newAnnDesc} onChange={(e) => setNewAnnDesc(e.target.value)} placeholder="Provide announcement details..." className="bg-black border-zinc-900 text-zinc-300 min-h-[90px] text-xs" />
                    </div>

                    <div className="border border-dashed border-zinc-900 p-4 bg-zinc-950/20">
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block mb-2">Live Preview Card</span>
                      <div className="border-l-4 border-white pl-3 text-xs">
                        <span className="text-[9px] text-zinc-400 font-bold uppercase">{newAnnCategory} • {newAnnBadge}</span>
                        <strong className="text-white block truncate uppercase font-bold mt-1">{newAnnTitle || "[Untitled Bulletin]"}</strong>
                        <p className="text-zinc-500 text-[10px] truncate mt-1">{newAnnDesc || "[Add content summary text...]"}</p>
                      </div>
                    </div>
                  </div>

                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="flex flex-col gap-4">
          {announcements.map(bull => (
            <Card key={bull.title} className="bg-black border-zinc-900 border-l-4 p-5 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between" style={{ borderLeftColor: "#ffffff" }}>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <Badge variant="outline" className="border-zinc-800 text-zinc-400 bg-zinc-950 py-0.5 text-[9px] font-bold uppercase tracking-wider">{bull.category}</Badge>
                  <Badge className="text-[9px] font-bold uppercase border-none py-0.5" style={{ color: "#ffffff", background: "rgba(255, 255, 255, 0.1)", border: "1px solid rgba(255, 255, 255, 0.2)" }}>{bull.badge}</Badge>
                  <span className="text-[9.5px] text-zinc-500">Published: {bull.date}</span>
                </div>
                <h3 className="text-sm font-bold text-white mb-1.5 uppercase">{bull.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed font-sans">{bull.desc}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // 8. SETTINGS TAB
  function renderSettingsTab() {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-white font-heading">Settings Preferences</h2>
          <p className="text-xs text-zinc-500 mt-1 font-sans">Configure sandbox database parameters and profile options.</p>
        </div>

        <div className="flex flex-col gap-6 max-w-xl">
          <Card className="bg-black border-zinc-900 p-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-4">Profile Configuration</h3>
            <div className="grid gap-2">
              <Label className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider">Configure Name</Label>
              <Input
                type="text"
                id="profile-name-settings"
                value={currentUser?.name || ""}
                onChange={(e) => {
                  const newName = e.target.value;
                  setCurrentUser(prev => prev ? { ...prev, name: newName } : null);
                }}
                className="bg-black border-zinc-900 text-zinc-300 text-xs"
              />
            </div>
          </Card>

          <Card className="bg-black border-zinc-900 p-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">Sandbox Presentation Sandbox</h3>
            <p className="text-xs text-zinc-500 leading-relaxed mb-4 font-sans">
              Toggle Demo Mode to seed 35 infrastructure reports across campus sectors. Disable to start from a blank live feed.
            </p>
            <div className="flex items-center gap-4">
              <Button
                id="demo-mode-toggle"
                onClick={() => setDemoMode(!demoMode)}
                className={`font-bold text-xs h-9 ${demoMode ? "bg-white text-black hover:bg-zinc-200" : "bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-950"}`}
              >
                {demoMode ? "Sandbox Sandbox: Active" : "Activate sandbox"}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // 9. HELP TAB
  function renderHelpTab() {
    return (
      <div className="flex flex-col gap-6 max-w-2xl">
        <div>
          <h2 className="text-sm font-black uppercase tracking-wider text-white font-heading">AI Framework Guide</h2>
          <p className="text-xs text-zinc-500 mt-1">Documentation about classification models, duplicate verification, and audit logs.</p>
        </div>

        <div className="flex flex-col gap-4 font-sans">
          <Card className="bg-black border-zinc-900 p-5">
            <h3 className="text-xs font-bold text-white uppercase mb-2">Structured Gemini Parsing</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              When tickets are logged, the system formats data to parse parameters. Gemini estimates priorities, categories, resolution timelines, and assigned departments based on standard few-shot templates.
            </p>
          </Card>

          <Card className="bg-black border-zinc-900 p-5">
            <h3 className="text-xs font-bold text-white uppercase mb-2">Proximity Interception</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              To save crew resources, coordinate checks detect identical categories reported within 100 meters. Overlapping complaints are held, warning citizens before duplicate tickets are saved.
            </p>
          </Card>

          <Card className="bg-black border-zinc-900 p-5">
            <h3 className="text-xs font-bold text-white uppercase mb-2">Transparent Audit Logs</h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              All status advancements made by municipal operators require explicit explanations. Rationale statements are appended to individual ticket files, providing citizens with a clear log of repair progress.
            </p>
          </Card>
        </div>
      </div>
    );
  }
}

// Active Location Header Helper
function activeLocationText(tab: string) {
  if (tab === "dashboard" || tab === "map") return "Bhimavaram SVEC Sectors";
  if (tab === "report") return "New Report Ingestion";
  if (tab === "analytics") return "Department Caseloads";
  return "Community Feed Connected";
}
