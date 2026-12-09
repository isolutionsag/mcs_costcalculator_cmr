
import { BrandMark } from "@/components/ui/brand-mark";
import { cn } from "@/lib/cn";
import { ICON_STROKE } from "@/lib/icons";
import { Calculator, Mic, Package, Settings, Sparkles, User } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

export type NavItemId =
  | "kalkulation"
  | "ai"
  | "live"
  | "produkte"
  | "profil"
  | "einstellungen";

export interface NavItem {
  id: NavItemId;
  label: string;
  href: string;
  icon: React.ReactNode;
}

const primaryItems: NavItem[] = [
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
    id: "live",
    label: "Live-Gespräch",
    href: "/live",
    icon: <Mic strokeWidth={ICON_STROKE} />,
  },
  {
    id: "produkte",
    label: "Produkte",
    href: "/produkte",
    icon: <Package strokeWidth={ICON_STROKE} />,
  },
];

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

  const resolveActive = (id: NavItemId) => {
    if (activeId !== undefined) return activeId === id;
    return pathname === `/${id}` || pathname.startsWith(`/${id}/`);
  };

  return (
    <aside
      className={cn(
        "flex h-full w-[var(--nav-width)] flex-col bg-surface-muted",
        className,
      )}
      aria-label="Hauptnavigation"
    >
      <div className="flex items-center gap-3 border-b border-line px-4 py-5">
        <BrandMark size="sm" />
        <div className="min-w-0">
          <p className="text-h2 text-ink">MCS</p>
          <p className="text-caption text-ink-muted">Cost Calculator</p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Bereiche">
        {primaryItems.map((item) => (
          <NavLink
            key={item.id}
            item={item}
            active={resolveActive(item.id)}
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
              active={resolveActive(item.id)}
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
