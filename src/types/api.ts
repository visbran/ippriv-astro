/**
 * TypeScript Types for IP Privacy API
 * 
 * Matching the ippriv backend API responses
 */

/**
 * IP Detection Response
 * GET /api/ip
 */
export interface IPResponse {
  ipv4: string;
  ipv6?: string;
  timestamp: string;
}

/**
 * Geolocation Response
 * GET /api/geo/:ip
 */
export interface GeoResponse {
  ip: string;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  lat: number;
  lon: number;
  /** null when unknown */
  timezone: string | null;
  /** Name of the network that announces the address, null when unknown */
  isp?: string | null;
  attribution?: string;
}

/**
 * DNS Information Response
 * GET /api/dns/:ip
 */
export interface DNSResponse {
  ip: string;
  hostname: string;
  ptrRecords?: string[];
}

/**
 * null means the signal is unknown. Never read it as "not detected".
 * For isHosting, it means the network is not on our list of hosting networks.
 */
export type SecuritySignal = boolean | null;

/**
 * Security Check Response
 * GET /api/security/:ip
 */
export interface SecurityResponse {
  ip: string;
  isVPN: SecuritySignal;
  isProxy: SecuritySignal;
  isTor: SecuritySignal;
  isHosting: SecuritySignal;
  asn?: string | null;
  org?: string | null;
  attribution?: string;
}
