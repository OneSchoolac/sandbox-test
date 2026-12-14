import { useAdmissionFormApi } from "@/api/hooks/useAdmissionFormApi";
import AdmissionFormBuilder from "@/components/AdmissionFormBuilder";
import Button from "@/components/common/Button";
import PageHeader from "@/components/Page/PageHeader";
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
import FormsCatalog from "./components/FormsCatalog";
import PreviewForm from "./components/PreviewForm";
import { admissionFormCreationSchema } from "./utils";

const FormsPage = () => {
  const [open, setOpen] = useState(false);
  const { createForm } = useAdmissionFormApi();
  const [previewTab, setPreviewTab] = useState("form");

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
      <div className="mx-auto flex w-full max-w-none flex-col gap-6 px-6 py-6">
          <PageHeader
            title="Admission forms"
            description="Choose which classes each form is for, and open or close it for applications."
            actions={
              <Button onClick={() => setOpen(true)}>
                <Plus />
                New form
              </Button>
            }
          />

          <FormsCatalog />

          <Drawer
            open={open}
            onClose={() => setOpen(false)}
            direction="right"
            className="max-w-[600px] !w-full !bg-background overflow-auto"
          >
            <div className="p-4">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold text-foreground">
                  New form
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
    </FormProvider>
  );
};

export default FormsPage;
