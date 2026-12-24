import "server-only";
import { publicDatabase } from "./supabase/public";

export async function policyFeatures(policyIds: number[]) {
  try {
    const database = publicDatabase();
    const definitions = await database
      .from("feature_definitions")
      .select("id,name,group_name,value_type")
      .order("display_order")
      .order("id");
    if (definitions.error) return null;

    const rows = [];
    // Bound query URLs and paginate by the table's composite primary key.
    for (let start = 0; start < policyIds.length; start += 50) {
      for (let offset = 0; ; offset += 200) {
        const result = await database
          .from("policy_features")
          .select(
            "policy_id,feature_id,value_bool,value_text,value_number,source_url,as_of",
          )
          .in("policy_id", policyIds.slice(start, start + 50))
          .order("policy_id")
          .order("feature_id")
          .range(offset, offset + 199);
        if (result.error) return null;
        rows.push(...result.data);
        if (result.data.length < 200) break;
      }
    }
    return { definitions: definitions.data, rows };
  } catch {
    return null;
  }
}

export type PublishedFeatures = Awaited<ReturnType<typeof policyFeatures>>;
