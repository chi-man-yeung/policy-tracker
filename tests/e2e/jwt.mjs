import { createHmac } from "node:crypto";
export const api = "http://127.0.0.1:" + Number(process.env.PT_PORT);
export const subject = (id) => "00000000-0000-0000-0000-00000000000" + id;
export function sign(
  id,
  aal = "aal2",
  method = aal === "aal2" ? "totp" : "password",
) {
  const encode = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
  const input =
    encode({ alg: "HS256", typ: "JWT" }) +
    "." +
    encode({
      sub: subject(id),
      role: "authenticated",
      is_anonymous: false,
      aal,
      amr: [{ method }],
      exp: 2000000000,
    });
  return (
    input +
    "." +
    createHmac("sha256", process.env.PGRST_JWT_SECRET)
      .update(input)
      .digest("base64url")
  );
}
