const form = document.querySelector("#weather-form");
const cityInput = document.querySelector("#city");
const noteInput = document.querySelector("#note");
const currentWeather = document.querySelector("#current-weather");
const entryList = document.querySelector("#entry-list");
const clearButton = document.querySelector("#clear-entries");

const storageKey = "weather-journal-entries";

function loadEntries() {
  return JSON.parse(localStorage.getItem(storageKey) || "[]");
}

function saveEntries(entries) {
  localStorage.setItem(storageKey, JSON.stringify(entries));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });
}

function renderEntries() {
  const entries = loadEntries();

  if (entries.length === 0) {
    entryList.innerHTML = `<p class="empty">No entries yet.</p>`;
    return;
  }

  entryList.innerHTML = entries
    .map(
      (entry) => `
        <article class="entry">
          <strong>${escapeHtml(entry.city)} - ${entry.temperature}°C</strong>
          <p>${entry.note ? escapeHtml(entry.note) : "No note added."}</p>
          <small>${escapeHtml(entry.date)}</small>
        </article>
      `,
    )
    .join("");
}

async function fetchWeather(city) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
  const geoResponse = await fetch(geoUrl);
  const geoData = await geoResponse.json();
  const place = geoData.results?.[0];

  if (!place) {
    throw new Error("City not found");
  }

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`;
  const weatherResponse = await fetch(weatherUrl);
  const weatherData = await weatherResponse.json();

  return {
    city: `${place.name}, ${place.country_code}`,
    temperature: Math.round(weatherData.current.temperature_2m),
    humidity: weatherData.current.relative_humidity_2m,
    wind: Math.round(weatherData.current.wind_speed_10m),
  };
}

function renderWeather(weather) {
  currentWeather.innerHTML = `
    <div>
      <p class="eyebrow">${escapeHtml(weather.city)}</p>
      <div class="temp">${weather.temperature}°C</div>
      <div class="metrics">
        <span>Humidity: ${weather.humidity}%</span>
        <span>Wind: ${weather.wind} km/h</span>
      </div>
    </div>
  `;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  currentWeather.innerHTML = `<p class="placeholder">Loading weather...</p>`;

  try {
    const weather = await fetchWeather(cityInput.value.trim());
    const entry = {
      ...weather,
      note: noteInput.value.trim(),
      date: new Date().toLocaleString(),
    };

    const entries = [entry, ...loadEntries()].slice(0, 6);
    saveEntries(entries);
    renderWeather(weather);
    renderEntries();
    form.reset();
  } catch (error) {
    currentWeather.innerHTML = `<p class="placeholder">${error.message}. Try another city.</p>`;
  }
});

clearButton.addEventListener("click", () => {
  saveEntries([]);
  renderEntries();
});

renderEntries();
