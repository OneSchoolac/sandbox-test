import { createContext } from "react";
import type { FormContextType } from "./type";

export const CreateFormContext = createContext<FormContextType>({
  selectedForm: { id: null, action: null },
  setSelectedForm: () => {},
});
