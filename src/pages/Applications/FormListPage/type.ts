type FormType = {
  id: string | null;
  action: "edit" | "preview" | null;
};

export type FormContextType = {
  selectedForm: FormType;
  setSelectedForm: React.Dispatch<React.SetStateAction<FormType>>;
};
