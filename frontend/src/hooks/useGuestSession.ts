import { useQuery } from "@tanstack/react-query";
import { ApiError, createGuest, getGuest } from "@/services/api";

export function useGuestSession() {
  return useQuery({
    queryKey: ["guest", "session"],
    queryFn: async () => {
      try {
        return await getGuest();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return createGuest();
        throw error;
      }
    },
    retry: false,
    staleTime: 60_000,
  });
}
