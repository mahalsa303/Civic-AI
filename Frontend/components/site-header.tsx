"use client"

import * as React from "react"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Bell, Search, MapPin, Sun, Moon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover"
import { Notification } from "@/app/data"

interface SiteHeaderProps {
  activeTab?: string
  searchTerm?: string
  setSearchTerm?: (term: string) => void
  notifications?: Notification[]
  setNotifications?: React.Dispatch<React.SetStateAction<Notification[]>>
  theme?: "dark" | "light"
  toggleTheme?: () => void
}

export function SiteHeader({
  activeTab = "dashboard",
  searchTerm = "",
  setSearchTerm = () => {},
  notifications = [],
  setNotifications = () => {},
  theme = "dark",
  toggleTheme = () => {},
}: SiteHeaderProps) {

  // Active Location Header Text Helper
  const getHeaderLocationText = (tab: string) => {
    if (tab === "dashboard" || tab === "map") return " Bhimavaram SVEC Sectors";
    if (tab === "report") return " New Report Ingestion";
    if (tab === "analytics") return " Department Caseloads";
    return "🌐 Community Feed Connected";
  }

  const getHeaderTitle = (tab: string) => {
    const titles: { [key: string]: string } = {
      dashboard: "Dashboard",
      report: "Report Issue",
      "my-reports": "My Reports",
      map: "Community Map",
      analytics: "Caseload Analytics",
      leaderboard: "Contributor Leaderboard",
      announcements: "Announcements & Bulletins",
      settings: "System Settings",
      help: "Help & Documentation",
    }
    return titles[tab] || "CivicAI"
  }

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/15 bg-black px-4 transition-[width,height] ease-linear">
      <div className="flex items-center gap-2">
        <SidebarTrigger className="-ml-1 text-zinc-400 hover:text-white" />
        <Separator
          orientation="vertical"
          className="mx-2 h-4 bg-white/15"
        />
        <h1 className="text-sm font-bold text-white tracking-wide">{getHeaderTitle(activeTab)}</h1>
      </div>

      <div className="flex items-center gap-3">
        {/* Search Input bar */}
        <div className="relative flex items-center bg-zinc-950 border border-white/15 rounded-xl px-2.5 w-28 sm:w-60">
          <Search size={14} className="text-zinc-500 mr-2" />
          <input
            type="text"
            placeholder="Search reports..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent border-none outline-none text-zinc-300 text-xs py-1.5 w-full placeholder-zinc-600"
          />
        </div>

        {/* Active Location tag */}
        <div className="hidden sm:flex items-center gap-1.5 bg-zinc-950 border border-white/15 py-1 px-2.5 rounded-full text-[10px] text-zinc-400">
          <MapPin size={10} className="text-white" />
          <span className="font-semibold">{getHeaderLocationText(activeTab)}</span>
        </div>

        {/* Notification bell Popover */}
        <div className="relative">
          <Popover>
            <PopoverTrigger className="inline-flex items-center justify-center rounded-full text-sm font-medium transition-colors hover:bg-zinc-900/60 h-8 w-8 text-zinc-400 relative cursor-pointer">
              <Bell size={14} />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              )}
            </PopoverTrigger>
            <PopoverContent className="w-72 bg-black border border-white/15 p-0 text-zinc-200">
              <div className="p-2.5 border-b border-white/15 flex justify-between items-center bg-black">
                <h4 className="font-bold text-[10px] uppercase tracking-wider text-zinc-500">System Logs</h4>
                <button 
                  onClick={() => setNotifications([])} 
                  className="text-[9px] text-white hover:underline font-bold"
                >
                  Clear all
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-zinc-600">No active alerts logged</div>
                ) : (
                  notifications.map(notif => (
                    <div key={notif.id} className="p-2.5 border-b border-white/10 hover:bg-zinc-900/20">
                      <div className="flex justify-between items-start mb-0.5">
                        <strong className="text-[11px] text-zinc-300">
                          {notif.type === "success" ? "[OK] " : "[INFO] "}
                          {notif.title}
                        </strong>
                        <span className="text-[8px] text-zinc-500">{notif.timestamp}</span>
                      </div>
                      <p className="text-[10px] text-zinc-400 leading-normal">{notif.message}</p>
                    </div>
                  ))
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Theme select */}
        <Button variant="ghost" size="icon" onClick={toggleTheme} className="text-zinc-400 hover:text-white h-8 w-8">
          {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
        </Button>
      </div>
    </header>
  )
}
