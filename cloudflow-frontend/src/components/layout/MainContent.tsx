import type { ReactNode } from "react";

import { cn } from "@/utils/cn";

export interface MainContentProps {
  children: ReactNode;
  className?: string;
}

export function MainContent({ children, className }: MainContentProps) {
  return (
    <main
      id="main-content"
      className={cn(
        "flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8",
        className
      )}
    >
      <div className="mx-auto w-full max-w-[1440px]">{children}</div>
    </main>
  );
}
