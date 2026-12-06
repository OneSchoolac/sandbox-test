import { createContext } from "react";
import type { AdmissionFormBuilderContextType } from "./type";

export const AdmissionFormBuilderContext =
  createContext<AdmissionFormBuilderContextType>({
    setModifiedFields: () => {},
  });
