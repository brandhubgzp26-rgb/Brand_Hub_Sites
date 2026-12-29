import { randomInt, createHash } from "crypto";

export function createOtp() {
  return String(randomInt(100000, 1000000));
}

export function hashOtp(otp: string) {
  return createHash("sha256").update(otp).digest("hex");
}
