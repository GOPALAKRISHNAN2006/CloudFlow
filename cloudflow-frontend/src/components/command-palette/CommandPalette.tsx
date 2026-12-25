import { Command } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/types/roles";
import type { CommandItem } from "@/types/search.types";

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { role } = useAuth();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const items = useMemo<CommandItem[]>(() => {
    const navigation: CommandItem[] = [
      { id: "dashboard", label: "Dashboard", category: "Navigation", url: "/dashboard" },
      { id: "projects", label: "Projects", category: "Navigation", url: "/projects" },
      { id: "tasks", label: "Tasks", category: "Navigation", url: "/tasks" },
      { id: "incidents", label: "Incidents", category: "Navigation", url: "/incidents" },
      { id: "workflows", label: "Workflows", category: "Navigation", url: "/workflows" },
      { id: "files", label: "Files", category: "Navigation", url: "/files" },
      { id: "analytics", label: "Analytics", category: "Navigation", url: "/analytics" },
      { id: "notifications", label: "Notifications", category: "Navigation", url: "/notifications" },
      { id: "audit", label: "Audit Logs", category: "Navigation", url: "/audit-logs" },
      { id: "settings", label: "Settings", category: "Navigation", url: "/settings" },
    ];
    const actions = [
      { id: "create-project", label: "Create project", category: "Quick Actions", url: "/projects/new" },
      { id: "create-task", label: "Create task", category: "Quick Actions", url: "/tasks/new" },
      { id: "create-incident", label: "Create incident", category: "Quick Actions", url: "/incidents/new" },
      { id: "invite-user", label: "Invite user", category: "Quick Actions", url: "/users/invite" },
      { id: "upload-file", label: "Upload file", category: "Quick Actions", url: "/files/upload" },
      { id: "preferences", label: "Notification preferences", category: "Quick Actions", url: "/notification-preferences" },
    ] as CommandItem[];
    const filteredActions = actions.filter((item) => {
      if (item.id === "invite-user") return role === ROLES.SUPER_ADMIN || role === ROLES.ORG_ADMIN;
      if (item.id === "create-project" || item.id === "create-task") return role !== ROLES.EMPLOYEE;
      return true;
    });
    return [...navigation, ...filteredActions].filter((item) => item.label.toLowerCase().includes(query.toLowerCase()));
  }, [query, role]);

  useEffect(() => setSelected(0), [query]);

  if (!open) return null;
  const execute = (item: CommandItem) => {
    onClose();
    if (item.url) navigate(item.url);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/30 pt-[12vh]" onMouseDown={onClose}>
      <div className="w-[min(620px,calc(100%-2rem))] overflow-hidden rounded-xl border border-surface-border bg-surface-card shadow-xl" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-surface-border px-4">
          <Command className="h-4 w-4 text-ink-muted" />
          <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Type a command or navigation..." className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none"
            onKeyDown={(event) => {
              if (event.key === "Escape") onClose();
              if (event.key === "ArrowDown") { event.preventDefault(); setSelected((v) => Math.min(v + 1, items.length - 1)); }
              if (event.key === "ArrowUp") { event.preventDefault(); setSelected((v) => Math.max(v - 1, 0)); }
              if (event.key === "Enter" && items[selected]) execute(items[selected]);
            }}
          />
          <kbd className="rounded border border-surface-border px-1.5 py-0.5 text-[10px]">Esc</kbd>
        </div>
        <div className="max-h-[420px] overflow-y-auto p-2">
          {items.map((item, index) => (
            <button type="button" key={item.id} onMouseEnter={() => setSelected(index)} onClick={() => execute(item)} className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left ${selected === index ? "bg-brand-50" : "hover:bg-surface-subtle"}`}>
              <span><span className="block text-[10px] uppercase text-ink-muted">{item.category}</span><span className="text-sm">{item.label}</span></span>
            </button>
          ))}
          {items.length === 0 && <p className="p-4 text-sm text-ink-muted">No commands found.</p>}
        </div>
      </div>
    </div>
  );
}
