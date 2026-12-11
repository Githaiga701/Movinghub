import { Webhook } from "standardwebhooks";

type Payload = { user: { phone: string }; sms: { otp: string } };
export type SmsSender = (to: string, text: string) => Promise<void>;

/**
 * Supabase Auth "send SMS" hook. Verifies the signature, then texts the OTP.
 * Returns the HTTP status for the route to send.
 */
export async function handleSendSmsHook(rawBody: string, headers: Record<string, string>, secret: string, send: SmsSender) {
  let payload: Payload;
  try {
    payload = new Webhook(secret.replace("v1,whsec_", "")).verify(rawBody, headers) as Payload;
  } catch {
    return 401;
  }
  // Supabase stores phones without "+".
  await send(`+${payload.user.phone.replace(/^\+/, "")}`, `MovingHub code: ${payload.sms.otp}`);
  return 200;
}
