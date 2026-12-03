import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import Button from "#components/ui/Button";
import { Field, FormErrors } from "#components/ui/Form";
import { INPUT } from "../../components/ui/surfaces";
import { changeUserPassword } from "../../api/user";
import { getErrorMessages } from "../../utils/errorUtils";
import { Row, Section } from "./parts";

const PASSWORD_INPUT = `${INPUT} [&::-ms-reveal]:invert [&::-ms-reveal]:opacity-60`;

export default function SecuritySection({ isDemo }: { isDemo: boolean }) {
  const [isEditing, setIsEditing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  // Shown after a change, so saving does not just silently close the form
  const [changed, setChanged] = useState(false);

  const close = () => {
    setIsEditing(false);
    setCurrentPassword("");
    setNewPassword("");
    setErrors([]);
  };

  const mutation = useMutation({
    mutationFn: () => changeUserPassword(currentPassword, newPassword),
    onSuccess: () => {
      close();
      setChanged(true);
    },
    onError: (error) => setErrors(getErrorMessages(error)),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      setErrors(["Fill in both passwords"]);
      return;
    }
    mutation.mutate();
  };

  return (
    <Section title="Security">
      {isDemo ? (
        <Row title="Password" description="None in the demo: it opens from the start page" />
      ) : !isEditing ? (
        <Row
          title="Password"
          description={changed ? <span className="text-pear">Password changed</span> : undefined}
          action={
            <Button
              size="sm"
              onClick={() => {
                setChanged(false);
                setIsEditing(true);
              }}
            >
              Change password
            </Button>
          }
        />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-4 md:p-5">
          <p className="text-sm font-medium text-fg">Change password</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Current password">
              <input
                type="password"
                name="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                autoFocus
                className={PASSWORD_INPUT}
              />
            </Field>
            <Field label="New password" hint="At least 8 characters, with an uppercase letter and a number">
              <input
                type="password"
                name="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                className={PASSWORD_INPUT}
              />
            </Field>
          </div>
          <FormErrors errors={errors} />
          <div className="flex justify-end gap-2">
            <Button size="sm" onClick={close} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button type="submit" size="sm" variant="primary" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving…" : "Save password"}
            </Button>
          </div>
        </form>
      )}
    </Section>
  );
}
