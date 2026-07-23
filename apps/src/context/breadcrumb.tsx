"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface BreadcrumbItem {
  name: string;
  href?: string;
  onClick?: () => void;
}

interface BreadcrumbContextType {
  customSegments: BreadcrumbItem[];
  setCustomSegments: (segments: BreadcrumbItem[]) => void;
  clearCustomSegments: () => void;
  // Handler for when parent breadcrumb is clicked (e.g., "Clients" when viewing details)
  onParentClick?: () => void;
  setOnParentClick: (handler: (() => void) | undefined) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextType | undefined>(undefined);

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [customSegments, setCustomSegments] = useState<BreadcrumbItem[]>([]);
  const [onParentClick, setOnParentClick] = useState<(() => void) | undefined>(undefined);

  const clearCustomSegments = () => setCustomSegments([]);

  return (
    <BreadcrumbContext.Provider value={{ 
      customSegments, 
      setCustomSegments, 
      clearCustomSegments,
      onParentClick,
      setOnParentClick
    }}>
      {children}
    </BreadcrumbContext.Provider>
  );
}

export function useBreadcrumb() {
  const context = useContext(BreadcrumbContext);
  if (!context) {
    throw new Error("useBreadcrumb must be used within a BreadcrumbProvider");
  }
  return context;
}
