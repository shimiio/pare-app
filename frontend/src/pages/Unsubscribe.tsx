import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BellOff, CircleAlert, LoaderCircle } from "lucide-react";
import Button from "#components/ui/Button";
import StatusPage, { MarkTile } from "#components/ui/StatusPage";
import { buttonClasses } from "../components/ui/buttonStyles";

type UnsubscribeState = "loading" | "success" | "already" | "invalid" | "error";

export default function Unsubscribe() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  // without a token there is nothing to request, so the page starts in its final state
  const [state, setState] = useState<UnsubscribeState>(
    token ? "loading" : "invalid",
  );

  const request = useRef<Promise<UnsubscribeState> | null>(null);

  useEffect(() => {
    if (!token) return;

    // StrictMode runs effects twice in development. Unsubscribing is a POST that
    // changes data, so it is sent once and kept in a ref; every run of the effect
    // then waits for that same answer. (Returning early on the second run left the
    // page on "Turning reminders off…" for good: the first run's cleanup had already
    // switched its own update off.)
    // The request is deliberately not aborted on unmount: the user asked to be
    // unsubscribed, so the server should finish the job. Only the UI update is skipped.
    request.current ??= fetch(`/api/unsubscribe?token=${encodeURIComponent(token)}`, {
      method: "POST",
    })
      .then((res): UnsubscribeState => {
        if (res.status === 200) return "success";
        if (res.status === 404) return "invalid";
        if (res.status === 409) return "already";
        return "error";
      })
      .catch((): UnsubscribeState => "error");

    let active = true;
    request.current.then((result) => {
      if (active) setState(result);
    });

    return () => {
      active = false;
    };
  }, [token]);

  return <UnsubscribeMessage state={state} />;
}

const HOME = (
  <Link className={buttonClasses("primary", "md")} to="/">
    Go to pare
  </Link>
);

function UnsubscribeMessage({ state }: { state: UnsubscribeState }) {
  switch (state) {
    case "loading":
      return (
        <StatusPage
          mark={
            <MarkTile tone="muted">
              <LoaderCircle size={20} className="animate-spin" />
            </MarkTile>
          }
          title="Turning reminders off…"
        />
      );
    case "success":
      return (
        <StatusPage
          mark={
            <MarkTile tone="pear">
              <BellOff size={20} />
            </MarkTile>
          }
          title="Reminders are off"
          action={HOME}
        >
          We won't email you before payments any more. To turn them back on,
          verify your email again in Settings.
        </StatusPage>
      );
    case "already":
      return (
        <StatusPage
          mark={
            <MarkTile tone="muted">
              <BellOff size={20} />
            </MarkTile>
          }
          title="Reminders were already off"
          action={HOME}
        >
          There is nothing else to do here.
        </StatusPage>
      );
    case "invalid":
      return (
        <StatusPage
          mark={
            <MarkTile tone="danger">
              <CircleAlert size={20} />
            </MarkTile>
          }
          title="This link doesn't work"
          action={HOME}
        >
          It may be old or cut short. Use the link from your latest reminder
          email.
        </StatusPage>
      );
    case "error":
      return (
        <StatusPage
          mark={
            <MarkTile tone="danger">
              <CircleAlert size={20} />
            </MarkTile>
          }
          title="Something went wrong"
          action={
            <Button
              variant="primary"
              size="md"
              onClick={() => window.location.reload()}
            >
              Try again
            </Button>
          }
        >
          We couldn't turn reminders off. Please try again in a few minutes.
        </StatusPage>
      );
  }
}
