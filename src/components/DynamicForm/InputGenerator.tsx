/* eslint-disable @typescript-eslint/no-explicit-any */
import type { InputFormOptionsType } from "@/types/dynamicformTypes";
import type { FC } from "react";
import { Input } from "../common/Input";
import Select from "../common/Select";
import { SelectContent } from "../common/Select/SelectContent";
import { SelectItem } from "../common/Select/SelectItem";
import { SelectTrigger } from "../common/Select/SelectTrigger";
import { SelectValue } from "../common/Select/SelectValue";

type InputGeneratorProps = {
  type: string;
  options?: InputFormOptionsType;
  isDisabled?: boolean;
  readonly?: boolean;
  onChange: (value: any) => void;
  value: string;
  placeholder?: string;
};

const InputGenerator: FC<InputGeneratorProps> = ({
  type,
  options,
  isDisabled,
  onChange,
  ...rest
}) => {
  if (type === "select") {
    return (
      <Select
        onValueChange={(e) => onChange(e)}
        disabled={!!isDisabled}
        {...rest}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select a type" />
        </SelectTrigger>
        <SelectContent className="z-[106]">
          {options?.map(
            (option, index) =>
              option?.value && (
                <SelectItem key={index} value={option.value}>
                  {option.label}
                </SelectItem>
              )
          )}
        </SelectContent>
      </Select>
    );
  }

  return (
    <Input
      type={type}
      className="w-full block"
      onChange={(e) => {
        switch (type) {
          case "checkbox":
            return onChange(e.target.checked);
          case "number":
            return onChange(Number(e.target.value));
          default:
            return onChange(e.target.value);
        }
      }}
      disabled={!!isDisabled}
      {...rest}
    />
  );
};

export default InputGenerator;
