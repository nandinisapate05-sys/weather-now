
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const unitSelect = document.getElementById("unitSelect");

let lastWeatherData = null;
let lastPlace = null;

function getIcon(code) {
    if (code === 0) return "☀️";
    if (code <= 3) return "🌤️";
    if (code === 45 || code === 48) return "🌫️";
    if (code <= 67) return "🌧️";
    if (code <= 77) return "❄️";
    if (code <= 82) return "🌦️";
    if (code <= 86) return "❄️";
    if (code >= 95) return "⛈️";
    return "☁️";
}

function getCondition(code) {
    if (code === 0) return "Clear Sky";
    if (code <= 3) return "Partly Cloudy";
    if (code === 45 || code === 48) return "Foggy";
    if (code <= 67) return "Rainy";
    if (code <= 77) return "Snowy";
    if (code <= 82) return "Rain Showers";
    if (code <= 86) return "Snow Showers";
    if (code >= 95) return "Thunderstorm";
    return "Cloudy";
}

function convertTemp(value) {
    if (unitSelect.value === "fahrenheit") {
        return Math.round((value * 9 / 5) + 32) + "°";
    }
    return Math.round(value) + "°";
}

function displayWeather(data, place) {
    const current = data.current;
    const daily = data.daily;
    const hourly = data.hourly;

    const unit = unitSelect.value === "fahrenheit" ? "mph" : "km/h";
    const windSpeed = unitSelect.value === "fahrenheit"
        ? current.wind_speed_10m * 0.621371
        : current.wind_speed_10m;

    document.getElementById("cityName").textContent =
        place.name + ", " + (place.country || "");

    document.getElementById("todayDate").textContent =
        new Date(current.time).toLocaleString("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric"
        });

    document.getElementById("temperature").textContent =
        convertTemp(current.temperature_2m);

    document.getElementById("mainIcon").textContent =
        getIcon(current.weather_code);

    document.getElementById("feelsLike").textContent =
        convertTemp(current.apparent_temperature);

    document.getElementById("humidity").textContent =
        current.relative_humidity_2m + "%";

    document.getElementById("wind").textContent =
        Math.round(windSpeed) + " " + unit;

    document.getElementById("precipitation").textContent =
        current.precipitation + " mm";

    // Daily Forecast
    const dailyBox = document.getElementById("dailyForecast");
    dailyBox.innerHTML = "";

    for (let i = 0; i < 7; i++) {
        const date = new Date(daily.time[i] + "T12:00:00");

        const day = i === 0
            ? "Today"
            : date.toLocaleDateString("en-US", { weekday: "short" });

        dailyBox.innerHTML += `
            <div class="day-card">
                <p>${day}</p>
                <span>${getIcon(daily.weather_code[i])}</span>
                <small>
                    ${convertTemp(daily.temperature_2m_max[i])}
                    ${convertTemp(daily.temperature_2m_min[i])}
                </small>
            </div>
        `;
    }

    // Hourly Forecast
    const hourlyBox = document.getElementById("hourlyForecast");
    hourlyBox.innerHTML = "";

    const currentHour = new Date(current.time).getHours();

    let shown = 0;

    for (let i = 0; i < hourly.time.length && shown < 8; i++) {
        const hourDate = new Date(hourly.time[i]);

        if (hourDate.getHours() < currentHour ||
            (hourDate.getHours() === currentHour &&
             hourDate <= new Date(current.time))) {
            continue;
        }

        const hour = hourDate.toLocaleTimeString("en-US", {
            hour: "numeric",
            hour12: true
        });

        hourlyBox.innerHTML += `
            <div class="hour-card">
                <span>
                    <span class="hour-icon">${getIcon(hourly.weather_code[i])}</span>
                    ${hour}
                </span>
                <strong>${convertTemp(hourly.temperature_2m[i])}</strong>
            </div>
        `;

        shown++;
    }
}

async function getWeather() {
    const city = cityInput.value.trim();

    if (!city) {
        document.getElementById("error").textContent =
            "Please enter a city name!";
        return;
    }

    try {
        searchBtn.disabled = true;
        searchBtn.textContent = "Loading...";
        document.getElementById("error").textContent = "";

        const geoResponse = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
        );

        if (!geoResponse.ok) throw new Error();

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found!");
        }

        const place = geoData.results[0];

        const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=7&timezone=auto`
        );

        if (!weatherResponse.ok) throw new Error();

        const data = await weatherResponse.json();

        lastWeatherData = data;
        lastPlace = place;

        displayWeather(data, place);

    } catch (err) {
        document.getElementById("error").textContent =
            err.message === "City not found!"
                ? "City not found! Please try another city."
                : "Unable to load weather. Check your internet connection.";
    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = "Search";
    }
}

searchBtn.addEventListener("click", getWeather);

cityInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        getWeather();
    }
});

unitSelect.addEventListener("change", function() {
    if (lastWeatherData && lastPlace) {
        displayWeather(lastWeatherData, lastPlace);
    }
});

// Default city
cityInput.value = "Sangli";
getWeather();
