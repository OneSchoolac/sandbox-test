import React from "react";
import type { ChartContextProps } from "./type";

export const ChartContext = React.createContext<ChartContextProps | null>(null);
