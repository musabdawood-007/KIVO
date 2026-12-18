import { RouterProvider } from "react-router-dom";
import { AppProviders } from "@/app/providers";
import { router } from "@/app/router";

/**
 * Application root.
 * Providers (theming, state, error boundaries...) wrap the router so that
 * every route inherits the same application context.
 */
export default function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
