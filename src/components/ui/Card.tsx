import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/**
 * Surface card: pure black fill, 1px light border, 14px radius.
 */
export function Card({ className = "", ...props }: CardProps) {
  return (
    <div
      className={`rounded-card border border-line bg-surface ${className}`}
      {...props}
    />
  );
}
