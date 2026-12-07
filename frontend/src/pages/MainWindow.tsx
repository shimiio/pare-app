import { useState } from "react";
import { Bell, Coins, ChartNoAxesColumn } from "lucide-react";
import Brand from "#components/ui/Brand";
import LoginModal from "#components/auth/LoginModal";
import SignupModal from "#components/auth/SignupModal";
import Button from "#components/ui/Button";
import PearAnimation from "#components/ui/PearAnimation";
import Credits from "#components/ui/Credits";
import { CARD } from "../components/ui/surfaces";
import { demoErrorMessage, useStartDemo } from "../hooks/useDemo";

// What the app does, in the words the app itself uses on its pages
const FEATURES = [
  { icon: Bell, title: "Reminders", text: "An email before each payment, at the hour you pick" },
  { icon: Coins, title: "Any currency", text: "Each price in its own currency, totals in yours" },
  { icon: ChartNoAxesColumn, title: "Analytics", text: "Where the money goes, and what is due next" },
];

export default function MainWindow() {
  const [modal, setModal] = useState<"login" | "signup" | null>(null);
  const demo = useStartDemo();

  return (
    <div className="flex flex-col items-center mx-auto justify-between gap-10 flex-1">
      {/* The top gap follows the window's height, not its width: a wide laptop can be short.
          The rest of the page is about 880px tall, so the gap takes what is left above 56rem
          (896px), between 40px and 148px: on a 1080p screen the page fits with no scroll. */}
      <div className="flex flex-col items-center w-full max-w-sm md:max-w-none md:w-auto px-4 md:px-0 mt-16 md:mt-[clamp(2.5rem,100vh-56rem,9.25rem)]">
        <Brand size="lg" className="mb-10" />

        <div className="text-2xl min-[360px]:text-3xl font-bold mb-5.5 text-center">
          <p className="mb-1">You probably pay for</p>
          <p>more than you think.</p>
        </div>

        <p className="mb-11.5 text-fg-3 text-center text-sm max-w-xs md:max-w-none">
          See every subscription in one place, and peel your spending down to
          what you actually use.
        </p>

        <div className="flex gap-3 mb-4 2xl:mb-5">
          <Button
            variant="secondary"
            className="backdrop-blur-xs"
            onClick={() => setModal("login")}
          >
            Log in
          </Button>

          <Button variant="primary" onClick={() => setModal("signup")}>
            Sign up
          </Button>
        </div>

        {/* For a look around without an account (a portfolio visitor, say): sample data of their own */}
        <button
          type="button"
          disabled={demo.isPending}
          onClick={() => demo.mutate()}
          className="mb-4 2xl:mb-5 text-sm text-fg-3 underline decoration-fg/25 underline-offset-4 hover:text-fg hover:decoration-fg/60 duration-150 cursor-pointer disabled:cursor-wait disabled:opacity-60"
        >
          {demo.isPending ? "Setting up the demo…" : "Or try the demo, no sign-up"}
        </button>
        {demo.isError && (
          <p role="alert" className="-mt-2 mb-4 text-xs text-danger">
            {demoErrorMessage(demo.error)}
          </p>
        )}

        {/* What people worry about before signing up, said as facts they can check */}
        <div className="mb-12 2xl:mb-15 flex flex-col items-center gap-1 text-center text-xs text-fg-4">
          <p>No bank or card access: you add your subscriptions yourself.</p>
          <p>
            Open source, so you can see what it does.{" "}
            <a
              href="https://github.com/shimiio/pare-app"
              target="_blank"
              rel="noopener"
              className="text-fg-3 hover:text-fg duration-150"
            >
              GitHub ↗
            </a>
          </p>
        </div>

        <ul className="grid w-full gap-3 md:w-auto md:grid-cols-3 md:gap-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className={`${CARD} p-4 xl:p-5 md:w-52 xl:w-56`}>
              <Icon className="h-4.5 w-4.5 xl:h-5 xl:w-5 text-fg-3" aria-hidden="true" />
              <h3 className="mt-4 mb-1.5 text-xs font-medium text-fg-4">{title}</h3>
              <p className="text-sm text-pretty">{text}</p>
            </li>
          ))}
        </ul>

        {/* The logo is hard to read on its own, so the first visit explains it */}
        <section className={`${CARD} mt-10 2xl:mt-12 flex items-center gap-5 w-full md:max-w-[38rem] p-5`}>
          <PearAnimation play="calm" scale={3} className="hidden min-[400px]:block" />
          <div>
            <h2 className="font-pixel text-xl leading-none text-fg">why a pear?</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-fg-3">
              <span className="text-fg-2">Pare</span> sounds like{" "}
              <span className="text-fg-2">pear</span>, and to pare is to cut the
              peel off a fruit, or to cut something down. The pear is half
              peeled: your spending, trimmed to what you actually use.
            </p>
          </div>
        </section>
      </div>

      <Credits />

      {modal == "login" && <LoginModal onClose={() => setModal(null)} onSwitch={() => setModal("signup")} />}
      {modal == "signup" && <SignupModal onClose={() => setModal(null)} onSwitch={() => setModal("login")} />}
    </div>
  );
}
