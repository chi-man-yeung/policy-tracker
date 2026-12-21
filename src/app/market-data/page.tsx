import { siteMetadata } from "@/lib/site";
import { Crumbs } from "../brief";
export const metadata = siteMetadata("Market data oversight");
export default function Market() {
  return (
    <main className="wrap brief" id="content">
      <Crumbs current="Market data" />
      <h1>Market data oversight</h1>
      <p>Coming later. No market data is available yet.</p>
    </main>
  );
}
