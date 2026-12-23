import { DailyNews } from "../daily-news";
import { Crumbs } from "../brief";
import { siteMetadata } from "@/lib/site";
export const dynamic = "force-dynamic";
export const metadata = siteMetadata("Daily news");
export default function News() {
  return (
    <main id="content" className="wrap brief">
      <Crumbs current="Daily news" />
      <h1>Daily news</h1>
      <DailyNews />
    </main>
  );
}
