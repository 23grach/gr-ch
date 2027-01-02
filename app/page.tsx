import { OwnerRail } from "./owner-rail";
import { SiteLayout } from "./site-layout";
import { SiteNav } from "./site-nav";

export default function Home() {
  return (
    <SiteLayout rail={<SiteNav current="/" />} railEnd={<OwnerRail />}>
      <h1 className="gr-title">gr-ch</h1>
    </SiteLayout>
  );
}
