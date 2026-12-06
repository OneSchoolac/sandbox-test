import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/clients/apiClient";
import { call } from "@/api/services/identityService";
export type Insights = {
  upcoming: { id: string; name: string; starts_on: string; status: string }[];
  result: { name: string; published_at: string; subjects: { name: string; entered: number; passed: number; absent: number }[] } | null;
};
export const useInsights = () => useQuery({ queryKey: ["school", "dashboard", "insights"], queryFn: () => call<Insights>(apiClient.get("/dashboard/insights")) });
