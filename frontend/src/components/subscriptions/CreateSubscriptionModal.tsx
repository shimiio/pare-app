import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../ui/Modal";
import Button from "#components/ui/Button";
import SubscriptionForm from "./SubscriptionForm";
import { createSubscription } from "../../api/subscriptions";
import { getErrorMessages } from "../../utils/errorUtils";

type Props = {
  onClose: () => void;
};

export default function CreateSubscriptionModal({ onClose }: Props) {
  const [isClosing, setIsClosing] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const queryClient = useQueryClient();

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => onClose(), 200);
  };

  const mutation = useMutation({
    mutationFn: createSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
      onClose();
    },
    onError: (error) => setErrors(getErrorMessages(error)),
  });

  return (
    <Modal title="New subscription" onClose={handleClose} isClosing={isClosing} className="md:max-w-md lg:max-w-3xl">
      <SubscriptionForm
        errors={errors}
        onSubmit={(data) => mutation.mutate(data)}
        actions={(canSubmit) => (
          // Disabled while sending, so a double click can't add it twice
          <Button type="submit" disabled={!canSubmit || mutation.isPending} variant="primary" size="lg">
            {mutation.isPending ? "Adding…" : "Add subscription"}
          </Button>
        )}
      />
    </Modal>
  );
}
