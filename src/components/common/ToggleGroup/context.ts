import type { VariantProps } from "class-variance-authority";
import { createContext } from "react";
import type { toggleVariants } from "./utils";

export const ToggleGroupContext = createContext<
  VariantProps<typeof toggleVariants>
>({
  size: "default",
  variant: "default",
});
