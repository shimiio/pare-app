import Brand from "#components/ui/Brand";
import { Link } from "react-router-dom";
import { buttonClasses } from "../components/ui/buttonStyles";
import Credits from "#components/ui/Credits";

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
          className={buttonClasses("primary", "md")}
          to="/"
        >
          Go Home
        </Link>
      </div>

      <Credits />
    </div>
  );
}
