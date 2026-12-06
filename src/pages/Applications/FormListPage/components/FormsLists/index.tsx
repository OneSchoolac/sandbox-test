import { useSingleAdmissionFormApi } from "@/api/hooks/useAdmissionFormApi";
import Table from "@/components/common/Table";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useContext } from "react";
import Drawer from "react-modern-drawer";
import { CreateFormContext } from "../../context";
import UpdateForm from "./UpdateForm";

interface ApplicationFormsList<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  isLoading: boolean;
}

function ApplicationFormsList<TData, TValue>({
  columns,
  data,
  isLoading,
}: ApplicationFormsList<TData, TValue>) {
  const table = useReactTable<TData>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const { selectedForm, setSelectedForm } = useContext(CreateFormContext);
  const { data: formData, isFetching } = useSingleAdmissionFormApi(
    selectedForm.id ?? undefined
  );

  return (
    <div className="rounded-md border border-border">
      <Table isLoading={isLoading} table={table} />
      <Drawer
        open={!!selectedForm.id && selectedForm.action === "edit"}
        direction="right"
        className="max-w-[600px] !w-full !bg-background overflow-auto p-4"
        onClose={() => {
          setSelectedForm({ id: null, action: null });
        }}
      >
        {isFetching ? "Loading..." : formData ? <UpdateForm key={formData.id} data={formData} /> : null}
      </Drawer>
      <Drawer
        open={!!selectedForm.id && selectedForm.action === "preview"}
        onClose={() => {
          setSelectedForm({ id: null, action: null });
        }}
        direction="right"
        className="max-w-[600px] !w-full !bg-background overflow-auto p-4"
      ></Drawer>
    </div>
  );
}

export default ApplicationFormsList;
