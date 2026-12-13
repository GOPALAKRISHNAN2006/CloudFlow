import { useEffect, useState, type ReactNode } from "react";

import { Header, MainContent, Sidebar } from "@/components/layout";
import type { BreadcrumbItem } from "@/types/design";
import type { UserRole } from "@/types/roles";

export interface DashboardLayoutProps {
  breadcrumbs: BreadcrumbItem[];
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  previewRole?: UserRole;
  children: ReactNode;
}

function getInitialCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  return window.innerWidth >= 768 && window.innerWidth < 1024;
}

export function DashboardLayout({
  breadcrumbs,
  searchQuery = "",
  onSearchChange,
  previewRole,
  children,
}: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    getInitialCollapsed
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="flex min-h-screen bg-surface-canvas text-ink-primary">
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        previewRole={previewRole}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          breadcrumbs={breadcrumbs}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobileMenu={() => setMobileOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange ?? (() => {})}
        />

        <MainContent>{children}</MainContent>
      </div>
    </div>
  );
}
