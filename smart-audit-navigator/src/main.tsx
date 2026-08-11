import React from "react";
import ReactDOM from "react-dom/client";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  RadialLinearScale,
  Title,
  Tooltip,
} from "chart.js";
import App from "./App";
import "./index.css";
import { getTheme, initializeLocalData } from "@/services/storageService";
import AppErrorBoundary from "@/components/blocks/AppErrorBoundary";

ChartJS.register(CategoryScale, LinearScale, RadialLinearScale, BarElement, ArcElement, LineElement, PointElement, Filler, Title, Tooltip, Legend);

let startupError: Error | null = null;
try {
  initializeLocalData();
  document.documentElement.classList.toggle("dark", getTheme() === "dark");
} catch (error) {
  startupError = error instanceof Error ? error : new Error("Unable to initialize the local workspace.");
  console.error("Smart Audit Navigator startup error", error);
}

const root = document.getElementById("root");
if (!root) throw new Error("Smart Audit Navigator root element was not found.");

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <AppErrorBoundary startupError={startupError}>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>,
);
