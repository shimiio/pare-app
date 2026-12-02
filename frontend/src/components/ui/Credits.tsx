const LINK = "text-fg/60 hover:text-fg duration-150";

// The footer line on the public pages: who built it, with the portfolio and GitHub
export default function Credits() {
  return (
    <p className="text-xs 2xl:text-sm text-center mb-8">
      <span className="text-fg/40">Built by Pavlo · </span>
      <a href="https://kasian.dev" target="_blank" rel="noopener" className={LINK}>
        kasian.dev ↗
      </a>
      <span className="text-fg/40"> · </span>
      <a href="https://github.com/shimiio" target="_blank" rel="noopener" className={LINK}>
        GitHub ↗
      </a>
    </p>
  );
}
