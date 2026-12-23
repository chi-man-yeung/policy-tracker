import "server-only";
import { publicDatabase } from "./supabase/public";
import type { Assessment } from "./frameworks";
export async function assessments() {
  try {
    const { data, error } = await publicDatabase().rpc("framework_map");
    return !error && Array.isArray(data) ? (data as Assessment[]) : null;
  } catch {
    return null;
  }
}
