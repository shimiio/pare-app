import Brand from "#components/ui/Brand";
import { Link } from "react-router-dom";

// pages/NotFound.tsx
export default function NotFound() {
  return (
    <div className="flex flex-col items-center mx-auto justify-between h-dvh text-fg">
      <div className="flex flex-col items-center mt-27 2xl:mt-37">
        <Brand size="lg" className="mb-30" />

        <div className="text-3xl font-bold mb-2 text-center text-danger">
          404
        </div>

        <p className="mb-11.5 text-fg-3 text-center text-sm">
          Page not found
        </p>

        <Link
          className="px-4 py-2 bg-pear text-ink hover:bg-pear-light rounded-lg font-medium duration-150 shadow-md shadow-pear/10 cursor-pointer"
          to="/"
        >
          Go Home
        </Link>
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
    </div>
  );
}
