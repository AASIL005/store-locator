require("dotenv").config({ quiet: true });
const express = require("express");
const path = require("path");
const { searchStores, getNearbyStores } = require("./services/storeService");
const { geocodeLocation } = require("./services/geocodingService");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

app.get("/stores", (req, res) => {
  try {
    const results = searchStores({
      city: req.query.city,
      pinCode: req.query.pinCode
    });

    res.status(200).json({
      count: results.length,
      stores: results
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.get("/stores/nearby", (req, res) => {
  try {
    const results = getNearbyStores(
      req.query.lat,
      req.query.lng,
      req.query.radiusKm ?? req.query.radius
    );
    res.status(200).json({ count: results.length, stores: results });
  } catch (error) {
    const invalidMessage = /latitude|longitude|radius/i.test(error.message);
    res.status(invalidMessage ? 400 : 500).json({ message: error.message });
  }
});

app.get("/stores/geocode", async (req, res) => {
  try {
    const location = await geocodeLocation(req.query.query || req.query.location);
    res.status(200).json(location);
  } catch (error) {
    const unavailable = /unavailable|invalid response/i.test(error.message);
    res.status(unavailable ? 503 : error.message.includes("No geographic") ? 404 : 400)
      .json({ message: error.message });
  }
});

// Handle invalid JSON bodies consistently if a future POST endpoint is added.
app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ message: "Invalid JSON request body." });
  }
  next(error);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Store Locator running at http://localhost:${PORT}`);
  });
}

module.exports = app;