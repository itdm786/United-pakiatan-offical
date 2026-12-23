"use client";

import type { ReactNode } from "react";
import { useSite } from "./SiteContext";

interface JoinButtonProps {
  children: ReactNode;
  title?: string;
  className?: string;
}

export function JoinButton({ children, title, className = "" }: JoinButtonProps) {
  const { openJoinModal } = useSite();
  return (
    <button
      type="button"
      onClick={() => openJoinModal(title || "Join the Movement")}
      className={className}
    >
      {children}
    </button>
  );
}
