import { Webhook } from "standardwebhooks";
import { describe, expect, it, vi } from "vitest";
import { handleSendSmsHook } from "./sms-hook";

const secret = "v1,whsec_" + Buffer.from("a-test-secret-that-is-long-enough").toString("base64");
const body = JSON.stringify({ user: { phone: "254712345678" }, sms: { otp: "123456" } });
const sign = (s = secret) => {
  const id = "msg_1";
  const ts = new Date();
  const signature = new Webhook(s.replace("v1,whsec_", "")).sign(id, ts, body);
  return { "webhook-id": id, "webhook-timestamp": String(Math.floor(ts.getTime() / 1000)), "webhook-signature": signature };
};

describe("send SMS hook", () => {
  it("texts the OTP when the signature is valid", async () => {
    const send = vi.fn(async () => {});
    expect(await handleSendSmsHook(body, sign(), secret, send)).toBe(200);
    expect(send).toHaveBeenCalledWith("+254712345678", "MovingHub code: 123456");
  });
  it("rejects a bad signature without sending", async () => {
    const send = vi.fn(async () => {});
    const other = "v1,whsec_" + Buffer.from("some-other-secret-also-long-enough").toString("base64");
    expect(await handleSendSmsHook(body, sign(other), secret, send)).toBe(401);
    expect(await handleSendSmsHook(body, {}, secret, send)).toBe(401);
    expect(send).not.toHaveBeenCalled();
  });
});
