import { useEffect, useState } from "react";
import { Nav } from "@/components/ui";
import type { NavItemId } from "@/components/ui";
import { getApi } from "@/lib/api";
import { cn } from "@/lib/cn";

export function AppShell({
  children,
  activeNav,
  className,
}: {
  children: React.ReactNode;
  activeNav?: NavItemId;
  className?: string;
}) {
  const [userLabel, setUserLabel] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const user = await getApi().getCurrentUser();
        setUserLabel(user.fullName || user.email);
      } catch {
        setUserLabel(null);
      }
    })();
  }, []);

  return (
    <div className="flex min-h-screen bg-surface">
      <div className="sticky top-0 h-screen shrink-0">
        <Nav activeId={activeNav} userLabel={userLabel} />
      </div>
      <div className={cn("min-w-0 flex-1", className)}>{children}</div>
    </div>
  );
}
