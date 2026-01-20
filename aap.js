class SkyCastPro {
    constructor() {
        this.api = new WeatherAPI();
        this.storage = new StorageManager();
        
        this.currentCity = this.storage.loadLastCity();
        this.units = this.storage.loadUnits();
        this.windUnit = this.storage.loadWindUnit();
        this.favorites = this.storage.loadFavorites();
        this.isLoading = false;
        
        this.init();
    }
    
    async init() {
        this.cacheElements();
        this.setupEventListeners();
        this.applyTheme();
        await this.loadWeatherData();
        this.hideLoading();
        this.startClock();
        this.setupDemoData();
    }
    
    cacheElements() {
        this.elements = {
            loadingOverlay: document.getElementById('loadingOverlay'),
            toastContainer: document.getElementById('toastContainer'),
            themeToggle: document.getElementById('themeToggle'),
            searchInput: document.getElementById('searchInput'),
            searchBtn: document.getElementById('searchBtn'),
            locationBtn: document.getElementById('locationBtn'),
            refreshBtn: document.getElementById('refreshBtn'),
            favoritesList: document.getElementById('favoritesList'),
            currentCity: document.getElementById('currentCity'),
            currentCountry: document.getElementById('currentCountry'),
            currentDate: document.getElementById('currentDate'),
            currentTime: document.getElementById('currentTime'),
            currentTemp: document.getElementById('currentTemp'),
            feelsLike: document.getElementById('feelsLike'),
            weatherIcon: document.getElementById('weatherIcon'),
            weatherDescription: document.getElementById('weatherDescription'),
            windSpeed: document.getElementById('windSpeed'),
            humidity: document.getElementById('humidity'),
            pressure: document.getElementById('pressure'),
            visibility: document.getElementById('visibility'),
            forecastContainer: document.getElementById('forecastContainer'),
            unitBtns: document.querySelectorAll('.unit-btn'),
            forecastBtns: document.querySelectorAll('.forecast-btn')
        };
    }
    
    setupEventListeners() {
        this.elements.searchBtn.addEventListener('click', () => this.handleSearch());
        this.elements.searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSearch();
        });
        
        this.elements.locationBtn.addEventListener('click', () => this.getUserLocation());
        this.elements.refreshBtn.addEventListener('click', () => this.refreshWeather());
        this.elements.themeToggle.addEventListener('click', () => this.toggleTheme());
        
        // Unit buttons
        this.elements.unitBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.handleUnitChange(e));
        });
        
        // Forecast buttons
        this.elements.forecastBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.handleForecastType(e));
        });
    }
    
    async handleSearch() {
        const city = this.elements.searchInput.value.trim();
        if (!city) {
            this.showToast('Please enter a city name', 'warning');
            return;
        }
        
        this.currentCity = city;
        this.elements.searchInput.value = '';
        this.storage.saveLastCity(city);
        await this.loadWeatherData();
        this.showToast(`Weather data for ${city} loaded`, 'success');
    }
    
    async getUserLocation() {
        if (!navigator.geolocation) {
            this.showToast('Geolocation is not supported by your browser', 'error');
            return;
        }
        
        this.showToast('Getting your location...', 'success');
        
        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject);
            });
            
            const { latitude, longitude } = position.coords;
            await this.loadWeatherByCoords(latitude, longitude);
            
        } catch (error) {
            console.error('Geolocation error:', error);
            this.showToast('Unable to retrieve your location', 'error');
        }
    }
    
    async loadWeatherByCoords(lat, lon) {
        try {
            const cityData = await this.api.getCityByCoords(lat, lon);
            if (cityData) {
                this.currentCity = cityData.name;
                this.storage.saveLastCity(this.currentCity);
                await this.loadWeatherData();
            }
        } catch (error) {
            console.error('Error loading weather by coordinates:', error);
            this.showToast('Failed to get weather for your location', 'error');
        }
    }
    
    async loadWeatherData() {
        if (this.isLoading) return;
        
        this.isLoading = true;
        this.showLoading();
        
        try {
            const [currentData, forecastData] = await Promise.all([
                this.api.getCurrentWeather(this.currentCity, this.units),
                this.api.getForecast(this.currentCity, this.units)
            ]);
            
            this.updateCurrentWeather(currentData);
            this.updateForecast(forecastData);
            this.updateFavoritesList();
            
        } catch (error) {
            console.error('Error loading weather data:', error);
            this.showToast(error.message || 'Failed to load weather data', 'error');
        } finally {
            this.isLoading = false;
            this.hideLoading();
        }
    }
    
    updateCurrentWeather(data) {
        // Update city and country
        this.elements.currentCity.textContent = data.name;
        this.elements.currentCountry.textContent = data.sys.country;
        
        // Update temperature
        const temp = Math.round(data.main.temp);
        const feelsLike = Math.round(data.main.feels_like);
        this.elements.currentTemp.textContent = `${temp}°`;
        this.elements.feelsLike.textContent = `${feelsLike}°`;
        
        // Update weather icon and description
        const iconCode = data.weather[0].icon;
        this.elements.weatherIcon.src = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
        this.elements.weatherIcon.alt = data.weather[0].description;
        this.elements.weatherDescription.textContent = data.weather[0].description;
        
        // Update stats
        const windSpeed = this.windUnit === 'm/s' 
            ? `${data.wind.speed} m/s` 
            : `${(data.wind.speed * 2.237).toFixed(1)} mph`;
        
        this.elements.windSpeed.textContent = windSpeed;
        this.elements.humidity.textContent = `${data.main.humidity}%`;
        this.elements.pressure.textContent = `${data.main.pressure} hPa`;
        this.elements.visibility.textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    }
    
    updateForecast(forecastData) {
        const forecastHTML = forecastData.map(day => `
            <div class="forecast-card">
                <div class="forecast-day">${day.day}</div>
                <div class="forecast-date">${day.date}</div>
                <img class="forecast-icon" 
                     src="https://openweathermap.org/img/wn/${day.icon}@2x.png" 
                     alt="${day.description}">
                <div class="weather-description">${day.description}</div>
                <div class="forecast-temp">
                    <div class="temp-high">${Math.round(day.maxTemp)}°</div>
                    <div class="temp-low">${Math.round(day.minTemp)}°</div>
                </div>
            </div>
        `).join('');
        
        this.elements.forecastContainer.innerHTML = forecastHTML;
    }
    
    updateFavoritesList() {
        const favoritesHTML = Array.from(this.favorites).map(city => `
            <li class="favorite-item ${city === this.currentCity ? 'active' : ''}" 
                onclick="skyCast.loadFavorite('${city}')">
                <span>${city}</span>
                <button class="favorite-remove" 
                        onclick="event.stopPropagation(); skyCast.removeFavorite('${city}')">
                    <i class="fas fa-times"></i>
                </button>
            </li>
        `).join('');
        
        this.elements.favoritesList.innerHTML = favoritesHTML || 
            '<li style="text-align: center; color: var(--text-secondary); padding: 20px;">No favorites yet</li>';
    }
    
    async loadFavorite(city) {
        this.currentCity = city;
        this.storage.saveLastCity(city);
        await this.loadWeatherData();
        this.showToast(`Loaded ${city}`, 'success');
    }
    
    addFavorite(city) {
        this.favorites.add(city);
        this.storage.saveFavorites(this.favorites);
        this.updateFavoritesList();
        this.showToast(`${city} added to favorites`, 'success');
    }
    
    removeFavorite(city) {
        this.favorites.delete(city);
        this.storage.saveFavorites(this.favorites);
        this.updateFavoritesList();
        this.showToast(`${city} removed from favorites`, 'success');
    }
    
    handleUnitChange(event) {
        const btn = event.target;
        const type = btn.dataset.unit || btn.dataset.speed;
        
        // Update active state
        btn.parentElement.querySelectorAll('.unit-btn').forEach(b => {
            b.classList.remove('active');
        });
        btn.classList.add('active');
        
        // Update units
        if (btn.dataset.unit) {
            this.units = type;
            this.storage.saveUnits(type);
        } else if (btn.dataset.speed) {
            this.windUnit = type;
            this.storage.saveWindUnit(type);
        }
        
        // Reload data
        this.loadWeatherData();
        this.showToast('Settings updated', 'success');
    }
    
    handleForecastType(event) {
        const btn = event.target;
        
        // Update active state
        btn.parentElement.querySelectorAll('.forecast-btn').forEach(b => {
            b.classList.remove('active');
        });
        btn.classList.add('active');
        
        // In a full implementation, this would switch between daily and hourly forecast
        this.showToast(`${btn.dataset.type.charAt(0).toUpperCase() + btn.dataset.type.slice(1)} forecast enabled`, 'success');
    }
    
    applyTheme() {
        const theme = this.storage.loadTheme();
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
            this.elements.themeToggle.classList.add('dark');
            const icon = this.elements.themeToggle.querySelector('.toggle-slider i');
            icon.className = 'fas fa-sun';
        }
    }
    
    toggleTheme() {
        const isDark = document.body.classList.toggle('dark-theme');
        this.elements.themeToggle.classList.toggle('dark', isDark);
        
        const icon = this.elements.themeToggle.querySelector('.toggle-slider i');
        icon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
        
        this.storage.saveTheme(isDark ? 'dark' : 'light');
        this.showToast(`${isDark ? 'Dark' : 'Light'} theme activated`, 'success');
    }
    
    async refreshWeather() {
        this.showToast('Refreshing weather data...', 'success');
        await this.loadWeatherData();
    }
    
    startClock() {
        const updateClock = () => {
            const now = new Date();
            this.elements.currentDate.textContent = now.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            this.elements.currentTime.textContent = now.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            });
        };
        
        updateClock();
        setInterval(updateClock, 1000);
    }
    
    showLoading() {
        this.elements.loadingOverlay.style.display = 'flex';
    }
    
    hideLoading() {
        setTimeout(() => {
            this.elements.loadingOverlay.style.opacity = '0';
            setTimeout(() => {
                this.elements.loadingOverlay.style.display = 'none';
                this.elements.loadingOverlay.style.opacity = '1';
            }, 500);
        }, 500);
    }
    
    showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'exclamation-triangle'}"></i>
            </div>
            <div class="toast-message">${message}</div>
        `;
        
        this.elements.toastContainer.appendChild(toast);
        
        // Remove toast after 5 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100px)';
            setTimeout(() => {
                toast.remove();
            }, 500);
        }, 5000);
    }
    
    setupDemoData() {
        // Add some demo favorites if none exist
        if (this.favorites.size === 0) {
            const demoFavorites = ['New York', 'Tokyo', 'Paris'];
            demoFavorites.forEach(city => this.addFavorite(city));
            this.showToast('Welcome to SkyCast Pro! Try searching for different cities.', 'success');
        }
        
        // Update unit buttons to reflect saved preferences
        this.elements.unitBtns.forEach(btn => {
            const type = btn.dataset.unit || btn.dataset.speed;
            const currentType = btn.dataset.unit ? this.units : this.windUnit;
            btn.classList.toggle('active', type === currentType);
        });
    }
}

// Initialize the application
const skyCast = new SkyCastPro();
window.skyCast = skyCast;

// Global function to add current city to favorites
window.addToFavorites = function() {
    const city = document.getElementById('currentCity').textContent;
    skyCast.addFavorite(city);
};
