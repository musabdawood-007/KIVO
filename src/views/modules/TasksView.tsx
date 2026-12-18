import { ListChecks, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ModulePage } from "@/components/module/ModulePage";
import { Tabs } from "@/components/module/Tabs";
import { Toolbar, ToolbarControl } from "@/components/module/Toolbar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useItems } from "@/hooks/useItems";
import { useNewItemShortcut } from "@/hooks/useNewItemShortcut";
import type { TaskData } from "@shared/types";

const TABS = [
  { id: "all", label: "All tasks" },
  { id: "mine", label: "My tasks" },
  { id: "assigned", label: "Assigned to me" },
  { id: "completed", label: "Completed" },
];

const GRID =
  "grid grid-cols-[minmax(0,1fr)_clamp(110px,12vw,160px)_clamp(100px,10vw,130px)_clamp(70px,8vw,100px)_clamp(80px,9vw,110px)]";

const PRIORITIES = ["low", "medium", "high"] as const;
const STATUSES = ["todo", "doing", "done"] as const;

type TabId = "all" | "mine" | "assigned" | "completed";
type Filter = "any" | "high" | "medium" | "low";
type Sort = "due" | "priority" | "newest";

const STATUS_LABEL: Record<NonNullable<TaskData["status"]>, string> = {
  todo: "To do",
  doing: "In progress",
  done: "Completed",
};

const PRIORITY_LABEL: Record<NonNullable<TaskData["priority"]>, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

function formatDue(due: string | null | undefined): string {
  if (!due) return "—";
  const date = new Date(`${due}T00:00:00`);
  if (Number.isNaN(date.getTime())) return due;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function matchesTab(task: TaskData, tab: TabId): boolean {
  switch (tab) {
    case "mine":
      return task.project == null;
    case "assigned":
      return task.project != null;
    case "completed":
      return task.status === "done";
    default:
      return true;
  }
}

/**
 * Screen 08 — Tasks.
 * Every row, count and control is driven by the task records in the
 * database (via the shared data store).
 */
export function TasksView() {
  const tasks = useItems<TaskData>("tasks");

  const [tab, setTab] = useState<TabId>("all");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("any");
  const [sort, setSort] = useState<Sort>("due");
  const [showCreate, setShowCreate] = useState(false);
  useNewItemShortcut(() => setShowCreate(true));

  // Create form state
  const [newTitle, setNewTitle] = useState("");
  const [newProject, setNewProject] = useState("");
  const [newDue, setNewDue] = useState("");
  const [newPriority, setNewPriority] = useState<TaskData["priority"]>("medium");
  const [newStatus, setNewStatus] = useState<TaskData["status"]>("todo");
  const [saving, setSaving] = useState(false);

  const rows = useMemo(() => {
    let list = tasks.items;
    if (tab !== "all") {
      list = list.filter((task) => matchesTab(task.data, tab));
    }
    if (search.trim()) {
      const query = search.trim().toLowerCase();
      list = list.filter(
        (task) =>
          task.data.title.toLowerCase().includes(query) ||
          (task.data.project ?? "").toLowerCase().includes(query),
      );
    }
    if (filter !== "any") {
      list = list.filter((task) => task.data.priority === filter);
    }
    const sorted = [...list];
    switch (sort) {
      case "due":
        sorted.sort((a, b) => (a.data.due ?? "9999").localeCompare(b.data.due ?? "9999"));
        break;
      case "priority":
        sorted.sort(
          (a, b) => (b.data.priority ?? "low")!.localeCompare((a.data.priority ?? "low")!),
        );
        break;
      case "newest":
        sorted.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        break;
    }
    return sorted;
  }, [tasks.items, tab, search, filter, sort]);

  if (tasks.loading && !tasks.loaded) {
    return <ModulePage icon={ListChecks} title="Tasks" subtitle="Plan, prioritize and keep work moving." action={null}>Loading…</ModulePage>;
  }
  if (tasks.error) {
    return (
      <ModulePage icon={ListChecks} title="Tasks" subtitle="Plan, prioritize and keep work moving." action={null}>
        <p className="mt-[clamp(18px,3vh,28px)] text-sm text-muted">
          {tasks.error} —{" "}
          <button
            type="button"
            className="underline hover:text-foreground"
            onClick={() => void tasks.reload()}
          >
            Retry
          </button>
        </p>
      </ModulePage>
    );
  }

  function toggleStatus(id: string, task: TaskData) {
    const next = task.status === "done" ? "todo" : "done";
    void tasks.update(id, { ...task, status: next });
  }

  async function handleCreate() {
    if (!newTitle.trim()) return;
    setSaving(true);
    try {
      await tasks.create({
        title: newTitle.trim(),
        project: newProject.trim() || null,
        due: newDue || null,
        priority: newPriority,
        status: newStatus,
      });
      setNewTitle("");
      setNewProject("");
      setNewDue("");
      setShowCreate(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModulePage
      icon={ListChecks}
      title="Tasks"
      subtitle="Plan, prioritize and keep work moving."
      action={
        <Button size="sm" className="min-w-[150px]" onClick={() => setShowCreate((v) => !v)}>
          <Plus className="h-4 w-4" strokeWidth={2} />
          {showCreate ? "Cancel" : "New task"}
        </Button>
      }
    >
      <div className="mt-[clamp(18px,3vh,28px)]">
        <Tabs tabs={TABS} active={tab} onChange={(id) => setTab(id as TabId)} />
      </div>

      <div className="mt-[clamp(14px,2.2vh,20px)]">
        <Toolbar
          placeholder="Search tasks"
          search={search}
          onSearchChange={setSearch}
          controls={
            <>
              <ToolbarControl
                label="Filter"
                active={filter !== "any"}
                onClick={() =>
                  setFilter(filter === "any" ? "high" : filter === "high" ? "medium" : filter === "medium" ? "low" : "any")
                }
              />
              <ToolbarControl
                label={
                  sort === "due" ? "Sort: Due date" : sort === "priority" ? "Sort: Priority" : "Sort: Newest"
                }
                active={sort !== "due"}
                onClick={() =>
                  setSort(sort === "due" ? "priority" : sort === "priority" ? "newest" : sort === "newest" ? "due" : "due")
                }
              />
            </>
          }
        />
      </div>

      {showCreate && (
        <div className="mt-[clamp(16px,2.6vh,26px)] rounded-card border border-line bg-surface p-6">
          <h2 className="text-[17px] font-semibold text-foreground">New task</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 min-[640px]:grid-cols-2">
            <Input
              label="Title"
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              placeholder="What needs doing?"
            />
            <Input
              label="Project"
              value={newProject}
              onChange={(event) => setNewProject(event.target.value)}
              placeholder="Optional project name"
            />
            <Input
              label="Due date"
              type="date"
              value={newDue}
              onChange={(event) => setNewDue(event.target.value)}
            />
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">Priority</label>
              <select
                aria-label="Priority"
                value={newPriority}
                onChange={(event) => setNewPriority(event.target.value as TaskData["priority"])}
                className="h-11 w-full rounded-control border border-line bg-background px-4 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {PRIORITY_LABEL[priority]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">Status</label>
              <select
                aria-label="Status"
                value={newStatus}
                onChange={(event) => setNewStatus(event.target.value as TaskData["status"])}
                className="h-11 w-full rounded-control border border-line bg-background px-4 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABEL[status]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <Button size="sm" onClick={() => void handleCreate()} disabled={saving || !newTitle.trim()}>
              {saving ? "Saving…" : "Create task"}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="mt-[clamp(16px,2.6vh,26px)]">
        <div
          className={`${GRID} border-b border-line/40 pb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted`}
        >
          <span className="pl-[17px]">Task</span>
          <span>Project</span>
          <span>Due date</span>
          <span>Priority</span>
          <span>Status</span>
        </div>

        {rows.length === 0 && (
          <p className="py-6 text-center text-sm text-muted">
            {tasks.loaded ? "No tasks match." : "Loading tasks…"}
          </p>
        )}

        {rows.map((task) => (
          <div
            key={task.id}
            className={`${GRID} items-center border-b border-line/30 py-5`}
          >
            <span className="flex min-w-0 items-center gap-4 pl-[17px]">
              <button
                type="button"
                aria-label={task.data.status === "done" ? "Reopen task" : "Complete task"}
                onClick={() => toggleStatus(task.id, task.data)}
                className={`h-[18px] w-[18px] shrink-0 rounded-[5px] border transition-colors ${
                  task.data.status === "done" ? "border-primary bg-primary" : "border-line/70"
                }`}
              />
              <span className="truncate text-sm text-foreground">{task.data.title}</span>
            </span>
            <span className="truncate text-sm text-subtle">{task.data.project ?? "—"}</span>
            <span className="text-sm text-subtle">{formatDue(task.data.due)}</span>
            <span className="text-sm text-subtle">
              {task.data.priority ? PRIORITY_LABEL[task.data.priority] : "—"}
            </span>
            <span className="flex items-center justify-between gap-2 text-sm text-subtle">
              <span>{STATUS_LABEL[task.data.status ?? "todo"]}</span>
              <button
                type="button"
                aria-label={`Delete ${task.data.title}`}
                onClick={() => void tasks.remove(task.id)}
                className="shrink-0 rounded-control p-1 text-muted transition-colors hover:bg-hover hover:text-danger"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </span>
          </div>
        ))}
      </div>
    </ModulePage>
  );
}
