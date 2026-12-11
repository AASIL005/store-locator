async function geocodeLocation(query, options = {}) {
  const text = typeof query === "string" ? query.trim() : "";
  if (!text) throw new Error("A city or PIN code is required.");

  const configuredUrl = process.env.GEOCODING_API_URL;
  const providers = configuredUrl
    ? [configuredUrl]
    : [
        "https://photon.komoot.io/api/",
        "https://nominatim.openstreetmap.org/search"
      ];

  let lastError;
  for (const baseUrl of providers) {
    let response;
    try {
      const isPhoton = baseUrl.includes("photon");
      const params = isPhoton
        ? new URLSearchParams({ q: text, limit: "1" })
        : new URLSearchParams({ q: text, format: "jsonv2", limit: "1" });
      if (process.env.GEOCODING_API_KEY) params.set("key", process.env.GEOCODING_API_KEY);

      const headers = { Accept: "application/json" };
      if (process.env.GEOCODING_USER_AGENT) {
        headers["User-Agent"] = process.env.GEOCODING_USER_AGENT;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      try {
        response = await (options.fetchImpl || globalThis.fetch)(`${baseUrl}?${params}`, {
          headers,
          signal: options.signal || controller.signal
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (!response.ok) {
        lastError = new Error("Geocoding is unavailable. Please try again later.");
        continue;
      }

      let payload;
      try {
        payload = await response.json();
      } catch (error) {
        lastError = new Error("Geocoding returned an invalid response.");
        continue;
      }

      let latitude;
      let longitude;
      let displayName;

      if (isPhoton && payload.features && payload.features.length > 0) {
        const feature = payload.features[0];
        longitude = Number(feature.geometry?.coordinates?.[0]);
        latitude = Number(feature.geometry?.coordinates?.[1]);
        const properties = feature.properties || {};
        displayName = [properties.name, properties.city, properties.state, properties.country]
          .filter((part, index, all) => part && all.indexOf(part) === index)
          .join(", ") || text;
      } else if (Array.isArray(payload) && payload.length > 0) {
        latitude = Number(payload[0].lat);
        longitude = Number(payload[0].lon);
        displayName = payload[0].display_name || text;
      } else if (payload.lat !== undefined && payload.lon !== undefined) {
        latitude = Number(payload.lat);
        longitude = Number(payload.lon);
        displayName = payload.display_name || text;
      }

      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        throw new Error(`No geographic location found for "${text}".`);
      }

      return { lat: latitude, lng: longitude, displayName };
    } catch (error) {
      if (error.message && error.message.startsWith("No geographic location")) {
        throw error;
      }
      lastError = new Error("Geocoding is unavailable. Please try again or use your current location.");
    }
  }

  throw lastError || new Error("Geocoding is unavailable.");
}

module.exports = { geocodeLocation };
