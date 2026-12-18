import { FolderOpen, Plus, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ModulePage } from "@/components/module/ModulePage";
import { Tabs } from "@/components/module/Tabs";
import { Toolbar, ToolbarControl } from "@/components/module/Toolbar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useItems } from "@/hooks/useItems";
import { useNewItemShortcut } from "@/hooks/useNewItemShortcut";
import type { PlanStep, ProjectData, TaskData } from "@shared/types";

const TABS = [
  { id: "all", label: "All projects" },
  { id: "progress", label: "In progress" },
  { id: "planned", label: "Planned" },
  { id: "completed", label: "Completed" },
];

const STATUS_VALUES = ["planning", "active", "on_hold", "done"] as const;
const STATUS_LABEL: Record<NonNullable<ProjectData["status"]>, string> = {
  planning: "Planned",
  active: "In progress",
  on_hold: "On hold",
  done: "Completed",
};

/** Quick-add presets for a project's plan ("+ Planning", "+ Coding", …). */
const PRESET_STEPS = ["Planning", "Design", "Coding", "Testing", "Launch"];

function newStepId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function matchesTab(project: ProjectData, tab: string): boolean {
  switch (tab) {
    case "progress":
      return project.status === "active";
    case "planned":
      return project.status === "planning";
    case "completed":
      return project.status === "done";
    default:
      return true;
  }
}

function formatDue(due: string | null | undefined): string {
  if (!due) return "—";
  const date = new Date(`${due}T00:00:00`);
  if (Number.isNaN(date.getTime())) return due;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/**
 * Screen 09 — Projects.
 * Progress is computed from the linked tasks (project name match).
 */
export function ProjectsView() {
  const projects = useItems<ProjectData>("projects");
  const tasks = useItems<TaskData>("tasks");

  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  useNewItemShortcut(() => setShowCreate(true));
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newStatus, setNewStatus] = useState<ProjectData["status"]>("planning");
  const [newDue, setNewDue] = useState("");
  const [saving, setSaving] = useState(false);
  /** Draft text of each project's "add a step" input, keyed by record id. */
  const [planDrafts, setPlanDrafts] = useState<Record<string, string>>({});

  const cards = useMemo(() => {
    let list = projects.items;
    if (tab !== "all") {
      list = list.filter((project) => matchesTab(project.data, tab));
    }
    if (search.trim()) {
      const query = search.trim().toLowerCase();
      list = list.filter(
        (project) =>
          project.data.name.toLowerCase().includes(query) ||
          (project.data.description ?? "").toLowerCase().includes(query),
      );
    }
    return list;
  }, [projects.items, tab, search]);

  if (projects.loading && !projects.loaded) {
    return (
      <ModulePage
        icon={FolderOpen}
        title="Projects"
        subtitle="Organise related tasks, track progress and stay on top of deadlines."
        action={null}
      >
        Loading…
      </ModulePage>
    );
  }
  if (projects.error) {
    return (
      <ModulePage
        icon={FolderOpen}
        title="Projects"
        subtitle="Organise related tasks, track progress and stay on top of deadlines."
        action={null}
      >
        <p className="mt-[clamp(18px,3vh,28px)] text-sm text-muted">
          {projects.error} —{" "}
          <button
            type="button"
            className="underline hover:text-foreground"
            onClick={() => void projects.reload()}
          >
            Retry
          </button>
        </p>
      </ModulePage>
    );
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      await projects.create({
        name: newName.trim(),
        description: newDescription.trim() || undefined,
        status: newStatus,
        due: newDue || null,
      });
      setNewName("");
      setNewDescription("");
      setNewDue("");
      setShowCreate(false);
    } finally {
      setSaving(false);
    }
  }

  /** Writes a project's plan back (the update command replaces the payload). */
  async function persistPlan(
    project: { id: string; data: ProjectData },
    plan: PlanStep[],
  ) {
    await projects.update(project.id, { ...project.data, plan });
  }

  /** Ticking a step updates the plan → the progress bar follows it. */
  async function togglePlanStep(
    project: { id: string; data: ProjectData },
    stepId: string,
  ) {
    const next = (project.data.plan ?? []).map((step) =>
      step.id === stepId ? { ...step, done: !step.done } : step,
    );
    await persistPlan(project, next);
  }

  async function addPlanStep(
    project: { id: string; data: ProjectData },
    label: string,
  ) {
    const clean = label.trim();
    if (!clean) return;
    const next: PlanStep[] = [
      ...(project.data.plan ?? []),
      { id: newStepId(), label: clean, done: false },
    ];
    await persistPlan(project, next);
    setPlanDrafts((drafts) => ({ ...drafts, [project.id]: "" }));
  }

  async function removePlanStep(
    project: { id: string; data: ProjectData },
    stepId: string,
  ) {
    const next = (project.data.plan ?? []).filter((step) => step.id !== stepId);
    await persistPlan(project, next);
  }

  return (
    <ModulePage
      icon={FolderOpen}
      title="Projects"
      subtitle="Organise related tasks, track progress and stay on top of deadlines."
      action={
        <Button size="sm" className="min-w-[150px]" onClick={() => setShowCreate((v) => !v)}>
          <Plus className="h-4 w-4" strokeWidth={2} />
          {showCreate ? "Cancel" : "New project"}
        </Button>
      }
    >
      <div className="mt-[clamp(18px,3vh,28px)]">
        <Tabs tabs={TABS} active={tab} onChange={setTab} />
      </div>

      <div className="mt-[clamp(14px,2.2vh,20px)]">
        <Toolbar
          placeholder="Search projects"
          search={search}
          onSearchChange={setSearch}
          controls={<ToolbarControl label="Filter" active={tab !== "all"} />}
        />
      </div>

      {showCreate && (
        <div className="mt-[clamp(16px,2.6vh,26px)] rounded-card border border-line bg-surface p-6">
          <h2 className="text-[17px] font-semibold text-foreground">New project</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 min-[640px]:grid-cols-2">
            <Input
              label="Project name"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Enter a project name"
            />
            <Input
              label="Deadline"
              type="date"
              value={newDue}
              onChange={(event) => setNewDue(event.target.value)}
            />
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">Status</label>
              <select
                aria-label="Status"
                value={newStatus}
                onChange={(event) => setNewStatus(event.target.value as ProjectData["status"])}
                className="h-11 w-full rounded-control border border-line bg-background px-4 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                {STATUS_VALUES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABEL[status]}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Description"
              value={newDescription}
              onChange={(event) => setNewDescription(event.target.value)}
              placeholder="What is this project about?"
            />
          </div>
          <div className="mt-5 flex items-center gap-3">
            <Button size="sm" onClick={() => void handleCreate()} disabled={saving || !newName.trim()}>
              {saving ? "Saving…" : "Create project"}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      <div className="mt-[clamp(16px,2.6vh,26px)] grid grid-cols-1 gap-[clamp(14px,1.6vw,22px)] min-[1180px]:grid-cols-[minmax(0,1fr)_clamp(300px,26vw,374px)]">
        <div className="grid grid-cols-1 gap-[clamp(14px,1.6vw,22px)] sm:grid-cols-2">
          {cards.length === 0 && (
            <p className="text-sm text-muted sm:col-span-2">No projects to show.</p>
          )}
          {cards.map((project) => {
            const linked = tasks.items.filter((task) => task.data.project === project.data.name);
            const done = linked.filter((task) => task.data.status === "done").length;
            const total = linked.length;
            const taskPercent = total === 0 ? 0 : Math.round((done / total) * 100);

            const plan = project.data.plan ?? [];
            const planDone = plan.filter((step) => step.done).length;
            const percent =
              plan.length > 0
                ? Math.round((planDone / plan.length) * 100)
                : taskPercent;
            const draft = planDrafts[project.id] ?? "";
            const availablePresets = PRESET_STEPS.filter(
              (preset) =>
                !plan.some(
                  (step) => step.label.trim().toLowerCase() === preset.toLowerCase(),
                ),
            );

            return (
              <article
                key={project.id}
                className="flex flex-col rounded-card border border-line bg-surface px-6 py-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FolderOpen
                      className="h-5 w-5 shrink-0 text-foreground"
                      strokeWidth={1.75}
                    />
                    <h2 className="truncate text-[17px] font-semibold tracking-tight text-foreground">
                      {project.data.name}
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-full border border-line/70 px-3 py-1 text-[12px] text-foreground">
                    {STATUS_LABEL[project.data.status ?? "planning"]}
                  </span>
                </div>

                <p className="mt-3.5 text-sm text-subtle">{project.data.description ?? "No description."}</p>

                <div className="mt-5 flex items-center justify-between text-sm">
                  <span className="text-subtle">
                    {plan.length > 0
                      ? `${planDone} of ${plan.length} plan steps`
                      : `${done} of ${total} tasks`}
                  </span>
                  <span className="text-foreground">{percent}%</span>
                </div>

                <div className="mt-2.5">
                  <ProgressBar value={percent} />
                </div>

                <div className="mt-5 h-px w-full bg-line/40" />

                {/* Plan — tickable steps; each tick updates the progress above */}
                <div className="mt-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">
                      Plan
                    </span>
                    {plan.length > 0 && (
                      <span className="text-[12px] text-subtle">
                        {planDone}/{plan.length}
                      </span>
                    )}
                  </div>

                  {plan.length === 0 ? (
                    <p className="mt-2 text-[13px] text-muted">
                      No steps yet — add the first one below.
                    </p>
                  ) : (
                    <ul className="mt-2 flex flex-col gap-0.5">
                      {plan.map((step) => (
                        <li
                          key={step.id}
                          className="group flex items-center gap-2.5 rounded-control px-2 py-1.5 transition-colors hover:bg-hover"
                        >
                          <input
                            id={`plan-${project.id}-${step.id}`}
                            type="checkbox"
                            checked={step.done}
                            onChange={() => void togglePlanStep(project, step.id)}
                            className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-primary)]"
                          />
                          <label
                            htmlFor={`plan-${project.id}-${step.id}`}
                            className={`min-w-0 flex-1 cursor-pointer truncate text-sm ${
                              step.done ? "text-muted line-through" : "text-foreground"
                            }`}
                          >
                            {step.label}
                          </label>
                          <button
                            type="button"
                            aria-label={`Remove step ${step.label}`}
                            onClick={() => void removePlanStep(project, step.id)}
                            className="shrink-0 text-muted opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100"
                          >
                            <X className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {availablePresets.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {availablePresets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => void addPlanStep(project, preset)}
                          className="rounded-full border border-line/70 px-2.5 py-1 text-[12px] text-subtle transition-colors hover:border-primary hover:text-foreground"
                        >
                          + {preset}
                        </button>
                      ))}
                    </div>
                  )}

                  <form
                    className="mt-2.5 flex gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void addPlanStep(project, draft);
                    }}
                  >
                    <input
                      type="text"
                      value={draft}
                      onChange={(event) =>
                        setPlanDrafts((drafts) => ({
                          ...drafts,
                          [project.id]: event.target.value,
                        }))
                      }
                      placeholder="Add a step…"
                      aria-label={`Add a plan step to ${project.data.name}`}
                      className="h-9 min-w-0 flex-1 rounded-control border border-line bg-background px-3 text-[13px] text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                    />
                    <Button size="sm" type="submit" disabled={!draft.trim()} className="shrink-0">
                      Add
                    </Button>
                  </form>
                </div>

                <p className="mt-4 flex items-center gap-2.5 text-sm text-subtle">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  >
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M8 3v4M16 3v4M3 11h18" />
                  </svg>
                  {formatDue(project.data.due)}
                </p>

                <button
                  type="button"
                  aria-label={`Delete ${project.data.name}`}
                  onClick={() => void projects.remove(project.id)}
                  className="mt-4 flex items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  Delete
                </button>
              </article>
            );
          })}
        </div>

        {/* Create panel */}
        <aside className="rounded-card border border-line bg-surface px-6 py-6">
          <h2 className="text-[19px] font-semibold tracking-tight text-foreground">
            New project
          </h2>
          <p className="mt-2 text-sm text-subtle">
            Add a project to group related tasks.
          </p>

          <div className="mt-6 flex flex-col gap-5">
            <Input
              label="Project name"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Enter a project name"
            />
            <Input
              label="Deadline"
              type="date"
              value={newDue}
              onChange={(event) => setNewDue(event.target.value)}
            />
            <Input
              label="Description"
              value={newDescription}
              onChange={(event) => setNewDescription(event.target.value)}
              placeholder="What is this project about?"
            />
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">
                Status
              </label>
              <select
                aria-label="Status"
                value={newStatus}
                onChange={(event) => setNewStatus(event.target.value as ProjectData["status"])}
                className="h-11 w-full rounded-control border border-line bg-background px-4 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                {STATUS_VALUES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_LABEL[status]}
                  </option>
                ))}
              </select>
            </div>
            <Button size="sm" className="self-start px-6" onClick={() => void handleCreate()} disabled={saving || !newName.trim()}>
              {saving ? "Saving…" : "Create project"}
            </Button>
          </div>
        </aside>
      </div>
    </ModulePage>
  );
}
