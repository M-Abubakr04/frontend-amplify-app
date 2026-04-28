import type { LucideIcon } from "lucide-react";

export interface AppSidebarSection {
  title: string;
  items: { icon: LucideIcon; label: string; href: string }[];
}

export interface AppSidebarProps {
  className?: string;
  isMobile?: boolean;
  onClose?: () => void;
}
