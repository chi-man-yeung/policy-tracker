import { siteName, siteMetadata } from "@/lib/site";
import localFont from "next/font/local";
import "./globals.css";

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
        <header className="wrap flex items-center gap-3">
          <svg
            width="34"
            height="34"
            viewBox="0 0 34 34"
            aria-hidden="true"
            fill="currentColor"
          >
            <path d="M1 9 17 1l16 8-16 8zM1 17l5-2.5L17 20l11-5.5 5 2.5-16 8zM1 25l5-2.5L17 28l11-5.5 5 2.5-16 8z" />
          </svg>
          <span translate="no">{siteName}</span>
        </header>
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
