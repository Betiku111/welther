// Get DOM elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const cityName = document.getElementById('city-name');
const temp = document.getElementById('temp');
const condition = document.getElementById('condition');
const wind = document.getElementById('wind');
const humidity = document.getElementById('humidity');
const feelsLike = document.getElementById('feels-like');
const weatherIcon = document.getElementById('weather-icon');
const forecast = document.getElementById('forecast');
const recentList = document.getElementById('recent-list');
const loading = document.getElementById('loading');

// API Configuration (You'll need to get your own API key from OpenWeatherMap)
const API_KEY = 'YOUR_API_KEY_HERE'; // Replace with your actual API key
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

// Get recent searches from localStorage or initialize empty array
let recentSearches = JSON.parse(localStorage.getItem('recentSearches')) || [];

// Display recent searches
function displayRecentSearches() {
    recentList.innerHTML = '';
    recentSearches.forEach(city => {
        const cityElement = document.createElement('div');
        cityElement.className = 'recent-city';
        cityElement.innerHTML = `<i class="fas fa-map-marker-alt"></i> ${city}`;
        cityElement.onclick = () => getWeather(city);
        recentList.appendChild(cityElement);
    });
}

// Update recent searches
function updateRecentSearches(city) {
    if (!recentSearches.includes(city)) {
        recentSearches.unshift(city);
        if (recentSearches.length > 5) {
            recentSearches.pop();
        }
        localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
        displayRecentSearches();
    }
}

// Get weather icon based on condition
function getWeatherIcon(conditionCode) {
    if (conditionCode >= 200 && conditionCode < 300) return 'fa-bolt';
    if (conditionCode >= 300 && conditionCode < 400) return 'fa-cloud-rain';
    if (conditionCode >= 500 && conditionCode < 600) return 'fa-cloud-showers-heavy';
    if (conditionCode >= 600 && conditionCode < 700) return 'fa-snowflake';
    if (conditionCode >= 700 && conditionCode < 800) return 'fa-smog';
    if (conditionCode === 800) return 'fa-sun';
    if (conditionCode > 800) return 'fa-cloud';
    return 'fa-cloud';
}

// Format temperature (convert Kelvin to Celsius)
function formatTemp(kelvin) {
    return Math.round(kelvin - 273.15);
}

// Display current weather
function displayCurrentWeather(data) {
    const tempCelsius = formatTemp(data.main.temp);
    const feelsLikeCelsius = formatTemp(data.main.feels_like);
    
    cityName.textContent = `${data.name}, ${data.sys.country}`;
    temp.textContent = tempCelsius;
    condition.textContent = data.weather[0].description;
    wind.textContent = Math.round(data.wind.speed * 3.6); // Convert m/s to km/h
    humidity.textContent = data.main.humidity;
    feelsLike.textContent = feelsLikeCelsius;
    
    // Set weather icon
    const iconClass = getWeatherIcon(data.weather[0].id);
    weatherIcon.className = `fas ${iconClass}`;
    
    // Update recent searches
    updateRecentSearches(data.name);
}

// Display forecast
function displayForecast(forecastData) {
    forecast.innerHTML = '';
    
    // Get next 5 days (skip today)
    const dailyForecast = [];
    const seenDates = new Set();
    
    forecastData.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dateString = date.toLocaleDateString('en-US', { weekday: 'short' });
        
        if (!seenDates.has(dateString) && dailyForecast.length < 5) {
            seenDates.add(dateString);
            dailyForecast.push({
                day: dateString,
                temp: formatTemp(item.main.temp),
                condition: item.weather[0].id
            });
        }
    });
    
    // Create forecast elements
    dailyForecast.forEach(dayData => {
        const forecastDay = document.createElement('div');
        forecastDay.className = 'forecast-day';
        
        const iconClass = getWeatherIcon(dayData.condition);
        
        forecastDay.innerHTML = `
            <h4>${dayData.day}</h4>
            <i class="fas ${iconClass} forecast-icon"></i>
            <div class="forecast-temp">${dayData.temp}°C</div>
        `;
        
        forecast.appendChild(forecastDay);
    });
}

// Fetch weather data
async function getWeather(city) {
    if (!city) {
        alert('Please enter a city name');
        return;
    }
    
    try {
        showLoading();
        
        // Fetch current weather
        const currentResponse = await fetch(
            `${BASE_URL}/weather?q=${city}&appid=${API_KEY}`
        );
        
        if (!currentResponse.ok) {
            throw new Error('City not found');
        }
        
        const currentData = await currentResponse.json();
        
        // Fetch 5-day forecast
        const forecastResponse = await fetch(
            `${BASE_URL}/forecast?q=${city}&appid=${API_KEY}`
        );
        
        if (!forecastResponse.ok) {
            throw new Error('Forecast data not available');
        }
        
        const forecastData = await forecastResponse.json();
        
        displayCurrentWeather(currentData);
        displayForecast(forecastData);
        
    } catch (error) {
        alert(`Error: ${error.message}. Please try another city.`);
    } finally {
        hideLoading();
    }
}

// Get weather by geolocation
function getWeatherByLocation() {
    if (!navigator.geolocation) {
        alert('Geolocation is not supported by your browser');
        return;
    }
    
    showLoading();
    
    navigator.geolocation.getCurrentPosition(async (position) => {
        try {
            const { latitude, longitude } = position.coords;
            
            // Fetch current weather by coordinates
            const currentResponse = await fetch(
                `${BASE_URL}/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}`
            );
            
            if (!currentResponse.ok) throw new Error('Location not found');
            
            const currentData = await currentResponse.json();
            
            // Fetch forecast by coordinates
            const forecastResponse = await fetch(
                `${BASE_URL}/forecast?lat=${latitude}&lon=${longitude}&appid=${API_KEY}`
            );
            
            if (!forecastResponse.ok) throw new Error('Forecast not available');
            
            const forecastData = await forecastResponse.json();
            
            displayCurrentWeather(currentData);
            displayForecast(forecastData);
            
        } catch (error) {
            alert(`Error: ${error.message}`);
        } finally {
            hideLoading();
        }
    }, () => {
        alert('Unable to retrieve your location');
        hideLoading();
    });
}

// Loading functions
function showLoading() {
    loading.style.display = 'flex';
}

function hideLoading() {
    loading.style.display = 'none';
}

// Event Listeners
searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    getWeather(city);
    cityInput.value = '';
});

locationBtn.addEventListener('click', getWeatherByLocation);

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = cityInput.value.trim();
        getWeather(city);
        cityInput.value = '';
    }
});

// Mock data for testing (remove when you have a real API key)
// This allows you to test the UI without an API key
function useMockData() {
    cityName.textContent = "New York, US";
    temp.textContent = "22";
    condition.textContent = "Clear sky";
    wind.textContent = "12";
    humidity.textContent = "65";
    feelsLike.textContent = "21";
    weatherIcon.className = "fas fa-sun";
    
    // Mock recent searches
    recentSearches = ['London', 'Tokyo', 'Paris', 'Sydney', 'Dubai'];
    displayRecentSearches();
}

// Initialize
window.onload = () => {
    displayRecentSearches();
    
    // Use mock data if no API key is set (for testing)
    if (API_KEY === 'YOUR_API_KEY_HERE') {
        useMockData();
        alert('Note: Using mock data. Please get a free API key from OpenWeatherMap.org and replace "YOUR_API_KEY_HERE" in script.js');
    }
    
    // Set focus to search input
    cityInput.focus();
};