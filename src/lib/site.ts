import type { Metadata } from "next";

export const siteName = "Stablecoin & DeFi Oversight";
export const subtitle = "Policy and market developments";

export function siteMetadata(section?: string): Metadata {
  const title = section ? `${section} | ${siteName}` : siteName;
  return {
    title,
    description: subtitle,
    openGraph: { type: "website", siteName, title, description: subtitle },
  };
}
