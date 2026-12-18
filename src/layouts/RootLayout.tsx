import { Outlet } from "react-router-dom";

/**
 * Root layout shared by all routes.
 * Navigation, sidebars and global chrome will be mounted here later.
 */
export function RootLayout() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <main>
        <Outlet />
      </main>
    </div>
  );
}
