import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import QueryProvider from "./providers/QueryProvider";
import AppThemeProvider from "./providers/AppThemeProvider";
import router from "./routes";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppThemeProvider>
      <QueryProvider>
        <RouterProvider router={router} />
      </QueryProvider>
    </AppThemeProvider>
  </React.StrictMode>,
);
