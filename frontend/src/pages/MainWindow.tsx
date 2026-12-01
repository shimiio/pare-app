import { useState } from "react";
import { Bell, Euro, ChartNoAxesColumn, Lock } from "lucide-react";
import Brand from "#components/ui/Brand";
import LoginModal from "#components/auth/LoginModal";
import SignupModal from "#components/auth/SignupModal";
import Button from "#components/ui/Button";
import Logo from "#components/ui/Logo";

export default function MainWindow() {
  const [modal, setModal] = useState<"login" | "signup" | null>(null);

  return (
    <div className="flex flex-col items-center mx-auto justify-between gap-10 min-h-full">
      <div className="flex flex-col items-center w-full max-w-sm md:max-w-none md:w-auto px-4 md:px-0 mt-16 md:mt-27 2xl:mt-37">
        <Brand size="lg" className="mb-13" />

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
            Log In
          </Button>

          <Button variant="primary" onClick={() => setModal("signup")}>
            Sign Up
          </Button>
        </div>

        <div className="flex flex-col text-center text-xs text-fg-4 mb-12 2xl:mb-15">
          <div className="flex">
            <Lock className="h-4" />
            <p>
              Your data is encrypted and secure. We never sell or share your
              information.
            </p>
          </div>

          <p>
            Open source — verify yourself.{" "}
            <a
              href="https://github.com/shimiio/pare-app"
              target="_blank"
              className="text-fg/60 hover:text-fg duration-150"
            >
              GitHub ↗
            </a>
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-3 md:gap-8 xl:gap-5 w-full md:w-auto">
          <div className="p-4 xl:p-5 bg-surface/40 border border-fg/8 rounded-lg w-full md:w-48 xl:w-55 shadow-lg shadow-black/5">
            <Bell className="opacity-65 xl:h-5 xl:w-5 h-4.5 w-4.5" />
            <h3 className="text-xs text-fg-4 font-medium mt-4 xl:mt-5 mb-2">
              Reminders
            </h3>
            <div className="text-sm">
              <p>Email alerts before</p>
              <p>renewals</p>
            </div>
          </div>

          <div className="p-4 xl:p-5 bg-surface/40 border border-fg/8 rounded-lg w-full md:w-48 xl:w-55 shadow-lg shadow-black/5">
            <Euro className="opacity-65 xl:h-5 xl:w-5 h-4.5 w-4.5" />
            <h3 className="text-xs text-fg-4 font-medium mt-5 mb-2">
              Multi-currency
            </h3>
            <p className="text-sm">Track in any currency</p>
          </div>

          <div className="p-4 xl:p-5 bg-surface/40 border border-fg/8 rounded-lg w-full md:w-48 xl:w-55 shadow-lg shadow-black/5">
            <ChartNoAxesColumn className="opacity-65 xl:h-5 xl:w-5 h-4.5 w-4.5" />
            <h3 className="text-xs text-fg-4 font-medium mt-5 mb-2">
              Analytics
            </h3>
            <div className="text-sm">
              <p>Monthly spending</p>
              <p>charts</p>
            </div>
          </div>
        </div>

        {/* The logo is hard to read on its own, so the first visit explains it */}
        <section className="mt-10 2xl:mt-12 flex items-center gap-5 w-full md:max-w-[38rem] p-5 bg-surface/60 border border-fg/8 rounded-2xl">
          <Logo scale={6} className="hidden min-[400px]:block" />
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

      <div className="text-xs 2xl:text-sm text-center mb-8">
        <span className="text-fg/40">Built by Pavlo · </span>
        <a
          href="https://github.com/shimiio"
          target="_blank"
          className="text-fg/60 hover:text-fg duration-150"
        >
          GitHub ↗
        </a>
      </div>

      {modal == "login" && <LoginModal onClose={() => setModal(null)} />}
      {modal == "signup" && <SignupModal onClose={() => setModal(null)} />}
    </div>
  );
}
