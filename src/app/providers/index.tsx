import type { ReactNode } from "react";

interface AppProvidersProps {
  children: ReactNode;
}

/**
 * Composition point for application-wide providers.
 *
 * Add providers here as they are introduced (state management, theming,
 * notifications, error boundaries, ...). Keeping them centralized makes the
 * difference between the web build and the Tauri desktop build easy to manage.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return <>{children}</>;
}
