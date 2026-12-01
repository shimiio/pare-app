import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteUser } from "../../api/user";
import { useAuthStore } from "../../store/useAuthStore";
import { useNavigate } from "react-router-dom";

export default function DangerZoneSection() {
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.clear();
      clearAuth();
      navigate("/");
    },
  });

  return (
    <div className="max-w-2xl">
      <h3 className="text-lg font-medium text-danger mb-4">Danger Zone</h3>

      <div className="border border-danger/30 bg-danger/5 rounded-xl p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-danger">Delete Account</p>
          <p className="text-xs text-fg-4 mt-0.5">
            Permanently remove your account and all subscription data.
          </p>
        </div>

        <button
          onClick={() => {
            if (
              window.confirm(
                "Are you sure? This action cannot be undone and you will lose all data.",
              )
            ) {
              deleteMutation.mutate();
            }
          }}
          className="shrink-0 px-4 py-3 md:py-2 bg-danger/20 hover:bg-danger/40 border border-danger/30 hover:border-danger/50 rounded-lg text-xs font-medium text-danger transition-colors cursor-pointer"
        >
          Delete Account
        </button>
      </div>
    </div>
  );
}
