/**
 * addressCache.ts — session-level cache for the user's default delivery address.
 * get_addresses is called once; the result is shared across all three services.
 */

export interface SwiggyAddress {
  id:          string;
  label?:      string;   // "Home", "Work", "Other"
  line1:       string;
  line2?:      string;
  landmark?:   string;
  city?:       string;
  latitude?:   number;
  longitude?:  number;
  isDefault?:  boolean;
}

let _addresses: SwiggyAddress[] | null = null;
let _defaultId: string | null = null;

export function setCachedAddresses(addresses: SwiggyAddress[], defaultAddressId?: string): void {
  _addresses = addresses;
  if (defaultAddressId) {
    _defaultId = defaultAddressId;
    return;
  }
  // Pick: first with isDefault, else label "Home", else first
  const def = addresses.find(a => a.isDefault)
    ?? addresses.find(a => a.label?.toLowerCase() === 'home')
    ?? addresses[0];
  _defaultId = def?.id ?? null;
}

export function getCachedAddresses(): SwiggyAddress[] | null {
  return _addresses;
}

export function getDefaultAddressId(): string | null {
  return _defaultId;
}

export function clearAddressCache(): void {
  _addresses = null;
  _defaultId = null;
}
