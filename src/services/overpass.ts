// services/overpass.ts

export type Place = {
  id: string; // "node-123" / "way-456" — OSM এ type ভেদে id এক হতে পারে, তাই type সহ
  name: string;
  phone: string;
  latitude: number;
  longitude: number;
  distance: number; // কিলোমিটারে
};

export const NO_PHONE = "Phone number not available";

const OVERPASS_SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

const REQUEST_TIMEOUT_MS = 12000; // প্রতি সার্ভারের জন্য

// দুই পয়েন্টের দূরত্ব (কিমি)
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// একটা সার্ভারে অনুরোধ পাঠায় (timeout সহ); ব্যর্থ হলে error throw করে
const requestServer = async (
  server: string,
  query: string,
  controller: AbortController
) => {
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(server, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "data=" + encodeURIComponent(query),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Server ${server} failed: ${response.status}`);
    }

    const data = await response.json();

    // সার্ভার ব্যস্ত থাকলে 200 দিয়েও খালি/এরর রেসপন্স দিতে পারে
    if (!data || !Array.isArray(data.elements)) {
      throw new Error(`Bad response from ${server}`);
    }

    return data;
  } finally {
    clearTimeout(timer);
  }
};

// একদল সার্ভারে একসঙ্গে পাঠায়, প্রথম সফল রেসপন্স নেয়, বাকিগুলো বাতিল করে
const raceServers = async (servers: string[], query: string) => {
  const controllers = servers.map(() => new AbortController());
  try {
    return await Promise.any(
      servers.map((server, i) => requestServer(server, query, controllers[i]))
    );
  } finally {
    controllers.forEach((c) => c.abort());
  }
};

// প্রথমে ১ম ও ২য় সার্ভারে একসঙ্গে, ব্যর্থ হলে ৩য় ও ৪র্থে একসঙ্গে চেষ্টা করে
export const fetchOverpass = async (query: string) => {
  const groups = [OVERPASS_SERVERS.slice(0, 2), OVERPASS_SERVERS.slice(2)];

  for (const group of groups) {
    try {
      return await raceServers(group, query);
    } catch (error) {
      console.log("Server group failed:", group, error);
    }
  }

  throw new Error(
    "Slow internet or servers are unavailable. Please try again shortly."
  );
};

// যেকোনো সার্ভিস (hospital / police / fire_station) খোঁজার একটাই ফাংশন
export const searchNearby = async (
  amenity: string,
  radiusMeters: number,
  latitude: number,
  longitude: number
): Promise<Place[]> => {
  const around = `(around:${radiusMeters},${latitude},${longitude})`;

  const query = `
    [out:json][timeout:10];
    (
      node["amenity"="${amenity}"]${around};
      way["amenity"="${amenity}"]${around};
      relation["amenity"="${amenity}"]${around};
    );
    out center;
  `;

  const data = await fetchOverpass(query);

  return data.elements
    .map((item: any) => {
      const lat = item.lat ?? item.center?.lat;
      const lon = item.lon ?? item.center?.lon;
      if (lat == null || lon == null) return null;

      return {
        id: `${item.type}-${item.id}`,
        name:
          item.tags?.["name:bn"] ||
          item.tags?.name ||
          "Unnamed Place",
        phone:
          item.tags?.phone ||
          item.tags?.["contact:phone"] ||
          item.tags?.["phone:mobile"] ||
          NO_PHONE,
        latitude: lat,
        longitude: lon,
        distance: calculateDistance(latitude, longitude, lat, lon),
      } as Place;
    })
    .filter((p: Place | null): p is Place => p !== null)
    .sort((a: Place, b: Place) => a.distance - b.distance);
};
