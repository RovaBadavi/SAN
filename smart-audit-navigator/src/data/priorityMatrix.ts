import type { CategoryName, Priority, Sector } from "@/types";

export const priorityMatrix: Record<Sector, Record<CategoryName, Priority>> = {
  MMM: {
    "Operational Excellence": "High",
    Quality: "High",
    "Asset Management": "High",
    "Change Management": "Medium",
    "Data Management": "Medium",
    "AI Technologies": "Medium",
    Cybersecurity: "High",
    "WEF Assessment": "Low",
  },
  Water: {
    "Operational Excellence": "High",
    Quality: "Medium",
    "Asset Management": "High",
    "Change Management": "Medium",
    "Data Management": "Medium",
    "AI Technologies": "Low",
    Cybersecurity: "High",
    "WEF Assessment": "High",
  },
  CPG: {
    "Operational Excellence": "High",
    Quality: "High",
    "Asset Management": "Medium",
    "Change Management": "Medium",
    "Data Management": "Medium",
    "AI Technologies": "Low",
    Cybersecurity: "Medium",
    "WEF Assessment": "Medium",
  },
  "E&C": {
    "Operational Excellence": "High",
    Quality: "Medium",
    "Asset Management": "High",
    "Change Management": "High",
    "Data Management": "Medium",
    "AI Technologies": "Medium",
    Cybersecurity: "High",
    "WEF Assessment": "High",
  },
};
