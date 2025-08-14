import { useState } from 'react'
import './App.css'

function App() {
  const [longitude, setLongitude] = useState('');
  const [latitude, setLatitude] = useState('');
  const [location, setLocation] = useState('');
  const [foundLocations, setFoundLocations] = useState(Array(10).fill(Array(5).fill('')));
  const [hourlyTemperatures, setHourlyTemperatures] = useState(Array(168).fill(null));
  const [temperatureSymbol, setTemperatureSymbol] = useState('');

  const changeLongitude = (e) => {
    setLongitude(e.target.value);
  };
  const changeLatitude = (e) => {
    setLatitude(e.target.value);
  };
  const changeLocation = (e) => {
    setLocation(e.target.value);
  }
  const setLatitudeAndLongitude = (long, lat) => {
    setLatitude(lat);
    setLongitude(long);
  }
  async function makeAPICall() {
    const long = longitude;
    const lat = latitude;
    if (long && lat && typeof long == "number" && typeof lat == "number") {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${long}&hourly=apparent_temperature`;
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Response status: ${response.status}`);
        }

        const result = await response.json();
        let temperatureArray = [];
        result.hourly.apparent_temperature.forEach((value) => {
          temperatureArray.push(value);
        });
        setHourlyTemperatures(temperatureArray);
        setTemperatureSymbol('°c');
        console.log(result);
      } catch (error) {
        console.error(error.message);
      }
    }
  }
  async function makeAPICallLocation() {
    const loc = location;
    if (loc) {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${loc}&count=10&language=en&format=json`;
      try {
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Response status: ${response.status}`);
        }

        const result = await response.json();
        const resultLocations = [];
        result.results.forEach((item) => {
          resultLocations.push([item.name, item.admin1, item.admin2, item.latitude, item.longitude]);
        })
        setFoundLocations(resultLocations);
      } catch (error) {
        console.error(error.message);
      }
    }
  }

  return (
    <>
      <h1>Weather App</h1>
      <div className="card">
        <div className="location-name-container">
          <div className="find-location-container">
            <input name="location-name" type="text" className="location-name" onChange={(e) => changeLocation(e)}/>
            <button className="location-name-button" onClick={() => makeAPICallLocation()}>Get Location</button>
            <select name="location-dropdown" onChange={(e) => {
              const selectedIndex = e.target.selectedIndex - 1; // -1 because of the default option
              if (selectedIndex >= 0 && foundLocations[selectedIndex]) {
                setLatitudeAndLongitude(foundLocations[selectedIndex][4], foundLocations[selectedIndex][3]);
              }
            }}>
              <option value="">Select a location</option>
              {foundLocations.map((location, index) => (
                <option key={index} value={index}>{location[0]} {location[2]} {location[1]}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="co-ordinates">
          <div className="latitude_container">
            <span className="latitude_text">Latitude:</span>
            <input name="latitude-value" type="text" className="latitude" value={latitude} onChange={(e)=>changeLatitude(e)}/>
          </div>
          <div className="longitude_container">
            <span className="longitude_text">Longitude:</span>
            <input name="longitude-value" type="text" className="longitude" value={longitude} onChange={(e)=>changeLongitude(e)}/>
          </div>
        </div>
        <button className="get_weather_button" onClick={() => makeAPICall()}>Get Weather</button>
        <div className="list-container">
          {/* Empty cell for top-left corner */}
          <div className="header-empty"></div>
          
          {/* Hour headers (1-24) */}
          {Array.from({ length: 24 }, (_, i) => (
            <div className="header-hour" key={`hour-${i}`} style={{ gridColumn: i + 2, gridRow: 1 }}>
              <span className="hour-text">Hour: {i}</span>
            </div>
          ))}
          
          {/* Day headers (1-7) and temperature data */}
          {Array.from({ length: 7 }, (_, dayIndex) => (
            <div className="header-day" key={`day-${dayIndex}`} style={{ gridColumn: 1, gridRow: dayIndex + 2 }}>
              <span className="day-text">Day {dayIndex + 1}:</span>
            </div>
          ))}
          
          {/* Temperature data */}
          {hourlyTemperatures.map((temperature, index) => {
            const day = Math.floor(index / 24) + 1;
            const hour = (index % 24) + 1;
            return (
              <div className="temperature-item" key={index} style={{ gridColumn: hour + 1, gridRow: day + 1 }}>
                <span className="temperature-text">{temperature}{temperatureSymbol}</span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  )
}

export default App
