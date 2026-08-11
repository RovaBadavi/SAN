import type { ChartOptions } from "chart.js";

export const chartTextColor = () => getComputedStyle(document.documentElement).getPropertyValue("--muted-foreground").trim();

export const compactChartOptions: ChartOptions<any> = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 650 },
  plugins: {
    legend: {
      position: "bottom",
      labels: { boxWidth: 9, boxHeight: 9, usePointStyle: true, padding: 14, font: { size: 11 } },
    },
    tooltip: { padding: 10, cornerRadius: 8 },
  },
  scales: {
    x: { grid: { display: false }, ticks: { font: { size: 10 } } },
    y: { beginAtZero: true, grid: { color: "rgba(148,163,184,.14)" }, ticks: { font: { size: 10 } } },
  },
};

export const radarOptions: ChartOptions<"radar"> = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 700 },
  plugins: {
    legend: { position: "bottom", labels: { boxWidth: 9, boxHeight: 9, usePointStyle: true, font: { size: 10 } } },
  },
  scales: {
    r: {
      min: 0,
      max: 5,
      ticks: { stepSize: 1, showLabelBackdrop: false, font: { size: 9 } },
      pointLabels: { font: { size: 10 } },
      grid: { color: "rgba(148,163,184,.18)" },
      angleLines: { color: "rgba(148,163,184,.18)" },
    },
  },
};
