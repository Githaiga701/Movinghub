import { handleSendSmsHook } from "@movinghub/api";

// shortcut: OTPs are only logged; add the Africa's Talking sender once the account exists (docs/BUILD_START).
async function send(to: string, text: string) {
  if (process.env.NODE_ENV === "production") throw new Error("No SMS provider configured");
  console.log(`[sms] to ${to}: ${text}`);
}

export async function POST(req: Request) {
  const status = await handleSendSmsHook(await req.text(), Object.fromEntries(req.headers), process.env.SEND_SMS_HOOK_SECRET!, send);
  return new Response(status === 200 ? "{}" : "invalid signature", { status, headers: { "content-type": "application/json" } });
}
