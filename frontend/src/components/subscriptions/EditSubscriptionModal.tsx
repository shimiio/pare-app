import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import Modal from "../ui/Modal";
import Button from "#components/ui/Button";
import SubscriptionForm from "./SubscriptionForm";
import { deleteSubscription, editSubscription } from "../../api/subscriptions";
import type { Subscription, WriteSubscription } from "../../types";
import { getErrorMessages } from "../../utils/errorUtils";

type Props = {
  subscription: Subscription | null;
  onClose: () => void;
};

export default function EditSubscriptionModal({ subscription, onClose }: Props) {
  const [isClosing, setIsClosing] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  // Deleting asks once more in the footer itself instead of a browser confirm() box
  const [confirmDelete, setConfirmDelete] = useState(false);
  const queryClient = useQueryClient();

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => onClose(), 200);
  };

  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
    onClose();
  };

  const editMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: WriteSubscription }) => editSubscription(id, data),
    onSuccess,
    onError: (error) => setErrors(getErrorMessages(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteSubscription(id),
    onSuccess,
    onError: (error) => setErrors(getErrorMessages(error)),
  });

  if (!subscription) return null;
  const isPending = editMutation.isPending || deleteMutation.isPending;

  return (
    <Modal title="Edit subscription" onClose={handleClose} isClosing={isClosing} className="md:max-w-md lg:max-w-3xl">
      <SubscriptionForm
        initial={subscription}
        errors={errors}
        onSubmit={(data) => editMutation.mutate({ id: subscription.id, data })}
        actions={(canSubmit) =>
          confirmDelete ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-fg-2">
                Delete <span className="font-medium text-fg">{subscription.name}</span> for good? To
                stop tracking it but keep its history, set it to Cancelled instead.
              </p>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => setConfirmDelete(false)}>
                  Keep it
                </Button>
                <Button
                  variant="danger"
                  className="flex-1"
                  disabled={isPending}
                  onClick={() => deleteMutation.mutate(subscription.id)}
                >
                  {deleteMutation.isPending ? "Deleting…" : "Delete"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete subscription"
                title="Delete subscription"
                className="shrink-0 rounded-xl p-3 text-fg-4 transition-colors hover:bg-danger/10 hover:text-danger cursor-pointer"
              >
                <Trash2 size={18} />
              </button>
              <Button type="submit" disabled={!canSubmit || isPending} variant="primary" size="lg">
                {editMutation.isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          )
        }
      />
    </Modal>
  );
}
