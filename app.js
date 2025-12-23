// Free Weather API (no API key required for testing)
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

// Mock data for offline/fallback use
const mockWeatherData = {
    'london': {
        current_weather: {
            temperature: 18,
            weathercode: 3, // 3 = Overcast
            windspeed: 12.3
        },
        current_weather_units: {
            temperature: '°C',
            windspeed: 'km/h'
        },
        daily: {
            time: ['2023-12-23'],
            weathercode: [3],
            temperature_2m_max: [18],
            temperature_2m_min: [12]
        },
        hourly: {
            relativehumidity_2m: [75]
        },
        city: 'London',
        country: 'GB'
    },
    'new york': {
        current_weather: {
            temperature: 22,
            weathercode: 0, // 0 = Clear sky
            windspeed: 8.5
        },
        current_weather_units: {
            temperature: '°C',
            windspeed: 'km/h'
        },
        daily: {
            time: ['2023-12-23'],
            weathercode: [0],
            temperature_2m_max: [22],
            temperature_2m_min: [15]
        },
        hourly: {
            relativehumidity_2m: [65]
        },
        city: 'New York',
        country: 'US'
    },
    'tokyo': {
        current_weather: {
            temperature: 25,
            weathercode: 61, // 61 = Rain
            windspeed: 5.2
        },
        current_weather_units: {
            temperature: '°C',
            windspeed: 'km/h'
        },
        daily: {
            time: ['2023-12-23'],
            weathercode: [61],
            temperature_2m_max: [25],
            temperature_2m_min: [18]
        },
        hourly: {
            relativehumidity_2m: [80]
        },
        city: 'Tokyo',
        country: 'JP'
    }
};

// Weather code to description mapping
const weatherDescriptions = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snow fall',
    73: 'Moderate snow fall',
    75: 'Heavy snow fall',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail'
};

// Weather code to icon mapping
const weatherIcons = {
    // Clear
    0: 'wi-day-sunny',
    1: 'wi-day-sunny',
    // Partly cloudy
    2: 'wi-day-cloudy',
    // Cloudy
    3: 'wi-cloudy',
    // Fog
    45: 'wi-fog',
    48: 'wi-fog',
    // Drizzle
    51: 'wi-sprinkle',
    53: 'wi-sprinkle',
    55: 'wi-sprinkle',
    56: 'wi-snowflake-cold',
    57: 'wi-snowflake-cold',
    // Rain
    61: 'wi-rain',
    63: 'wi-rain',
    65: 'wi-rain',
    66: 'wi-rain-mix',
    67: 'wi-rain-mix',
    // Snow
    71: 'wi-snow',
    73: 'wi-snow',
    75: 'wi-snow',
    77: 'wi-snow',
    // Rain showers
    80: 'wi-showers',
    81: 'wi-showers',
    82: 'wi-showers',
    // Snow showers
    85: 'wi-snow-wind',
    86: 'wi-snow-wind',
    // Thunderstorm
    95: 'wi-thunderstorm',
    96: 'wi-thunderstorm',
    99: 'wi-thunderstorm'
};

// DOM Elements
const searchInput = document.getElementById('location-input');
const searchBtn = document.getElementById('search-btn');
const weatherBox = document.querySelector('.weather-box');
const tempElement = document.getElementById('temp');
const descElement = document.getElementById('weather-desc');
const locationElement = document.getElementById('location');
const humidityElement = document.getElementById('humidity');
const windElement = document.getElementById('wind-speed');
const weatherIcon = document.querySelector('.weather-icon i');

// Fetch real-time weather data from Open-Meteo API
async function fetchWeather(city) {
    try {
        // First, get coordinates for the city using Open-Meteo's geocoding API
        const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        const geoData = await geoResponse.json();
        
        if (!geoData.results || geoData.results.length === 0) {
            throw new Error('City not found');
        }

        const { latitude, longitude, name, country_code } = geoData.results[0];
        
        // Fetch weather data using the coordinates
        const weatherResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=relativehumidity_2m&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`
        );
        
        if (!weatherResponse.ok) {
            throw new Error('Weather data not available');
        }
        
        const weatherData = await weatherResponse.json();
        
        // Format the data to match our display function
        const formattedData = {
            current_weather: weatherData.current_weather,
            daily: weatherData.daily,
            hourly: weatherData.hourly,
            city: name,
            country: country_code
        };
        
        displayWeather(formattedData, city.toLowerCase());
        
    } catch (error) {
        console.error('Error fetching weather:', error);
        // Fallback to mock data if API fails
        const cityLower = city.toLowerCase();
        if (mockWeatherData[cityLower]) {
            const mockData = mockWeatherData[cityLower];
            displayWeather(mockData, cityLower);
        } else {
            alert('Error fetching weather data. Using mock data instead.');
            getCurrentLocation();
        }
    }
}

// Display weather data
function displayWeather(data, cityKey) {
    const { current_weather, daily, hourly, city, country } = data;
    const weatherCode = current_weather.weathercode;
    const description = weatherDescriptions[weatherCode] || 'Unknown';
    
    // Get the current hour to show current humidity
    const now = new Date();
    const currentHour = now.getHours();
    const currentHumidity = hourly?.relativehumidity_2m?.[currentHour] || 
                          (hourly?.relativehumidity_2m?.[0] || 0);
    
    // Update DOM elements
    tempElement.textContent = Math.round(current_weather.temperature);
    descElement.textContent = description;
    locationElement.textContent = `${city || 'Unknown'}, ${country || 'N/A'}`;
    humidityElement.textContent = `${currentHumidity}%`;
    windElement.textContent = `${Math.round(current_weather.windspeed)} km/h`;
    
    // Update weather icon
    const iconClass = weatherIcons[weatherCode] || 'wi-day-sunny';
    weatherIcon.className = `wi ${iconClass}`;
    
    // Show weather box with animation
    weatherBox.style.opacity = '0';
    weatherBox.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
        weatherBox.style.opacity = '1';
        weatherBox.style.transform = 'translateY(0)';
    }, 100);
}

// Get user's current location weather with real data
function getCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const { latitude, longitude } = position.coords;
                    
                    // Get city name from coordinates
                    const geoResponse = await fetch(
                        `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&count=1&language=en&format=json`
                    );
                    const geoData = await geoResponse.json();
                    
                    // Fetch weather data
                    const weatherResponse = await fetch(
                        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&hourly=relativehumidity_2m&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`
                    );
                    
                    const weatherData = await weatherResponse.json();
                    
                    const formattedData = {
                        current_weather: weatherData.current_weather,
                        daily: weatherData.daily,
                        hourly: weatherData.hourly,
                        city: geoData.results?.[0]?.name || 'Current Location',
                        country: geoData.results?.[0]?.country_code || ''
                    };
                    
                    displayWeather(formattedData, 'current');
                    
                } catch (error) {
                    console.error('Error getting location data:', error);
                    // Fallback to mock data
                    const defaultCity = Object.keys(mockWeatherData)[0];
                    fetchWeather(defaultCity);
                }
            },
            (error) => {
                console.log('Geolocation not available, using default city');
                // Default to first mock city
                const defaultCity = Object.keys(mockWeatherData)[0];
                fetchWeather(defaultCity);
            }
        );
    } else {
        // Default to first mock city if geolocation is not supported
        const defaultCity = Object.keys(mockWeatherData)[0];
        fetchWeather(defaultCity);
    }
}

// Initialize with current location or default city
document.addEventListener('DOMContentLoaded', () => {
    getCurrentLocation();
    
    // Add event listener for search button
    searchBtn.addEventListener('click', () => {
        const city = searchInput.value.trim().toLowerCase();
        if (city) {
            // Check if the city exists in our mock data
            if (mockWeatherData[city]) {
                const mockData = mockWeatherData[city];
                displayWeather(mockData, city);
            } else {
                // If city not found, show an alert and reset to default
                alert('City not found in mock data. Try: london, new york, or tokyo');
                getCurrentLocation();
            }
        } else {
            // If search is empty, refresh with current location
            getCurrentLocation();
        }
    });
    
    // Also search when Enter is pressed in the input field
    searchInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') {
            // Trigger the search button click
            searchBtn.click();
        }
    });
});
