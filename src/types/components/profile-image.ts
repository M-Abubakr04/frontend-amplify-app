import type React from "react";

export interface ProfileImageProps {
  src: string | null | undefined;
  alt: string;
  fill?: boolean;
  className?: string;
  fallback?: React.ReactNode;
}
