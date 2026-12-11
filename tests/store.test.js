const request = require("supertest");
const app = require("../src/server");
const { searchStores, getNearbyStores } = require("../src/services/storeService");
const { haversineDistanceKm, validateCoordinates } = require("../src/utils/distance");
const { geocodeLocation } = require("../src/services/geocodingService");

const fixtureStores = [
  { id: 1, name: "Far Store", city: "Far", pinCode: "111111", address: "A", latitude: 34.0522, longitude: -118.2437 },
  { id: 2, name: "Near Store", city: "Near", pinCode: "222222", address: "B", latitude: 34.0200, longitude: -118.2000 },
  { id: 3, name: "Missing Store", city: "Missing", pinCode: "333333", address: "C", latitude: null, longitude: null }
];

describe("distance utilities", () => {
  test("calculates a known Haversine distance", () => {
    const distance = haversineDistanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 });
    expect(distance).toBeCloseTo(111.195, 2);
  });

  test("validates coordinates", () => {
    expect(validateCoordinates("23.5", "75.1")).toEqual({ lat: 23.5, lng: 75.1 });
    expect(() => validateCoordinates(91, 0)).toThrow("Latitude must be between -90 and 90.");
    expect(() => validateCoordinates(0, "bad")).toThrow("Latitude and longitude must be valid numbers.");
  });
});

describe("store search logic", () => {
  test("finds stores by city without case sensitivity", () => {
    const result = searchStores({ city: "udaipur" });
    expect(result).toHaveLength(1);
    expect(result[0].city).toBe("Udaipur");
  });

  test("finds stores by PIN code", () => {
    const result = searchStores({ pinCode: "311001" });
    expect(result).toHaveLength(1);
    expect(result[0].city).toBe("Bhilwara");
  });

  test("returns an empty list when no store matches", () => {
    expect(searchStores({ city: "Delhi" })).toHaveLength(0);
  });

  test("rejects missing and invalid search parameters", () => {
    expect(() => searchStores({})).toThrow("Provide a city or PIN code to search.");
    expect(() => searchStores({ pinCode: "123" })).toThrow("PIN code must contain exactly 6 digits.");
  });

  test("returns nearby stores sorted nearest-first", () => {
    const result = getNearbyStores(34.0220, -118.2050, undefined, fixtureStores);
    expect(result).toHaveLength(2);
    expect(result[0].name).toBe("Near Store");
    expect(result[1].name).toBe("Far Store");
  });

  test("filters by maximum radius", () => {
    const result = getNearbyStores(34.0220, -118.2050, 1, fixtureStores);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Near Store");
  });

  test("returns empty results when no store matches the radius", () => {
    expect(getNearbyStores(34.0220, -118.2050, 0.001, fixtureStores)).toHaveLength(0);
  });

  test("rejects invalid coordinates and radius", () => {
    expect(() => getNearbyStores(91, 0, undefined, fixtureStores)).toThrow("Latitude must be between -90 and 90.");
    expect(() => getNearbyStores(0, 0, -10, fixtureStores)).toThrow("Maximum radius must be a positive number");
  });
});

describe("store APIs", () => {
  test("GET /stores preserves exact city search", async () => {
    const response = await request(app).get("/stores?city=Ahmedabad");
    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.stores[0].city).toBe("Ahmedabad");
  });

  test("GET /stores rejects missing parameters", async () => {
    expect((await request(app).get("/stores")).status).toBe(400);
  });

  test("GET /stores/nearby returns stores at a 100 km radius when available", async () => {
    const response = await request(app).get("/stores/nearby?lat=24.879999&lng=74.629997&radiusKm=100");
    expect(response.status).toBe(200);
    expect(response.body.count).toBeGreaterThanOrEqual(1);
  });

  test("GET /stores/nearby returns stores nearest-first from Chittorgarh", async () => {
    const response = await request(app).get("/stores/nearby?lat=24.7171578&lng=74.4718129");
    expect(response.status).toBe(200);
    expect(response.body.count).toBe(3);
    expect(response.body.stores.map((store) => store.city)).toEqual(["Udaipur", "Bhilwara", "Ahmedabad"]);
    expect(response.body.stores[0].distanceKm).toBeLessThan(response.body.stores[1].distanceKm);
  });

  test("GET /stores/nearby filters Chittorgarh stores by radius", async () => {
    const response = await request(app).get("/stores/nearby?lat=24.7171578&lng=74.4718129&radiusKm=150");
    expect(response.status).toBe(200);
    expect(response.body.stores.map((store) => store.city)).toEqual(["Udaipur", "Bhilwara"]);
  });

  test("GET /stores/nearby returns an empty array outside all store radii", async () => {
    const response = await request(app).get("/stores/nearby?lat=24.879999&lng=74.629997&radiusKm=0.01");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ count: 0, stores: [] });
  });

  test("GET /stores/nearby rejects invalid latitude and longitude", async () => {
    expect((await request(app).get("/stores/nearby?lat=91&lng=0")).status).toBe(400);
    expect((await request(app).get("/stores/nearby?lat=0&lng=181")).status).toBe(400);
    expect((await request(app).get("/stores/nearby?lat=bad&lng=0")).status).toBe(400);
  });

  test("GET /stores/nearby rejects an invalid radius", async () => {
    const response = await request(app).get("/stores/nearby?lat=0&lng=0&radiusKm=-1");
    expect(response.status).toBe(400);
  });

  test("GET /stores/geocode handles missing query", async () => {
    const response = await request(app).get("/stores/geocode");
    expect(response.status).toBe(400);
  });

  test("GET /stores/geocode normalizes a Photon result without a live API", async () => {
    const fetchImpl = async () => ({
      ok: true,
      json: async () => ({
        features: [{
          geometry: { coordinates: [74.4718129, 24.7171578] },
          properties: { name: "Chittorgarh", state: "Rajasthan", country: "India" }
        }]
      })
    });

    const result = await geocodeLocation("Chittorgarh", { fetchImpl });
    expect(result.lat).toBe(24.7171578);
    expect(result.lng).toBe(74.4718129);
    expect(result.displayName).toBe("Chittorgarh, Rajasthan, India");
  });

  test("GET /stores/geocode rejects an empty geocoding query", async () => {
    await expect(geocodeLocation("  ")).rejects.toThrow("A city or PIN code is required.");
  });
});