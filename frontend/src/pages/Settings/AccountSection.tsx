import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import Button from "#components/ui/Button";
import { CARD } from "../../components/ui/surfaces";
import { logout } from "../../api/auth";
import { changeUserEmail, updateUserName } from "../../api/user";
import { useAuthStore } from "../../store/useAuthStore";
import type { User } from "../../types";
import { EditableRow, Section } from "./parts";

const EMAIL = /^\S+@\S+\.\S+$/;

export default function AccountSection({ user }: { user: User }) {
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const refreshUser = () => queryClient.invalidateQueries({ queryKey: ["user"] });

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.clear();
      clearAuth();
      navigate("/");
    },
  });

  return (
    <>
      {/* Who is signed in, and the way out */}
      <div className={`${CARD} flex items-center gap-4 p-4 md:p-5`}>
        <span
          aria-hidden="true"
          className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-pear/15 font-pixel text-2xl text-pear"
        >
          {user.name.trim().charAt(0).toUpperCase() || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold text-fg">{user.name}</p>
          <p className="truncate text-sm text-fg-4">{user.email}</p>
        </div>
        <Button
          size="sm"
          className="shrink-0"
          disabled={logoutMutation.isPending}
          onClick={() => logoutMutation.mutate()}
        >
          <LogOut size={14} />
          <span className="hidden sm:inline">Log out</span>
        </Button>
      </div>

      <Section title="Account">
        <EditableRow
          title="Name"
          value={user.name}
          inputProps={{ name: "name", autoComplete: "name" }}
          validate={(v) => (v ? null : "Name can't be empty")}
          save={(v) => updateUserName(v).then(refreshUser)}
        />
        <EditableRow
          title="Email"
          value={user.email}
          hint="You'll be asked to verify the new address for reminders"
          inputProps={{
            name: "email",
            inputMode: "email",
            autoComplete: "email",
            autoCapitalize: "none",
            autoCorrect: "off",
            spellCheck: false,
          }}
          validate={(v) => (EMAIL.test(v) ? null : "That doesn't look like an email address")}
          save={(v) => changeUserEmail(v).then(refreshUser)}
        />
      </Section>
    </>
  );
}
