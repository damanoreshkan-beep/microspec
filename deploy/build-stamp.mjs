/** Strip the deploy-only stamp from the compiled JavaScript used to version the offline shell. */
export function stableBundle(body, stamp) {
  return /^[\da-f]{7}$/i.test(stamp) ? body.replaceAll(JSON.stringify(stamp), '"dev"') : body;
}
