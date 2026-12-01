import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import Modal from "../ui/Modal";
import Logo from "#components/ui/Logo";
import Button from "#components/ui/Button";
import { Field, FormErrors } from "#components/ui/Form";
import { INPUT, MODAL_BODY, MODAL_FOOTER } from "../ui/surfaces";
import { register } from "../../api/auth";
import { useAuthStore } from "../../store/useAuthStore";
import { getErrorMessages } from "../../utils/errorUtils";

type Props = {
  onClose: () => void;
  onSwitch?: () => void; // to the log-in form
};

export default function SignupModal({ onClose, onSwitch }: Props) {
  const [isClosing, setIsClosing] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const setToken = useAuthStore((state) => state.setToken);
  const navigate = useNavigate();

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => onClose(), 200);
  };

  const mutation = useMutation({
    mutationFn: () => register(name, email, password),
    onSuccess: (response) => {
      setToken(response.data.jwtToken);
      navigate("/dashboard");
      onClose();
    },
    onError: (error) => setErrors(getErrorMessages(error)),
  });

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <Modal
      title="Create an account"
      icon={<Logo scale={2} />}
      onClose={handleClose}
      isClosing={isClosing}
      className="md:max-w-sm"
    >
      <form onSubmit={handleSignup} className="flex flex-col text-left">
        <div className={MODAL_BODY}>
          <Field label="Name">
            <input
              name="name"
              value={name}
              placeholder="What should we call you?"
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              className={INPUT}
            />
          </Field>
          <Field label="Email">
            <input
              name="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={email}
              placeholder="you@example.com"
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              className={INPUT}
            />
          </Field>
          <Field label="Password" hint="At least 8 characters, with an uppercase letter and a number">
            <input
              type="password"
              name="password"
              value={password}
              placeholder="••••••••"
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              className={`${INPUT} [&::-ms-reveal]:invert [&::-ms-reveal]:opacity-60`}
            />
          </Field>
        </div>

        <div className={MODAL_FOOTER}>
          <FormErrors errors={errors} />
          <Button type="submit" disabled={mutation.isPending} variant="primary" size="lg">
            {mutation.isPending ? "Creating account…" : "Create account"}
          </Button>
          {onSwitch && (
            <p className="text-center text-sm text-fg-4">
              Already have one?{" "}
              <button type="button" onClick={onSwitch} className="text-pear hover:text-pear-light cursor-pointer">
                Log in
              </button>
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
