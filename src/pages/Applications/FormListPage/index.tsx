import { useAdmissionFormApi } from "@/api/hooks/useAdmissionFormApi";
import AdmissionFormBuilder from "@/components/AdmissionFormBuilder";
import Button from "@/components/common/Button";
import Tabs from "@/components/common/Tabs";
import TabsContent from "@/components/common/Tabs/TabsContent";
import TabsList from "@/components/common/Tabs/TabsList";
import TabsTrigger from "@/components/common/Tabs/TabsTrigger";
import type { InputFormType } from "@/types/dynamicformTypes";
import { DEFAULT_ADMISSION_INPUTS } from "@/utils/const";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import Drawer from "react-modern-drawer";
import { toast } from "react-toastify";
import ApplicationFormsTable from "./components/FormsLists";
import FormsCatalog from "./components/FormsCatalog";
import { columns } from "./components/FormsLists/columns";
import PreviewForm from "./components/PreviewForm";
import { CreateFormContext } from "./context";
import type { FormContextType } from "./type";
import { admissionFormCreationSchema } from "./utils";

const FormsPage = () => {
  const [open, setOpen] = useState(false);
  const { forms, createForm } = useAdmissionFormApi();
  const { data, isLoading } = forms;
  const [previewTab, setPreviewTab] = useState("form");
  const [selectedForm, setSelectedForm] = useState<
    FormContextType["selectedForm"]
  >({
    id: null,
    action: null,
  });

  const methods = useForm({
    defaultValues: {
      title: "Admission Form",
      publish_online: false,
      target_session_id: "",
      sections: DEFAULT_ADMISSION_INPUTS,
    },
    resolver: zodResolver(admissionFormCreationSchema),
  });

  const { reset } = methods;

  const handleCreateForm = (data: InputFormType) => {
    const res = createForm.mutateAsync(data);

    toast.promise(res, {
      pending: "Creating form...",
      success: "Form created successfully!",
      error: "Failed to create form",
    });

    res.then(() => {
      reset();
    });
  };

  return (
    <FormProvider {...methods}>
      <CreateFormContext.Provider value={{ selectedForm, setSelectedForm }}>
        <div className="mx-auto w-full max-w-none px-6 py-6">
          <div className="flex items-start justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Admission forms</h1>
              <p className="text-muted-foreground mt-1">
                Use a OneSchool form or build an institute form, then choose its classes.
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => setOpen(true)}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Build Institute Form
            </Button>
          </div>

          <FormsCatalog />

          <h2 className="mt-8 mb-3 text-xl font-semibold">Institute form editor</h2>
          <div className="bg-card rounded-lg border border-border shadow-lg">
            <ApplicationFormsTable
              columns={columns}
              data={data || []}
              isLoading={isLoading}
            />
          </div>

          <Drawer
            open={open}
            onClose={() => setOpen(false)}
            direction="right"
            className="max-w-[600px] !w-full !bg-background overflow-auto"
          >
            <div className="p-4">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold text-foreground">
                  Build Institute Form
                </h2>
                <Button variant="ghost" onClick={() => setOpen(false)}>
                  ✕
                </Button>
              </div>
              <div>
                <Tabs
                  value={previewTab}
                  onValueChange={(value) => setPreviewTab(value)}
                  className="w-full"
                >
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="form" className="cursor-pointer">
                      Form
                    </TabsTrigger>
                    <TabsTrigger value="preview" className="cursor-pointer">
                      Preview
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="form">
                    <AdmissionFormBuilder onSubmit={handleCreateForm} />
                    {/* <CreateForm
                      onSuccess={() => {
                        setOpen(false);
                        setPreviewTab("form");
                      }}
                    /> */}
                  </TabsContent>
                  <TabsContent value="preview">
                    <PreviewForm />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </Drawer>
        </div>
      </CreateFormContext.Provider>
    </FormProvider>
  );
};

export default FormsPage;
