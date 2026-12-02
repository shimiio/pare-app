import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import Button from "#components/ui/Button";
import { FormErrors } from "#components/ui/Form";
import { deleteUser } from "../../api/user";
import { useAuthStore } from "../../store/useAuthStore";
import { useSubscriptions } from "../../hooks/useSubscriptions";
import { getErrorMessages } from "../../utils/errorUtils";
import { Row, Section } from "./parts";

export default function DangerZoneSection() {
  // Asks once more in place instead of a browser confirm() box, and says what goes
  const [confirming, setConfirming] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: subscriptions } = useSubscriptions();
  const count = subscriptions?.length ?? 0;

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      queryClient.clear();
      clearAuth();
      navigate("/");
    },
    onError: (error) => setErrors(getErrorMessages(error)),
  });

  return (
    <Section title="Danger zone" danger>
      <Row
        title="Delete account"
        description="Removes your account and every subscription in it"
        action={
          !confirming && (
            <Button size="sm" variant="danger" onClick={() => setConfirming(true)}>
              Delete account
            </Button>
          )
        }
      >
        {confirming && (
          <div className="flex flex-col gap-3 rounded-xl border border-danger/25 bg-ink/30 p-3.5">
            <p className="text-sm text-fg-2">
              This deletes your account
              {count > 0 && (
                <>
                  {" "}and your <span className="font-medium text-fg">{count}</span>{" "}
                  {count === 1 ? "subscription" : "subscriptions"}
                </>
              )}
              . It can't be undone.
            </p>
            <FormErrors errors={errors} />
            <div className="flex justify-end gap-2">
              <Button size="sm" onClick={() => setConfirming(false)} disabled={deleteMutation.isPending}>
                Keep my account
              </Button>
              <Button
                size="sm"
                variant="danger"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
              >
                {deleteMutation.isPending ? "Deleting…" : "Delete for good"}
              </Button>
            </div>
          </div>
        )}
      </Row>
    </Section>
  );
}
