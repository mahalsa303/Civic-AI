// CivicAI TypeScript Mock Data & Types

export interface Issue {
  doc_id: string;
  category: string;
  severity: string;
  priority_score: number;
  department: string;
  impact: string;
  suggested_action: string;
  resolution_time: string;
  confidence_score: number;
  duplicate_probability: number;
  estimated_resolution_cost: string;
  official_complaint_summary: string;
  category_explanation: string;
  department_explanation: string;
  priority_explanation: string;
  status: string;
  upvotes: number;
  downvotes: number;
  verification_score: number;
  latitude: number;
  longitude: number;
  reporter: string;
  created_at: string;
  image_url?: string | null;
}

export interface Announcement {
  title: string;
  date: string;
  category: string;
  desc: string;
  badge: string;
  img: string;
  bg: string;
  color: string;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  timestamp: string;
  type: string;
}

export interface Contributor {
  name: string;
  points: number;
  verified_reports: number;
  resolved_reports: number;
  bad_reports: number;
}

export const CATEGORIES_POOL = [
  {
    category: "Road Damage",
    department: "Public Works",
    desc: "Large pothole on college main road.",
    severity: "High",
    priority: 85,
    cost: "$200 - $400",
    resTime: "1-2 days",
    categoryExplanation: "Categorised as Road Damage due to explicit mentions of potholes and road surfaces.",
    departmentExplanation: "Routed to Public Works as they are responsible for municipal road paving and repairs.",
    priorityExplanation: "High priority assigned because an open pothole in a main campus road is an active, immediate safety hazard for commuters."
  },
  {
    category: "Street Lighting",
    department: "Electricity",
    desc: "Flickering street lamp near park.",
    severity: "Medium",
    priority: 60,
    cost: "$50 - $100",
    resTime: "3-5 days",
    categoryExplanation: "Categorised as Street Lighting due to keywords 'lamp', 'light', and 'dark at night'.",
    departmentExplanation: "Routed to Electricity department to check light bulb and wiring hardware details.",
    priorityExplanation: "Medium priority assigned as it creates pedestrian safety issues but doesn't block traffic or cause immediate physical injury."
  },
  {
    category: "Water Supply",
    department: "Water Supply",
    desc: "Water main pipe burst on Hostel road.",
    severity: "High",
    priority: 90,
    cost: "$500 - $1000",
    resTime: "1 day",
    categoryExplanation: "Categorised as Water Supply due to references to pipe burst, main leakage, and water flows.",
    departmentExplanation: "Routed to Water Supply as they hold jurisdiction over municipal plumbing and line inspections.",
    priorityExplanation: "Critical priority assigned because a ruptured water main leads to structural soil damage and waste of primary public resources."
  },
  {
    category: "Sanitation",
    department: "Sanitation",
    desc: "Accumulating garbage pile attracting rodents.",
    severity: "High",
    priority: 75,
    cost: "$100 - $200",
    resTime: "2 days",
    categoryExplanation: "Categorised as Sanitation due to references to waste heaps, garbage piles, and rotting dumpsters.",
    departmentExplanation: "Routed to Sanitation department for refuse collection, transport, and site sanitisation.",
    priorityExplanation: "High priority assigned as decomposing organic waste raises rodent vectors and local public health hazards."
  },
  {
    category: "Traffic & Roads",
    department: "Public Works",
    desc: "Damaged manhole cover in junction.",
    severity: "High",
    priority: 80,
    cost: "$150 - $300",
    resTime: "1-2 days",
    categoryExplanation: "Categorised as Traffic & Roads due to mentions of manholes, junctions, and vehicular blockades.",
    departmentExplanation: "Routed to Public Works who maintain storm drains and local structural concrete road fixtures.",
    priorityExplanation: "High priority assigned because an open manhole cover is a severe falling hazard for pedestrians and damage risk for vehicles."
  },
  {
    category: "Environment",
    department: "Environment",
    desc: "Uprooted tree blocking pedestrian pavement.",
    severity: "Low",
    priority: 40,
    cost: "$80 - $150",
    resTime: "2-3 days",
    categoryExplanation: "Categorised as Environment due to keywords relating to tree blockages, public parks, and green zones.",
    departmentExplanation: "Routed to Environment and Parks division to safely clear foliage and prune branches.",
    priorityExplanation: "Low priority assigned as the tree blocks sidewalk pedestrian traffic but has not damaged utilities or blocked active roadways."
  },
  {
    category: "Public Health",
    department: "Public Health",
    desc: "Stagnant open sewage water drain leaking.",
    severity: "High",
    priority: 88,
    cost: "$300 - $600",
    resTime: "2-3 days",
    categoryExplanation: "Categorised as Public Health due to indicators of leaking sewage, open drains, and airborne foul odors.",
    departmentExplanation: "Routed to Public Health and Safety division to apply chemical treatments and clear drain blocks.",
    priorityExplanation: "Very high priority assigned as sewage backflows expose local residents to direct bio-contaminants and bacterial pathogens."
  }
];

export function generateDemoIssues(): Issue[] {
  const mockReports: Issue[] = [];
  const statuses = ["Open", "Verified", "In Progress", "Resolved"];
  const reporters = ["Ananya Sen", "Ravi Teja", "Sandeep K.", "Priyanka Roy", "Venkatesh P.", "Manoj Kumar"];
  const baseLat = 16.435;
  const baseLon = 81.521;

  for (let idx = 0; idx < 35; idx++) {
    const catInfo = CATEGORIES_POOL[idx % CATEGORIES_POOL.length];
    
    let status = statuses[idx % statuses.length];
    const reporter = reporters[idx % reporters.length];
    
    const latOffset = (((idx * 7) % 21) - 10) * 0.0007;
    const lonOffset = (((idx * 11) % 21) - 10) * 0.0007;
    
    const upvotes = (idx * 3) % 8;
    const downvotes = (idx * 2) % 3;
    
    if (upvotes >= 5 && status === "Open") {
      status = "Verified";
    }
    
    const monthsAgo = idx % 3;
    const day = (idx * 5 % 28) + 1;
    const createdDate = new Date(2026, 5 - monthsAgo, day, 10, 30);

    mockReports.push({
      doc_id: `demo_doc_${idx}`,
      category: catInfo.category,
      severity: catInfo.severity,
      priority_score: catInfo.priority,
      department: catInfo.department,
      impact: `A local ${catInfo.desc.toLowerCase()} affecting residents daily.`,
      suggested_action: `Alert nearest municipal crew to resolve this ${catInfo.category.toLowerCase()} issue.`,
      resolution_time: catInfo.resTime,
      confidence_score: 90 + (idx % 10),
      duplicate_probability: (idx * 4) % 30,
      estimated_resolution_cost: catInfo.cost,
      official_complaint_summary: `OFFICIAL COMPLAINT: ${catInfo.category} defect reported near Bhimavaram sector.`,
      category_explanation: catInfo.categoryExplanation,
      department_explanation: catInfo.departmentExplanation,
      priority_explanation: catInfo.priorityExplanation,
      status: status,
      upvotes: upvotes,
      downvotes: downvotes,
      verification_score: upvotes - downvotes,
      latitude: Number((baseLat + latOffset).toFixed(5)),
      longitude: Number((baseLon + lonOffset).toFixed(5)),
      reporter: reporter,
      created_at: createdDate.toISOString(),
      image_url: null
    });
  }
  
  return mockReports;
}

export const DEFAULT_ANNOUNCEMENTS: Announcement[] = [
  {
    title: "Clean City Drive 🧹",
    date: "June 28, 2026",
    category: "Community",
    desc: "Join our weekend volunteer clean-up drive at SVEC Public Park. Bins and gear provided.",
    badge: "New",
    img: "https://images.unsplash.com/photo-1542362567-b07eac79094d?w=80&h=80&fit=crop",
    bg: "rgba(16, 185, 129, 0.15)",
    color: "#10B981"
  },
  {
    title: "Water Supply Maintenance 🚰",
    date: "June 30, 2026",
    category: "Utility",
    desc: "Scheduled pipeline upgrades. Low water pressure expected between 9 AM and 4 PM in Hostel area.",
    badge: "Important",
    img: "https://images.unsplash.com/photo-1584267326895-d88985f7190a?w=80&h=80&fit=crop",
    bg: "rgba(239, 68, 68, 0.15)",
    color: "#EF4444"
  },
  {
    title: "Traffic Diversion Alert 🚧",
    date: "July 02, 2026",
    category: "Traffic",
    desc: "Road reconstruction near Main Gate. Heavy vehicles diverted via Bypass road.",
    badge: "Warning",
    img: "https://images.unsplash.com/photo-1508349937151-22b68b72d5b1?w=80&h=80&fit=crop",
    bg: "rgba(245, 158, 11, 0.15)",
    color: "#F59E0B"
  },
  {
    title: "Monsoon Preparedness Drive ☔",
    date: "July 05, 2026",
    category: "Disaster Mgmt",
    desc: "Cleaning of storm water drains and canal systems has been initiated. Report clogging immediately via the portal.",
    badge: "Active",
    img: "https://images.unsplash.com/photo-1542013936693-8848e574047a?w=80&h=80&fit=crop",
    bg: "rgba(59, 130, 246, 0.15)",
    color: "#3B82F6"
  },
  {
    title: "Park Beautification & Tree Planting 🌱",
    date: "July 12, 2026",
    category: "Environment",
    desc: "Help plant 500 saplings near SVEC Green campus. Free seeds and saplings distributed. Registrations open.",
    badge: "Join",
    img: "https://images.unsplash.com/photo-1509024644558-2f56ce76c490?w=80&h=80&fit=crop",
    bg: "rgba(109, 40, 217, 0.15)",
    color: "#8B5CF6"
  }
];

export const DEFAULT_NOTIFICATIONS: Notification[] = [
  {
    id: 1,
    title: "Road Repair Scheduled",
    message: "Public Works scheduled repair work for potholes near SVEC Main gate.",
    timestamp: "2 hours ago",
    type: "info"
  },
  {
    id: 2,
    title: "Issue Verified",
    message: "Water leakage report in Hostel Road reached 5 verifications.",
    timestamp: "4 hours ago",
    type: "success"
  },
  {
    id: 3,
    title: "Water Department Update",
    message: "Pipeline inspection completed near Block A. Status updated to resolved.",
    timestamp: "1 day ago",
    type: "info"
  },
  {
    id: 4,
    title: "Complaint Closed",
    message: "Garbage dump report near Park entrance resolved by sanitation department.",
    timestamp: "2 days ago",
    type: "success"
  }
];

export const MOCK_REPUTATION_LEADERBOARD: Contributor[] = [
  { name: "Ananya Sen", points: 125, verified_reports: 8, resolved_reports: 4, bad_reports: 0 },
  { name: "Ravi Teja", points: 95, verified_reports: 5, resolved_reports: 3, bad_reports: 0 },
  { name: "Sandeep K.", points: 65, verified_reports: 4, resolved_reports: 2, bad_reports: 0 },
  { name: "Priyanka Roy", points: 45, verified_reports: 3, resolved_reports: 1, bad_reports: 0 },
  { name: "Venkatesh P.", points: 30, verified_reports: 2, resolved_reports: 1, bad_reports: 0 },
  { name: "Manoj Kumar", points: 15, verified_reports: 1, resolved_reports: 0, bad_reports: 0 }
];
