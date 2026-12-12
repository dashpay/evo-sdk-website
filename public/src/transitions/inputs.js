export function hasValue(value) {
  return value !== undefined && value !== null && value !== '';
}

export function required(value, label) {
  if (!hasValue(value)) throw new Error(`${label} is required`);
  return value;
}

export function unsignedInteger(value, label, max = Number.MAX_SAFE_INTEGER) {
  const integer = Number(required(value, label));
  if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(integer) || integer > max) {
    throw new Error(`${label} must be an integer between 0 and ${max}`);
  }
  return integer;
}

export function unsignedBigInt(value, label) {
  const text = String(required(value, label));
  if (!/^\d+$/.test(text) || (typeof value === 'number' && !Number.isSafeInteger(value))
    || BigInt(text) > 0xffffffffffffffffn) {
    throw new Error(`${label} must be an unsigned 64-bit integer`);
  }
  return BigInt(text);
}
