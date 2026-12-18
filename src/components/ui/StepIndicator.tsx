interface StepIndicatorProps {
  current: number; // 1-based (kept for future progress styling)
}

const STEPS = [
  { number: "01", label: "Workspace" },
  { number: "02", label: "Security" },
  { number: "03", label: "Appearance" },
  { number: "04", label: "Finish" },
];

/**
 * Four-step bar used by the setup flow.
 * The Figma renders every step with the same white rule and label.
 */
export function StepIndicator({ current }: StepIndicatorProps) {
  return (
    <div className="grid grid-cols-4 gap-8">
      {STEPS.map((step, index) => (
        <div
          key={step.number}
          className="flex flex-col gap-2.5"
          aria-current={index + 1 === current ? "step" : undefined}
        >
          <span className="block h-px w-full bg-line" />
          <span className="text-[12px] text-foreground">
            <span className="font-semibold">{step.number}</span> {step.label}
          </span>
        </div>
      ))}
    </div>
  );
}
