import { cn } from "@/lib/utils";
import * as React from "react";
import { FormItemContext } from "./context";

export const useFormItem = () => React.useContext(FormItemContext);

function FormItem({ className, ...props }: React.ComponentProps<"div">) {
  const id = React.useId();

  return (
    <FormItemContext.Provider value={{ id }}>
      <div
        data-slot="form-item"
        className={cn("grid gap-2", className)}
        {...props}
      />
    </FormItemContext.Provider>
  );
}

export default FormItem;
