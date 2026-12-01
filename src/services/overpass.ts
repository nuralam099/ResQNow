// services/overpass.ts

export type Place = {
  id: number;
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

// timeout সহ fetch
const fetchWithTimeout = async (url: string, options: RequestInit) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

// সার্ভার এক এক করে চেষ্টা করে, প্রথম সফল রেসপন্স ফেরত দেয়
export const fetchOverpass = async (query: string) => {
  for (const server of OVERPASS_SERVERS) {
    try {
      const response = await fetchWithTimeout(server, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "data=" + encodeURIComponent(query),
      });

      if (!response.ok) {
        console.log("Server failed:", server, response.status);
        continue;
      }

      const data = await response.json();

      // সার্ভার ব্যস্ত থাকলে 200 দিয়েও খালি/এরর রেসপন্স দিতে পারে
      if (!data || !Array.isArray(data.elements)) {
        console.log("Bad response from:", server);
        continue;
      }

      return data;
    } catch (error) {
      console.log("Server unavailable:", server, error);
    }
  }

  throw new Error(
    "ইন্টারনেট ধীর বা সার্ভার বন্ধ। একটু পরে আবার চেষ্টা করুন।"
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
        id: item.id,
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
