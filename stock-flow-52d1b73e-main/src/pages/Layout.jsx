
import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Package, LayoutDashboard, Boxes, Tag, MapPin, Briefcase, FileText, AlertTriangle, Users, Settings, Calendar, X, Clock, LogOut } from "lucide-react";
import { User } from "@/api/entities";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import CosmoChatbot from "./components/CosmoChatbot";

export default function Layout({ children }) {
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await User.me();
        setCurrentUser(user);
      } catch (error) {
        console.warn("User not authenticated or error fetching user:", error);
        setCurrentUser(null);
      } finally {
        setLoadingUser(false);
      }
    };
    fetchUser();
  }, []);

  const getUserAccessLevel = () => {
    if (!currentUser) return 'user';
    return currentUser.access_level || currentUser.role || 'user';
  };

  const hasAccess = (allowedLevels) => {
    const accessLevel = getUserAccessLevel();
    return allowedLevels.includes(accessLevel);
  };

  const handleLogout = async () => {
    try {
      await User.logout();
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const isLandscapeMonitor = location.pathname === createPageUrl("LandscapeMonitor");
  const isEquipmentMonitor = location.pathname === createPageUrl("EquipmentMonitor");
  const hideNavigation = isLandscapeMonitor || isEquipmentMonitor;

  const navigationItems = [
    {
      title: "Inventory Dashboard",
      url: createPageUrl("Dashboard"),
      icon: LayoutDashboard,
      allowedLevels: ['admin', 'manager']
    },
    {
      title: "Inventory",
      url: createPageUrl("Inventory"),
      icon: Boxes,
      allowedLevels: ['admin', 'manager', 'user']
    },
    {
      title: "Consumption Report",
      url: createPageUrl("ConsumptionReport"),
      icon: FileText,
      allowedLevels: ['admin', 'manager']
    },
    {
      title: "Low Stock Report",
      url: createPageUrl("LowStockReport"),
      icon: AlertTriangle,
      allowedLevels: ['admin', 'manager']
    }
  ];

  const projectManagementItems = [
    {
      title: "Jobs",
      url: createPageUrl("Jobs"),
      icon: Briefcase,
      allowedLevels: ['admin', 'manager', 'user']
    },
    {
      title: "Landscape Schedule",
      url: createPageUrl("LandscapeSchedule"),
      icon: Calendar,
      allowedLevels: ['admin', 'manager', 'user']
    },
    {
      title: "Landscape Monitor",
      url: createPageUrl("LandscapeMonitor"),
      icon: Calendar,
      allowedLevels: ['admin', 'manager', 'user']
    },
    {
      title: "Crew Schedule Delay",
      url: createPageUrl("CrewScheduleDelay"),
      icon: Clock,
      allowedLevels: ['admin', 'manager']
    }
  ];

  const equipmentItems = [
    {
      title: "Equipment Management",
      url: createPageUrl("EquipmentManagement"),
      icon: Package,
      allowedLevels: ['admin', 'manager']
    },
    {
      title: "Equipment Monitor",
      url: createPageUrl("EquipmentMonitor"),
      icon: AlertTriangle,
      allowedLevels: ['admin', 'manager']
    }
  ];

  const settingsItems = [
    {
      title: "Categories",
      url: createPageUrl("Categories"),
      icon: Tag,
      allowedLevels: ['admin', 'manager']
    },
    {
      title: "Locations",
      url: createPageUrl("Locations"),
      icon: MapPin,
      allowedLevels: ['admin', 'manager']
    },
    {
      title: "Zones",
      url: createPageUrl("ZoneManagement"),
      icon: MapPin,
      allowedLevels: ['admin', 'manager']
    },
    {
      title: "Suppliers",
      url: createPageUrl("Suppliers"),
      icon: Users,
      allowedLevels: ['admin', 'manager']
    },
    {
      title: "Inventory Reconciliation",
      url: createPageUrl("InventoryReconciliation"),
      icon: Settings,
      allowedLevels: ['admin']
    },
    {
      title: "Zone-Location Sync",
      url: createPageUrl("ZoneLocationSync"),
      icon: Settings,
      allowedLevels: ['admin']
    },
    {
      title: "User Management",
      url: createPageUrl("UserManagement"),
      icon: Users,
      allowedLevels: ['admin', 'manager']
    },
    {
      title: "Crews",
      url: createPageUrl("CrewManagement"),
      icon: Users,
      allowedLevels: ['admin', 'manager']
    }
  ];

  if (loadingUser) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  const getAccessLevelDisplay = () => {
    const level = getUserAccessLevel();
    if (level === 'admin') return 'Administrator';
    if (level === 'manager') return 'Manager';
    return 'General User';
  };

  const getUserDisplayName = () => {
    if (!currentUser) return 'User';
    return currentUser.display_name || currentUser.full_name || 'User';
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full" style={{ backgroundColor: '#f8fafc' }}>
        <style>{`
          :root {
            --navy-900: #0f172a;
            --navy-800: #1e293b;
            --navy-700: #334155;
            --amber-500: #f59e0b;
            --amber-600: #d97706;
          }
        `}</style>
        
        {!hideNavigation && (
          <Sidebar className="border-r border-gray-200" style={{ backgroundColor: 'var(--navy-900)' }}>
            <SidebarHeader className="border-b border-gray-700 p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Package className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-green-500 text-lg font-bold">COSMOS</h2>
                  <p className="text-xs text-gray-400">Management System</p>
                </div>
              </div>
            </SidebarHeader>
            
            <SidebarContent className="p-3">
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarMenu className="space-y-1">
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        asChild
                        className={`transition-all duration-200 rounded-lg ${
                          location.pathname === createPageUrl("Home") 
                            ? 'bg-amber-500 text-white shadow-md' 
                            : 'text-gray-300 hover:bg-navy-800 hover:text-white'
                        }`}
                      >
                        <Link to={createPageUrl("Home")} className="flex items-center gap-3 px-4 py-3">
                          <LayoutDashboard className="w-5 h-5" />
                          <span className="font-medium">Home</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>

              <SidebarGroup>
                <SidebarGroupLabel className="text-xs font-medium text-gray-400 uppercase tracking-wider px-3 py-2">
                  Inventory
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu className="space-y-1">
                    {navigationItems.filter((item) => hasAccess(item.allowedLevels)).map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          className={`transition-all duration-200 rounded-lg ${
                            location.pathname === item.url 
                              ? 'bg-amber-500 text-white shadow-md' 
                              : 'text-gray-300 hover:bg-navy-800 hover:text-white'
                          }`}
                        >
                          <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                            <item.icon className="w-5 h-5" />
                            <span className="font-medium">{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>

              {projectManagementItems.filter((item) => hasAccess(item.allowedLevels)).length > 0 && (
                <SidebarGroup>
                  <SidebarGroupLabel className="text-xs font-medium text-gray-400 uppercase tracking-wider px-3 py-2">
                    Project Management
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu className="space-y-1">
                      {projectManagementItems.filter((item) => hasAccess(item.allowedLevels)).map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            asChild
                            className={`transition-all duration-200 rounded-lg ${
                              location.pathname === item.url 
                                ? 'bg-amber-500 text-white shadow-md' 
                                : 'text-gray-300 hover:bg-navy-800 hover:text-white'
                            }`}
                          >
                            <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                              <item.icon className="w-5 h-5" />
                              <span className="font-medium">{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              )}

              {equipmentItems.filter((item) => hasAccess(item.allowedLevels)).length > 0 && (
                <SidebarGroup>
                  <SidebarGroupLabel className="text-xs font-medium text-gray-400 uppercase tracking-wider px-3 py-2">
                    Equipment
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu className="space-y-1">
                      {equipmentItems.filter((item) => hasAccess(item.allowedLevels)).map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            asChild
                            className={`transition-all duration-200 rounded-lg ${
                              location.pathname === item.url 
                                ? 'bg-amber-500 text-white shadow-md' 
                                : 'text-gray-300 hover:bg-navy-800 hover:text-white'
                            }`}
                          >
                            <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                              <item.icon className="w-5 h-5" />
                              <span className="font-medium">{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              )}

              {settingsItems.filter((item) => hasAccess(item.allowedLevels)).length > 0 && (
                <SidebarGroup>
                  <SidebarGroupLabel className="text-xs font-medium text-gray-400 uppercase tracking-wider px-3 py-2">
                    Settings
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu className="space-y-1">
                      {settingsItems.filter((item) => hasAccess(item.allowedLevels)).map((item) => (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            asChild
                            className={`transition-all duration-200 rounded-lg ${
                              location.pathname === item.url 
                                ? 'bg-amber-500 text-white shadow-md' 
                                : 'text-gray-300 hover:bg-navy-800 hover:text-white'
                            }`}
                          >
                            <Link to={item.url} className="flex items-center gap-3 px-4 py-3">
                              <item.icon className="w-5 h-5" />
                              <span className="font-medium">{item.title}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              )}
            </SidebarContent>

            <SidebarFooter className="border-t border-gray-700 p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-navy-700 rounded-full flex items-center justify-center">
                  <span className="text-amber-500 font-semibold text-sm">
                    {getUserDisplayName().charAt(0) || 'U'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-white text-sm truncate">
                    {getUserDisplayName()}
                  </p>
                  <p className="text-xs text-gray-400 truncate">
                    {getAccessLevelDisplay()}
                  </p>
                </div>
              </div>
              <Button
                onClick={handleLogout}
                variant="outline"
                className="w-full border-gray-600 text-gray-300 hover:bg-navy-800 hover:text-white"
                size="sm"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </SidebarFooter>
          </Sidebar>
        )}

        <main className="flex-1 flex flex-col">
          {!hideNavigation && (
            <header className="bg-white border-b border-gray-200 px-6 py-4 md:hidden">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="hover:bg-gray-100 p-2 rounded-lg transition-colors duration-200" />
                <h1 className="text-green-500 text-lg font-bold text-center">Carrington Lawn and Landscape</h1>
              </div>
            </header>
          )}

          <div className="flex-1 overflow-auto">
            {React.cloneElement(children, { currentUser })}
          </div>
        </main>

        {!hideNavigation && <CosmoChatbot />}
      </div>
    </SidebarProvider>
  );
}
