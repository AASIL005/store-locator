function validateCoordinates(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);

  if (lat === undefined || lat === null || lat === "" || lng === undefined || lng === null || lng === "") {
    throw new Error("Latitude and longitude are required.");
  }
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error("Latitude and longitude must be valid numbers.");
  }
  if (latitude < -90 || latitude > 90) {
    throw new Error("Latitude must be between -90 and 90.");
  }
  if (longitude < -180 || longitude > 180) {
    throw new Error("Longitude must be between -180 and 180.");
  }

  return { lat: latitude, lng: longitude };
}

function haversineDistanceKm(first, second) {
  const pointA = validateCoordinates(first.lat, first.lng);
  const pointB = validateCoordinates(second.lat, second.lng);
  const earthRadiusKm = 6371;
  const toRadians = (degrees) => degrees * (Math.PI / 180);
  const deltaLat = toRadians(pointB.lat - pointA.lat);
  const deltaLng = toRadians(pointB.lng - pointA.lng);

  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(toRadians(pointA.lat))
      * Math.cos(toRadians(pointB.lat))
      * Math.sin(deltaLng / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

module.exports = {
  validateCoordinates,
  isValidCoordinates: (lat, lng) => {
    try { validateCoordinates(lat, lng); return true; } catch (error) { return false; }
  },
  haversineDistanceKm,
  calculateDistanceKm: haversineDistanceKm
};
