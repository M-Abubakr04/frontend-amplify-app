"use client";

import { useEffect } from "react";
import { AppSidebar } from "./app-sidebar";
import { motion, AnimatePresence } from "framer-motion";

import type { MobileSidebarProps } from "@/types/components/mobile-sidebar";

export function MobileSidebar({ isOpen, onClose }: MobileSidebarProps) {
  // Prevent body scroll when sidebar is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm md:hidden"
          />

          {/* Sidebar Panel */}
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 left-0 z-[70] w-[180px] md:hidden"
          >
            <AppSidebar
              isMobile
              onClose={onClose}
              className="flex h-full w-full flex-col border-r border-slate-200 bg-slate-100 text-slate-600"
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
