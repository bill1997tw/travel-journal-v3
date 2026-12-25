"use strict";

// Reads a Google Maps link without ever loading a Google page: short links are followed by HEAD
// redirects only, the place is parsed from the final URL, and coordinates are reverse geocoded by
// OpenStreetMap Nominatim. An address that cannot be confirmed stays empty.
const { mapsLinkKind, parseMapsLink } = require("../daily-tools");

const USER_AGENT = "VoyageBook/1.0 (+https://travel-journal-v3.vercel.app)";
const REDIRECT_TIMEOUT_MS = 3500;
const GEOCODE_TIMEOUT_MS = 3500;
const GEOCODE_INTERVAL_MS = 1100; // Nominatim allows at most one request per second.
const GEOCODE_MAX_WAIT_MS = 2200;
const GEOCODE_CACHE_SIZE = 200;
const ADDRESS_LANGUAGES = "zh-TW,zh-Hant,zh-HK,zh";
const HOUSE_NUMBER_RADIUS_M = 20;
const ROAD_RADIUS_M = 200;

const ADDRESS_PARTS = new Set([
  "house_number", "road", "administrative", "neighbourhood", "hamlet", "quarter", "village", "suburb",
  "borough", "city_district", "district", "town", "city", "municipality", "county", "province", "state"
]);
const EAST_ASIA = { jp: "日本", kr: "韓國", cn: "中國", hk: "香港", mo: "澳門" };

const geocodeCache = new Map();
let nextGeocodeAt = 0;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// Returns {url} or {reason}. Only Google's own short-link hosts are ever contacted.
async function followShortLink(link, fetchImpl) {
  const signal = AbortSignal.timeout(REDIRECT_TIMEOUT_MS);
  let current = link;
  for (let hop = 0; hop < 4; hop += 1) {
    const kind = mapsLinkKind(current);
    if (kind === "full") return { url: current };
    if (kind !== "short") return { reason: hop ? "no_place" : "not_google_maps" };
    const target = new URL(current);
    target.protocol = "https:";
    let response;
    try {
      response = await fetchImpl(target.href, {
        method: "HEAD", redirect: "manual", headers: { "user-agent": USER_AGENT }, signal
      });
    } catch {
      return { reason: "lookup_failed" };
    }
    const location = response.headers.get("location");
    if (response.status === 404 || response.status === 410) return { reason: "short_link_dead" };
    if (response.status < 300 || response.status > 399 || !location) return { reason: "lookup_failed" };
    current = new URL(location, target).href;
  }
  return { reason: "lookup_failed" };
}

function distanceInMetres(from, to) {
  const rad = Math.PI / 180;
  const x = (to.lng - from.lng) * rad * Math.cos(((from.lat + to.lat) / 2) * rad);
  return Math.hypot(x, (to.lat - from.lat) * rad) * 6371000;
}

const normalizeName = value => String(value || "").normalize("NFKC").toLowerCase().replace(/[\s\-_.,()]/g, "");

// Nominatim answers with the nearest mapped object, often a neighbour. Its name is never used, and its
// house number only counts when that object is the place itself or practically on top of the pin.
function formatAddress(data, point, placeName = "") {
  const address = data?.address;
  if (!address || data.error) return "";
  const pick = value => String(value || "").split(/\s*[/;]\s*/).pop().trim();
  const distance = distanceInMetres(point, { lat: Number(data.lat), lng: Number(data.lon) });
  const [found, wanted] = [normalizeName(data.name), normalizeName(placeName)];
  const samePlace = found.length > 1 && wanted.length > 1 && (found.includes(wanted) || wanted.includes(found));
  const road = distance <= ROAD_RADIUS_M || samePlace ? pick(address.road) : "";
  const house = distance <= HOUSE_NUMBER_RADIUS_M || samePlace ? pick(address.house_number) : "";
  const areas = Object.entries(address)
    .filter(([key, value]) => ADDRESS_PARTS.has(key) && key !== "road" && key !== "house_number" && pick(value))
    .map(([, value]) => pick(value));

  if (address.country_code === "tw") {
    const top = [address.county, address.city, address.state].map(pick).find(name => /[縣市]$/.test(name));
    const district = areas.find(name => name !== top && /[區鄉鎮市]$/.test(name));
    if (!top || !district) return "";
    const local = road || areas.find(name => /[里村]$/.test(name)) || "";
    return top + district + local + (road && house ? house.replace(/號$/, "") + "號" : "");
  }

  const parts = [road && house, road || (!address.road && house), ...areas].filter(Boolean);
  // Tokyo is the one prefecture that Nominatim leaves out of the parts.
  if (address["ISO3166-2-lvl4"] === "JP-13" && !parts.includes("東京都")) parts.push("東京都");
  if (!areas.length) return "";
  const country = EAST_ASIA[address.country_code];
  if (!country) return [...new Set([...parts, pick(address.country)])].filter(Boolean).join(", ");
  return [country, ...parts.reverse()].reduce((whole, part) => {
    if (!whole) return part;
    const tail = dropRepeatedTail(whole, part);
    const joined = /[\u3040-\u30ff\u3400-\u9fff]$/.test(tail) && /^[\u3040-\u30ff\u3400-\u9fff\d]/.test(part);
    return tail + (joined ? "" : " ") + part;
  }, "");
}

// 浅草 + 浅草二丁目 reads 浅草二丁目, not 浅草浅草二丁目.
function dropRepeatedTail(whole, part) {
  for (let size = Math.min(whole.length, part.length); size > 1; size -= 1) {
    if (whole.endsWith(part.slice(0, size))) return whole.slice(0, -size);
  }
  return whole;
}

async function reverseGeocode(point, placeName, fetchImpl) {
  const key = `${point.lat.toFixed(5)},${point.lng.toFixed(5)}`;
  let data = geocodeCache.get(key);
  if (!data) {
    const delay = Math.max(0, nextGeocodeAt - Date.now());
    if (delay > GEOCODE_MAX_WAIT_MS) return "";
    nextGeocodeAt = Date.now() + delay + GEOCODE_INTERVAL_MS;
    if (delay) await wait(delay);
    const params = new URLSearchParams({
      format: "jsonv2", lat: String(point.lat), lon: String(point.lng),
      zoom: "18", addressdetails: "1", "accept-language": ADDRESS_LANGUAGES
    });
    try {
      const response = await fetchImpl(`https://nominatim.openstreetmap.org/reverse?${params}`, {
        headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(GEOCODE_TIMEOUT_MS)
      });
      if (!response.ok) {
        // Status only: links and coordinates stay out of the logs.
        console.error("maps_reverse_geocode_failed", { status: response.status });
        return "";
      }
      data = await response.json();
    } catch {
      console.error("maps_reverse_geocode_failed", { status: "unreachable" });
      return "";
    }
    if (geocodeCache.size >= GEOCODE_CACHE_SIZE) geocodeCache.delete(geocodeCache.keys().next().value);
    geocodeCache.set(key, data);
  }
  return formatAddress(data, point, placeName);
}

async function resolvePlace(link, fetchImpl = fetch) {
  const followed = await followShortLink(link, fetchImpl);
  if (followed.reason) return { ok: false, reason: followed.reason };
  const place = parseMapsLink(followed.url);
  if (place.reason) return { ok: false, reason: place.reason };

  let { address } = place;
  let addressSource = address ? "link" : "";
  if (!address && place.point) {
    address = await reverseGeocode(place.point, place.name, fetchImpl);
    if (address) addressSource = "osm";
  }
  // The query string only carries tracking and session parameters once the path holds the place.
  const resolved = new URL(followed.url);
  if (/^\/maps\/(?:place|search)\/./.test(resolved.pathname)) resolved.search = "";
  resolved.hash = "";
  return {
    ok: true, reason: "", name: place.name, address, addressSource,
    lat: place.point?.lat ?? null, lng: place.point?.lng ?? null, approximate: place.approximate,
    resolvedUrl: resolved.href,
    // Kept for pages still running an older cached app.
    rating: "", hours: "", category: "", source: addressSource || "link"
  };
}

module.exports = async (req, res) => {
  const link = String(req.query?.url || "").trim();
  if (!mapsLinkKind(link)) {
    res.status(400).json({ ok: false, reason: "not_google_maps", error: "A valid Google Maps URL is required." });
    return;
  }
  try {
    res.status(200).json(await resolvePlace(link));
  } catch {
    res.status(500).json({ ok: false, reason: "lookup_failed", error: "Failed to read the Google Maps link." });
  }
};

module.exports._test = { formatAddress, followShortLink, resolvePlace };
