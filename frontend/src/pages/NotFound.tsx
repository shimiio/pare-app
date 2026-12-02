import { Link } from "react-router-dom";
import StatusPage from "#components/ui/StatusPage";
import { buttonClasses } from "../components/ui/buttonStyles";

export default function NotFound() {
  return (
    <StatusPage
      mark={<p className="mb-1 font-pixel text-6xl leading-none text-pear">404</p>}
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
