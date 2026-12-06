import { useSingleAdmissionFormApi } from "@/api/hooks/useAdmissionFormApi";
import DynamicForm from "@/components/DynamicForm";
import { useParams } from "@tanstack/react-router";

const SingleFormPage = () => {
  const { id } = useParams({ strict: false });
  const { data } = useSingleAdmissionFormApi(id);

  return data ? (
    <div className="py-6 space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-semibold">{data.title}</h1>
      </div>
      <DynamicForm inputs={data.sections} type="use" />
    </div>
  ) : (
    "loading..."
  );
};

export default SingleFormPage;
