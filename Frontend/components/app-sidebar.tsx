"use client"

import * as React from "react"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { 
  Home, 
  PlusCircle, 
  Map as MapIcon, 
  BarChart2, 
  Award, 
  Bell, 
  User, 
  Settings as SettingsIcon, 
  HelpCircle, 
  LogOut,
  CommandIcon,
  Shield,
  Briefcase,
  Users
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"

interface AppSidebarProps {
  userRole?: "citizen" | "operator" | "director" | "admin"
  currentUser?: { name: string; points?: number } | null
  activeTab?: string
  setActiveTab?: (tab: string) => void
  handleLogout?: () => void
}

export function AppSidebar({ 
  userRole = "citizen", 
  currentUser = { name: "Ananya Sen", points: 125 }, 
  activeTab = "dashboard", 
  setActiveTab = () => {}, 
  handleLogout = () => {}, 
  ...props 
}: AppSidebarProps & React.ComponentProps<typeof Sidebar>) {
  
  // Navigation Items (Filtered by RBAC Role permissions)
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: Home, roles: ["citizen", "operator", "director"] },
    { id: "report", label: "Report Issue", icon: PlusCircle, roles: ["citizen"] },
    { id: "my-reports", label: "My Reports", icon: User, roles: ["citizen"] },
    { id: "map", label: "Community Map", icon: MapIcon, roles: ["citizen", "operator", "director"] },
    { id: "analytics", label: "Analytics", icon: BarChart2, roles: ["operator", "director"] },
    { id: "leaderboard", label: "Leaderboard", icon: Award, roles: ["citizen", "director"] },
    { id: "announcements", label: "Announcements", icon: Bell, roles: ["citizen", "operator", "director"] },
    { id: "settings", label: "Settings", icon: SettingsIcon, roles: ["citizen", "operator", "director"] },
    { id: "help", label: "Help & AI", icon: HelpCircle, roles: ["citizen", "operator", "director"] },
  ]

  const filteredItems = navItems.filter(item => userRole === "admin" || (item.roles as string[]).includes(userRole))

  return (
    <Sidebar collapsible="offcanvas" className="bg-black border-r border-white/15" {...props}>
      <SidebarHeader className="border-b border-white/15 px-4 py-3.5">
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-base border border-white/20">
                
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-extrabold text-white leading-tight">CivicAI</span>
                <span className="text-[9px] text-zinc-400 font-bold uppercase tracking-wider">{userRole} portal</span>
              </div>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3 flex flex-col gap-1">
        {filteredItems.map((item) => {
          const Icon = item.icon
          const active = activeTab === item.id
          return (
            <SidebarMenuItem key={item.id} className="list-none">
              <SidebarMenuButton
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center px-3 py-2.5 rounded-full font-semibold text-left text-xs transition-colors duration-150 cursor-pointer ${
                  active 
                    ? "bg-white text-black hover:bg-white/90" 
                    : "text-zinc-400 hover:bg-zinc-900/60 hover:text-white"
                }`}
              >
                <Icon size={14} className="mr-2.5" />
                <span>{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarContent>

      <SidebarFooter className="border-t border-white/15 p-4 flex flex-col gap-3">
        <div className="bg-zinc-950 border border-white/15 rounded-2xl p-2.5">
          <span className="text-[9px] text-zinc-500 uppercase tracking-wider block mb-0.5">Signed in as</span>
          <div className="flex items-center justify-between">
            <strong className="text-xs text-zinc-300 font-bold block truncate max-w-[110px]">
              {currentUser?.name}
            </strong>
            {userRole === "citizen" && (
              <Badge className="bg-white/10 text-white border border-white/20 px-1 py-0 text-[9px] font-bold">
                {currentUser?.points} pts
              </Badge>
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="w-full text-zinc-400 hover:text-white hover:bg-zinc-900 justify-start text-xs h-8"
        >
          <LogOut size={12} className="mr-2" />
          Sign Out
        </Button>
      </SidebarFooter>
    </Sidebar>
  )
}
