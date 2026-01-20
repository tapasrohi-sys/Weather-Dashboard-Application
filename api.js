class WeatherAPI {
    constructor() {
        // Replace with your OpenWeatherMap API key
        this.API_KEY = 'YOUR_API_KEY_HERE';
        this.BASE_URL = 'https://api.openweathermap.org/data/2.5';
        this.GEO_URL = 'https://api.openweathermap.org/geo/1.0';
    }

    async getCurrentWeather(city, units = 'metric') {
        try {
            const response = await fetch(
                `${this.BASE_URL}/weather?q=${city}&appid=${this.API_KEY}&units=${units}`
            );
            
            if (!response.ok) {
                if (response.status === 404) {
                    throw new Error('City not found. Please check the spelling.');
                }
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error('Error fetching current weather:', error);
            throw error;
        }
    }

    async getWeatherByCoords(lat, lon, units = 'metric') {
        try {
            const response = await fetch(
                `${this.BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${this.API_KEY}&units=${units}`
            );
            
            if (!response.ok) throw new Error('Failed to get weather by coordinates');
            
            return await response.json();
        } catch (error) {
            console.error('Error fetching weather by coordinates:', error);
            throw error;
        }
    }

    async getForecast(city, units = 'metric') {
        try {
            const response = await fetch(
                `${this.BASE_URL}/forecast?q=${city}&appid=${this.API_KEY}&units=${units}`
            );
            
            if (!response.ok) throw new Error('Failed to fetch forecast');
            
            const data = await response.json();
            return this.processForecastData(data.list);
        } catch (error) {
            console.error('Error fetching forecast:', error);
            throw error;
        }
    }

    async getForecastByCoords(lat, lon, units = 'metric') {
        try {
            const response = await fetch(
                `${this.BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${this.API_KEY}&units=${units}`
            );
            
            if (!response.ok) throw new Error('Failed to fetch forecast by coordinates');
            
            const data = await response.json();
            return this.processForecastData(data.list);
        } catch (error) {
            console.error('Error fetching forecast by coordinates:', error);
            throw error;
        }
    }

    async getCityByCoords(lat, lon) {
        try {
            const response = await fetch(
                `${this.GEO_URL}/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${this.API_KEY}`
            );
            
            if (!response.ok) throw new Error('Failed to get city by coordinates');
            
            const data = await response.json();
            return data.length > 0 ? data[0] : null;
        } catch (error) {
            console.error('Error getting city by coordinates:', error);
            throw error;
        }
    }

    processForecastData(forecastList) {
        const dailyData = {};
        
        forecastList.forEach(item => {
            const date = new Date(item.dt * 1000);
            const dayKey = date.toLocaleDateString('en-US', { weekday: 'long' });
            
            if (!dailyData[dayKey]) {
                dailyData[dayKey] = {
                    temps: [],
                    weather: [],
                    date: date.toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric' 
                    }),
                    day: dayKey
                };
            }
            
            dailyData[dayKey].temps.push(item.main.temp);
            dailyData[dayKey].weather.push(item.weather[0]);
        });
        
        return Object.values(dailyData).slice(0, 5).map(day => ({
            ...day,
            maxTemp: Math.max(...day.temps),
            minTemp: Math.min(...day.temps),
            icon: day.weather[0].icon,
            description: day.weather[0].description
        }));
    }
}
