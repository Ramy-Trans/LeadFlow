import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type Form } from "@shared/schema";
import { TOKEN_KEY } from "./use-auth";

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function useForms() {
  return useQuery({
    queryKey: ["/api/forms"],
    queryFn: async () => {
      const res = await fetch("/api/forms", {
        headers: getAuthHeaders(),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch forms");
      return res.json() as Promise<Form[]>;
    },
  });
}

export function useCreateForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
        credentials: "include",
      });
      if (!res.ok) {
        const error = await res.json();
        const err: any = new Error(error.message || "Failed to create form");
        err.response = { data: error };
        throw err;
      }
      return res.json() as Promise<Form>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forms"] });
    },
  });
}

export function useDeleteForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (formId: string) => {
      const res = await fetch(`/api/forms/${formId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete form");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forms"] });
    },
  });
}
