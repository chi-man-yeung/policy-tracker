import { siteName, siteMetadata } from "@/lib/site";
import localFont from "next/font/local";
import "./globals.css";
import "./brief.css";
import { Navigation } from "./navigation";

const serif = localFont({
  src: "../../node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-wght-normal.woff2",
  weight: "200 900",
  variable: "--serif",
  display: "swap",
});
const sans = localFont({
  src: "../../node_modules/@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2",
  weight: "200 900",
  variable: "--sans",
  display: "swap",
});
export const metadata = {
  ...siteMetadata(),
  icons: { icon: { url: "/horizon.svg", type: "image/svg+xml", sizes: "any" } },
  applicationName: siteName,
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={serif.variable + " " + sans.variable}>
      <body>
        <a className="skip" href="#content">
          Skip to content
        </a>
        <Navigation />
        {children}
        <footer>
          <div className="wrap">
            For information only. This tracker does not provide legal or
            investment advice.
          </div>
        </footer>
      </body>
    </html>
  );
}
