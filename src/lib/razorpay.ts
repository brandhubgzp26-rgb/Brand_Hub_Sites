import "server-only";
import Razorpay from "razorpay";

export class RazorpayConfigurationError extends Error {
  constructor() {
    super("Razorpay is not configured.");
    this.name = "RazorpayConfigurationError";
  }
}

export function isRazorpayAuthenticationError(error: unknown) {
  if (typeof error !== "object" || error === null || !("statusCode" in error)) return false;
  return error.statusCode === 401 || error.statusCode === "401";
}

export function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const publicKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!keyId || !keySecret || (publicKeyId && publicKeyId !== keyId)) {
    throw new RazorpayConfigurationError();
  }
  return {
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
    keyId: publicKeyId || keyId,
    keySecret,
  };
}
