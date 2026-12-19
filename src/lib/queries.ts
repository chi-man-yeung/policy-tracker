import { unstable_cache } from "next/cache";
import { publicDatabase } from "./supabase/public";
import { publicSettings } from "./env";

export async function publishedPolicies() {
  try {
    const { url } = publicSettings();
    const read = unstable_cache(
      async () => {
        const { data, error } = await publicDatabase()
          .from("policy_overview")
          .select("slug,title,jurisdiction_name,status")
          .order("slug", { ascending: true })
          .limit(8);
        if (error || !Array.isArray(data)) throw new Error("Policy read failed");
        return data;
      },
      ["public-policies", url],
      { revalidate: 60, tags: ["public-policies"] },
    );
    return await read();
  } catch {
    return null;
  }
}
