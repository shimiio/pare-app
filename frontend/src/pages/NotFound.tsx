import { Link } from "react-router-dom";
import PearAnimation from "#components/ui/PearAnimation";
import StatusPage from "#components/ui/StatusPage";
import { buttonClasses } from "../components/ui/buttonStyles";

export default function NotFound() {
  return (
    <StatusPage
      mark={
        // The pear stands in for the zero, so screen readers get the number as text
        <div className="mb-1 flex items-center font-pixel text-8xl leading-none text-pear">
          <span className="sr-only">404</span>
          <span aria-hidden="true">4</span>
          <PearAnimation play="once" scale={3} />
          <span aria-hidden="true">4</span>
        </div>
      }
      title="This page was pared away"
      action={
        <Link className={buttonClasses("primary", "md")} to="/">
          Go to pare
        </Link>
      }
    >
      The link may be old or mistyped.
    </StatusPage>
  );
}
