"use client";

import { useAuth } from "@/context/auth";
import { BreadcrumbProvider, useBreadcrumb } from "@/context/breadcrumb";
import { ChevronRight, Home } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DashboardHeader, DashboardSidebar } from "@/components/dashboard";
import ChatbotPopup from "@/components/common/ChatbotPopup";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { notificationService } from "@/services/notifications";
import { logger } from "@/lib/utils/logger";
import AuthGuard from "@/components/auth/AuthGuard";

function DashboardContent({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const { customSegments, onParentClick } = useBreadcrumb();

  // Initialize unread count
  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const count = await notificationService.getUnreadCount();
        setUnreadCount(count);
      } catch (err) {
        logger.error("Failed to fetch unread count", err);
      }
    };
    fetchUnreadCount();

    // Poll for updates every 30 seconds
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);



  // Get breadcrumb items
  const getBreadcrumbs = () => {
    const pathSegments = pathname.split('/').filter(Boolean);
    const breadcrumbs = [];
    
    // UUID pattern to detect dynamic route segments that should be replaced by custom segments
    const uuidPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
    
    // Segments that are child routes and should be skipped when custom segments provide the real names
    const skipSegments = ['campaigns', 'create', 'edit'];

    let currentPath = '';
    let foundFirstIdSegment = false;
    
    for (const segment of pathSegments) {
      currentPath += `/${segment}`;
      
      // Always skip UUID-like segments - never show them in breadcrumbs
      if (uuidPattern.test(segment)) {
        foundFirstIdSegment = true;
        continue;
      }
      
      // After finding first ID segment, skip remaining path segments when custom segments are present
      // This avoids duplication like "Campaigns" appearing in both path and custom segments
      if (customSegments.length > 0 && foundFirstIdSegment && skipSegments.includes(segment.toLowerCase())) {
        continue;
      }
      
      // Basic formatting for breadcrumb names from URL segments
      const name = segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' ');

      breadcrumbs.push({
        name,
        href: currentPath,
        isLast: currentPath === pathname && customSegments.length === 0
      });
    }

    // Add custom segments (e.g., client name when viewing details)
    customSegments.forEach((segment, index) => {
      breadcrumbs.push({
        name: segment.name,
        href: segment.href || undefined,
        isLast: index === customSegments.length - 1
      });
    });

    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  const isFullHeightPage = pathname.startsWith('/dashboard/docs') || pathname.startsWith('/dashboard/inbox');

  return (
    <div className="flex h-screen bg-[#F8F8FA]">
      <DashboardSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader unreadCount={unreadCount} setUnreadCount={setUnreadCount}>
          <nav className="flex items-center gap-1 text-xs">
            {breadcrumbs.map((crumb, index) => {
              const isParentOfCustom = customSegments.length > 0 && index === breadcrumbs.length - customSegments.length - 1;
              const isFirst = index === 0;
              return (
                <div key={crumb.href || crumb.name} className="flex items-center gap-1">
                  {!isFirst && <ChevronRight size={12} className="text-[#E5E7EB]" />}
                  {crumb.isLast ? (
                    <span className="font-medium text-[#0F172A]" aria-current="page">{crumb.name}</span>
                  ) : isParentOfCustom && onParentClick ? (
                    <button
                      onClick={onParentClick}
                      className="text-[#94A3B8] hover:text-[#475569] transition"
                    >
                      {crumb.name}
                    </button>
                  ) : (
                    <Link href={crumb.href || "#"} className="text-[#94A3B8] hover:text-[#475569] transition">
                      {crumb.name}
                    </Link>
                  )}
                </div>
              );
            })}
          </nav>
        </DashboardHeader>

        <main className={`flex-1 ${isFullHeightPage ? 'overflow-hidden p-0 flex flex-col' : 'overflow-x-hidden overflow-y-auto p-5'} bg-[#F8F8FA]`}>
          <ErrorBoundary>
            {children}
          </ErrorBoundary>
        </main>
      </div>

      <ChatbotPopup />
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <BreadcrumbProvider>
        <DashboardContent>{children}</DashboardContent>
      </BreadcrumbProvider>
    </AuthGuard>
  );
}
