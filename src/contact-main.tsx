import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import ContactPage from "./ContactPage";
import "./contact-base.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ContactPage />
  </StrictMode>,
);
