# Beyoung Store Locator (Demonstration)

A Node.js and Express.js store locator prototype that helps users find nearby stores using location-based search and geographical distance calculation.

**Features**
- Search stores by city or PIN code.
- Detect current location using browser geolocation.
- Convert manually entered cities/PIN codes into coordinates using geocoding.
- Calculate geographical distance using the Haversine formula.
- Recommend stores in nearest-first order.
- Filter results using an optional search radius.
- Handle loading, validation, location and API errors.
- Automated testing with Jest and Supertest.

**Screenshots**

![Store locator interface](screenshots/userInterface1.png)

![Nearby store search results](screenshots/userInterface2.png)

**Tech Stack**
- Node.js, Express.js
- HTML, CSS, JavaScript
- Photon / OpenStreetMap
- Haversine Formula
- Jest, Supertest

**APIs**
- `GET /stores` – Exact city/PIN-code search.
- `GET /stores/geocode` – Convert a city or PIN code into coordinates.
- `GET /stores/nearby` – Find and rank nearby stores by distance.

**Run Locally**

```bash
npm install
npm test
npm start
```

Open `http://localhost:3000`.

**Project Structure**

```text
public/       Frontend
src/config/   Store dataset
src/services/ Store search and geocoding logic
src/utils/    Distance calculation
src/server.js Express server and API routes
tests/        Jest and Supertest tests
```

**Note:** This is an independent demonstration, not an official Beyoung application. Store details are fictional placeholders, and coordinates are approximate city-center locations used for distance ranking. They are not verified storefront locations.