import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";
import { ImprintPage } from "./components/ImprintPage";
import { PrivacyPage } from "./components/PrivacyPage";
import "./index.css";

function Page() {
  const path = window.location.pathname.replace(/\/$/, "");
  if (path === "/datenschutz") return <PrivacyPage />;
  if (path === "/impressum") return <ImprintPage />;
  return <App />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
