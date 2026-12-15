import { RouterProvider, createRouter } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";
import "react-modern-drawer/dist/index.css";
import { queryClient } from "./api/queryClient";
import "./i18n";
import "./index.css";

// Import the generated route tree
import { routeTree } from "@/routeTree.gen";

// The query client rides in router context so route guards can read `me`.
const router = createRouter({ routeTree, context: { queryClient } });

// Register the router instance for type safety
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// Render the app
const rootElement = document.getElementById("root")!;
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<RouterProvider router={router} />);
}
