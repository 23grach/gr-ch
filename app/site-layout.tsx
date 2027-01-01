import type { ReactNode } from "react";

export function SiteLayout({
  rail,
  railEnd,
  children,
  plain = false,
}: {
  rail?: ReactNode;
  railEnd?: ReactNode;
  children: ReactNode;
  plain?: boolean;
}) {
  if (plain) {
    return (
      <main id="content" className="gr-custom-main">
        {children}
      </main>
    );
  }

  return (
    <div className="gr-custom-site">
      <aside className="gr-custom-rail">
        <div className="gr-custom-rail-top">{rail}</div>
        {railEnd ? <div className="gr-custom-rail-bottom">{railEnd}</div> : null}
      </aside>
      <main id="content" className="gr-custom-main">
        {children}
      </main>
    </div>
  );
}
