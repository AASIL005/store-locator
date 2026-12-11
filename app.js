const nearbyForm = document.querySelector("#nearby-form");
const exactForm = document.querySelector("#search-form");
const geolocationButton = document.querySelector("#geolocation-button");
const results = document.querySelector("#results");

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value == null ? "" : String(value);
  return element.innerHTML;
}

function setLoading(message) {
  results.innerHTML = `<p class="muted loading">${escapeHtml(message)}</p>`;
}

function renderStores(data, isNearby = false) {
  if (!data.count || data.stores.length === 0) {
    results.innerHTML = '<div class="panel"><p>No stores found within the selected area.</p></div>';
    return;
  }

  results.innerHTML = `
    <p class="muted">${data.count} store(s) found</p>
    ${data.stores.map((store) => `
      <article class="store-card">
        <h2>${escapeHtml(store.name)}</h2>
        ${isNearby ? `<p class="distance"><strong>${Number(store.distanceKm).toFixed(2)} km away</strong></p>` : ""}
        <p><strong>City:</strong> ${escapeHtml(store.city)}</p>
        <p><strong>PIN code:</strong> ${escapeHtml(store.pinCode)}</p>
        <p><strong>Address:</strong> ${escapeHtml(store.address)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(store.phone)}</p>
        <p><strong>Hours:</strong> ${escapeHtml(store.openingHours)}</p>
      </article>
    `).join("")}
  `;
}

async function fetchJson(url) {
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "The request could not be completed.");
  return data;
}

async function findNearby(lat, lng) {
  const radius = document.querySelector("#radius").value;
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
  if (radius) params.set("radiusKm", radius);

  setLoading("Finding nearby stores…");
  try {
    const data = await fetchJson(`/stores/nearby?${params}`);
    renderStores(data, true);
  } catch (error) {
    results.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
  }
}

nearbyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const location = document.querySelector("#location").value.trim();
  if (!location) {
    results.innerHTML = '<p class="error">Enter a city or PIN code.</p>';
    return;
  }

  setLoading("Resolving location…");
  try {
    const geocoded = await fetchJson(`/stores/geocode?query=${encodeURIComponent(location)}`);
    await findNearby(geocoded.lat, geocoded.lng);
  } catch (error) {
    results.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
  }
});

geolocationButton.addEventListener("click", () => {
  if (!navigator.geolocation) {
    results.innerHTML = '<p class="error">Geolocation is not supported by this browser.</p>';
    return;
  }

  setLoading("Waiting for your location…");
  navigator.geolocation.getCurrentPosition(
    (position) => findNearby(position.coords.latitude, position.coords.longitude),
    (error) => {
      const messages = {
        1: "Location permission was denied. Allow location access or use city/PIN search.",
        2: "Your location is currently unavailable. Try again or enter a location manually.",
        3: "Location request timed out. Try again or enter a location manually."
      };
      results.innerHTML = `<p class="error">${escapeHtml(messages[error.code] || "Unable to determine your location.")}</p>`;
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
  );
});

exactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const city = document.querySelector("#city").value.trim();
  const pinCode = document.querySelector("#pin-code").value.trim();
  if (!city && !pinCode) {
    results.innerHTML = '<p class="error">Enter a city or PIN code.</p>';
    return;
  }

  const params = new URLSearchParams();
  if (city) params.set("city", city);
  if (pinCode) params.set("pinCode", pinCode);
  setLoading("Searching the sample directory…");

  try {
    renderStores(await fetchJson(`/stores?${params}`));
  } catch (error) {
    results.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
  }
});