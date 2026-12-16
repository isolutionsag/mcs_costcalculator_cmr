
import { BrandMark } from "@/components/ui/brand-mark";
import { cn } from "@/lib/cn";
import { ICON_STROKE } from "@/lib/icons";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Briefcase,
  Calculator,
  Check,
  ChevronsUpDown,
  Package,
  Settings,
  Sparkles,
  User,
  Workflow,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

export type NavItemId =
  | "kalkulation"
  | "presales"
  | "presales-ai"
  | "presales-prozess"
  | "ai"
  | "produkte"
  | "profil"
  | "einstellungen";

export interface NavItem {
  id: NavItemId;
  label: string;
  href: string;
  icon: React.ReactNode;
}

type AppId = "kalkulation" | "presales";

interface AppEntry {
  id: AppId;
  label: string;
  href: string;
  homeId: NavItemId;
  icon: React.ReactNode;
}

const apps: AppEntry[] = [
  {
    id: "kalkulation",
    label: "Cost Calculator",
    href: "/kalkulation",
    homeId: "kalkulation",
    icon: <Calculator strokeWidth={ICON_STROKE} />,
  },
  {
    id: "presales",
    label: "Presales",
    href: "/presales",
    homeId: "presales",
    icon: <Briefcase strokeWidth={ICON_STROKE} />,
  },
];

const APP_STORAGE_KEY = "mcs-aktive-app";

const itemsByApp: Record<AppId, NavItem[]> = {
  kalkulation: [
    {
      id: "kalkulation",
      label: "Kalkulation",
      href: "/kalkulation",
      icon: <Calculator strokeWidth={ICON_STROKE} />,
    },
    {
      id: "ai",
      label: "AI",
      href: "/ai",
      icon: <Sparkles strokeWidth={ICON_STROKE} />,
    },
    {
      id: "produkte",
      label: "Produkte",
      href: "/produkte",
      icon: <Package strokeWidth={ICON_STROKE} />,
    },
  ],
  presales: [
    {
      id: "presales",
      label: "Opportunity",
      href: "/presales",
      icon: <Briefcase strokeWidth={ICON_STROKE} />,
    },
    {
      id: "presales-ai",
      label: "AI",
      href: "/presales/ai",
      icon: <Sparkles strokeWidth={ICON_STROKE} />,
    },
    {
      id: "presales-prozess",
      label: "Prozess",
      href: "/presales/prozess",
      icon: <Workflow strokeWidth={ICON_STROKE} />,
    },
  ],
};

function appOfItem(id: NavItemId): AppId | null {
  if (id === "presales" || id === "presales-ai" || id === "presales-prozess") {
    return "presales";
  }
  if (id === "kalkulation" || id === "ai" || id === "produkte") return "kalkulation";
  return null;
}

function appForPath(pathname: string): AppId | null {
  if (pathname === "/presales" || pathname.startsWith("/presales/")) return "presales";
  if (
    pathname === "/kalkulation" ||
    pathname.startsWith("/kalkulation/") ||
    pathname === "/ai" ||
    pathname.startsWith("/ai/") ||
    pathname === "/produkte" ||
    pathname.startsWith("/produkte/")
  ) {
    return "kalkulation";
  }
  return null;
}

function storedApp(): AppId {
  try {
    return sessionStorage.getItem(APP_STORAGE_KEY) === "presales"
      ? "presales"
      : "kalkulation";
  } catch {
    return "kalkulation";
  }
}

const secondaryItems: NavItem[] = [
  {
    id: "profil",
    label: "Profil",
    href: "/profil",
    icon: <User strokeWidth={ICON_STROKE} />,
  },
  {
    id: "einstellungen",
    label: "Einstellungen",
    href: "/einstellungen",
    icon: <Settings strokeWidth={ICON_STROKE} />,
  },
];

export interface NavProps {
  activeId?: NavItemId;
  className?: string;
  /** Anzeige unter dem Profil-Eintrag (Power Apps Player). */
  userLabel?: string | null;
  /** Für Showcase: Klick auf Nav-Items ohne Routing. */
  onNavigate?: (id: NavItemId) => void;
}

function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  onNavigate?: (id: NavItemId) => void;
}) {
  const classes = cn(
    "flex min-control w-full items-center gap-3 rounded-sm px-3 text-body transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet",
    active
      ? "bg-surface-sunken font-medium text-ink"
      : "text-ink-muted hover:bg-surface-sunken hover:text-ink",
  );

  if (onNavigate) {
    return (
      <button
        type="button"
        className={classes}
        aria-current={active ? "page" : undefined}
        onClick={() => onNavigate(item.id)}
      >
        <span className="inline-flex shrink-0 [&_svg]:size-5" aria-hidden>
          {item.icon}
        </span>
        {item.label}
      </button>
    );
  }

  return (
    <Link
      to={item.href}
      className={classes}
      aria-current={active ? "page" : undefined}
    >
      <span className="inline-flex shrink-0 [&_svg]:size-5" aria-hidden>
        {item.icon}
      </span>
      {item.label}
    </Link>
  );
}

export function Nav({ activeId, className, userLabel, onNavigate }: NavProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [appChoice, setAppChoice] = useState<AppId>(() => appForPath(pathname) ?? storedApp());

  useEffect(() => {
    const known = onNavigate
      ? activeId
        ? appOfItem(activeId)
        : null
      : appForPath(pathname);
    if (!known) return;
    setAppChoice(known);
  }, [activeId, onNavigate, pathname]);

  useEffect(() => {
    if (onNavigate) return;
    try {
      sessionStorage.setItem(APP_STORAGE_KEY, appChoice);
    } catch {
      // Privater Modus ohne Storage bleibt bei der Route.
    }
  }, [appChoice, onNavigate]);

  const app = apps.find((entry) => entry.id === appChoice) ?? apps[0];

  function openApp(next: AppEntry) {
    setAppChoice(next.id);
    if (onNavigate) {
      onNavigate(next.homeId);
      return;
    }
    navigate(next.href);
  }

  const resolveActive = (item: NavItem) => {
    if (activeId !== undefined) return activeId === item.id;
    if (item.href === "/presales") {
      if (pathname === "/presales") return true;
      if (!pathname.startsWith("/presales/")) return false;
      const rest = pathname.slice("/presales/".length);
      return (
        rest !== "ai" &&
        !rest.startsWith("ai/") &&
        rest !== "prozess" &&
        !rest.startsWith("prozess/")
      );
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <aside
      className={cn(
        "flex h-full w-[var(--nav-width)] flex-col bg-surface-muted",
        className,
      )}
      aria-label="Hauptnavigation"
    >
      <div className="border-b border-line p-3">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            className="flex w-full items-center gap-3 rounded-sm px-1 py-2 text-left transition-colors hover:bg-surface-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
            aria-label="App wechseln"
          >
            <BrandMark size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block text-h2 text-ink">MCS</span>
              <span className="block truncate text-caption text-ink-muted">{app.label}</span>
            </span>
            <ChevronsUpDown
              className="size-4 shrink-0 text-ink-muted"
              strokeWidth={ICON_STROKE}
              aria-hidden
            />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              sideOffset={6}
              align="start"
              className="z-50 w-56 overflow-hidden rounded-md border border-line bg-surface p-1 shadow-pop"
            >
              <p className="px-3 py-2 text-caption text-ink-muted">Apps</p>
              {apps.map((entry) => {
                const current = entry.id === app.id;
                return (
                  <DropdownMenu.Item
                    key={entry.id}
                    onSelect={() => openApp(entry)}
                    className={cn(
                      "flex min-control cursor-pointer items-center gap-2 rounded-sm px-3 text-body text-ink outline-none data-[highlighted]:bg-surface-muted",
                      current && "bg-surface-sunken font-medium",
                    )}
                  >
                    <span className="inline-flex shrink-0 [&_svg]:size-5" aria-hidden>
                      {entry.icon}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                    {current ? (
                      <Check
                        className="size-4 shrink-0 text-ink"
                        strokeWidth={ICON_STROKE}
                        aria-hidden
                      />
                    ) : null}
                  </DropdownMenu.Item>
                );
              })}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Bereiche">
        {itemsByApp[app.id].map((item) => (
          <NavLink
            key={item.id}
            item={item}
            active={resolveActive(item)}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <div className="mt-auto border-t border-line p-3">
        <nav className="flex flex-col gap-1" aria-label="Konto">
          {secondaryItems.map((item) => (
            <NavLink
              key={item.id}
              item={item}
              active={resolveActive(item)}
              onNavigate={onNavigate}
            />
          ))}
        </nav>
        {userLabel ? (
          <p className="mt-3 truncate px-3 text-caption text-ink-muted" title={userLabel}>
            {userLabel}
          </p>
        ) : null}
      </div>
    </aside>
  );
}
