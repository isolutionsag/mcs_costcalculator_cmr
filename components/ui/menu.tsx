"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Download, FileSpreadsheet, FileText, FileType2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { ICON_STROKE } from "@/lib/icons";
import type { ReactNode } from "react";

export interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  onSelect?: () => void;
}

export interface ExportMenuProps {
  label?: string;
  items?: MenuItem[];
  className?: string;
  disabled?: boolean;
}

const defaultItems: MenuItem[] = [
  {
    id: "word",
    label: "Word (.docx)",
    icon: <FileText strokeWidth={ICON_STROKE} />,
  },
  {
    id: "excel",
    label: "Excel (.xlsx)",
    icon: <FileSpreadsheet strokeWidth={ICON_STROKE} />,
  },
  {
    id: "pdf",
    label: "PDF",
    icon: <FileType2 strokeWidth={ICON_STROKE} />,
  },
];

/** Export-Menü — erlaubt Rahmen + shadow-pop. aria-expanded kommt von Radix. */
export function ExportMenu({
  label = "Export",
  items = defaultItems,
  className,
  disabled,
}: ExportMenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild disabled={disabled}>
        <Button
          variant="secondary"
          className={className}
          iconLeft={<Download strokeWidth={ICON_STROKE} />}
          disabled={disabled}
        >
          {label}
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          sideOffset={6}
          align="end"
          className="z-50 min-w-48 overflow-hidden rounded-md border border-line bg-surface p-1 shadow-pop"
        >
          {items.map((item) => (
            <DropdownMenu.Item
              key={item.id}
              disabled={item.disabled}
              onSelect={() => item.onSelect?.()}
              className={cn(
                "flex min-control cursor-pointer items-center gap-2 rounded-sm px-3 text-body text-ink outline-none data-[highlighted]:bg-surface-muted data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
              )}
            >
              {item.icon ? (
                <span className="inline-flex shrink-0 [&_svg]:size-5" aria-hidden>
                  {item.icon}
                </span>
              ) : null}
              {item.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
