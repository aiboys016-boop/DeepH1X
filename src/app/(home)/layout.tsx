import HomeLayoutClient from "./home-layout-client";

// DeepH1X home screens are fully client-side (local PowerSync SQLite + localStorage
// auth session), so skip static prerendering — render on demand in the browser.
export const dynamic = "force-dynamic";

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return <HomeLayoutClient>{children}</HomeLayoutClient>;
}
