interface Tab {
  id: string;
  label: string;
}

interface TabsProps {
  tabs: Tab[];
  active: string;
  onChange?: (id: string) => void;
}

/**
 * Pill tab row. The active tab is a white outlined pill; the rest are plain
 * muted labels (Figma 08–19).
 */
export function Tabs({ tabs, active, onChange }: TabsProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange?.(tab.id)}
            className={`rounded-full px-4 py-1.5 text-sm transition-colors duration-150 ${
              isActive
                ? "border border-line/70 font-medium text-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
