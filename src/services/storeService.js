const stores = require("../config/stores");
const { validateCoordinates, haversineDistanceKm } = require("../utils/distance");

function searchStores(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Search request must be an object.");
  }

  const city = typeof input.city === "string" ? input.city.trim() : "";
  const pinCode = typeof input.pinCode === "string" ? input.pinCode.trim() : "";

  if (!city && !pinCode) {
    throw new Error("Provide a city or PIN code to search.");
  }

  if (pinCode && !/^\d{6}$/.test(pinCode)) {
    throw new Error("PIN code must contain exactly 6 digits.");
  }

  return stores.filter((store) => {
    const cityMatches = city && store.city.toLowerCase() === city.toLowerCase();
    const pinMatches = pinCode && store.pinCode === pinCode;
    return Boolean(cityMatches || pinMatches);
  });
}

function getNearbyStores(lat, lng, radiusKm, storeData = stores) {
  const userLocation = validateCoordinates(lat, lng);

  let radius;
  if (radiusKm !== undefined && radiusKm !== null && radiusKm !== "") {
    radius = Number(radiusKm);
    if (!Number.isFinite(radius) || radius <= 0) {
      throw new Error("Maximum radius must be a positive number in kilometres.");
    }
  }

  return storeData
    .filter((store) => store.latitude !== null && store.latitude !== undefined
      && store.longitude !== null && store.longitude !== undefined)
    .map((store) => {
      try {
        const storeLocation = validateCoordinates(store.latitude, store.longitude);
        const exactDistanceKm = haversineDistanceKm(userLocation, storeLocation);
        return {
          store: {
            id: store.id,
            name: store.name,
            city: store.city,
            pinCode: store.pinCode,
            address: store.address,
            phone: store.phone,
            openingHours: store.openingHours,
            distanceKm: Number(exactDistanceKm.toFixed(2))
          },
          exactDistanceKm
        };
      } catch (error) {
        return null;
      }
    })
    .filter((entry) => entry !== null)
    .filter((entry) => radius === undefined || entry.exactDistanceKm <= radius)
    .sort((a, b) => a.exactDistanceKm - b.exactDistanceKm)
    .map((entry) => entry.store);
}

module.exports = { searchStores, getNearbyStores };