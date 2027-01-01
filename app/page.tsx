import { SiteLayout } from "./site-layout";
import { SiteNav } from "./site-nav";

export default function Home() {
  return (
    <SiteLayout rail={<SiteNav current="/" />}>
      <h1 className="gr-title">gr-ch</h1>
    </SiteLayout>
  );
}
