import { createHmac, timingSafeEqual } from 'node:crypto';
export function verifyHmac(secret, message, signature) {
  if (typeof secret !== 'string' || !secret || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(message).digest();
  const actual = Buffer.from(signature, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export function verifyCheckoutSignature(secret, storedOrder, payment, signature) {
  if (!/^order_[A-Za-z0-9]+$/.test(storedOrder || '') || !/^pay_[A-Za-z0-9]+$/.test(payment || '')) return false;
  return verifyHmac(secret, `${storedOrder}|${payment}`, signature);
}
