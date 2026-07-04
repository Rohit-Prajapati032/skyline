const content = document.getElementById('content');
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locateBtn = document.getElementById('locateBtn');

// Map Open-Meteo weather codes to Boxicons + description
const weatherMap = {
  0:  {icon:'bxs-sun', desc:'Saaf aasman'},
  1:  {icon:'bx-sun', desc:'Halka baadal'},
  2:  {icon:'bxs-cloud', desc:'Aansik badal'},
  3:  {icon:'bxs-cloud', desc:'Badal chhaya hua'},
  45: {icon:'bx-cloud', desc:'Kohra'},
  48: {icon:'bx-cloud', desc:'Jamu kohra'},
  51: {icon:'bxs-cloud-rain', desc:'Halki boondabaandi'},
  53: {icon:'bxs-cloud-rain', desc:'Boondabaandi'},
  55: {icon:'bxs-cloud-rain', desc:'Tez boondabaandi'},
  61: {icon:'bxs-cloud-rain', desc:'Halki baarish'},
  63: {icon:'bxs-cloud-rain', desc:'Baarish'},
  65: {icon:'bxs-cloud-rain', desc:'Tez baarish'},
  71: {icon:'bxs-cloud-snow', desc:'Halki barfbaari'},
  73: {icon:'bxs-cloud-snow', desc:'Barfbaari'},
  75: {icon:'bxs-cloud-snow', desc:'Tez barfbaari'},
  80: {icon:'bxs-cloud-rain', desc:'Boundary shower'},
  81: {icon:'bxs-cloud-rain', desc:'Tez shower'},
  82: {icon:'bxs-cloud-rain', desc:'Bahut tez shower'},
  95: {icon:'bxs-cloud-lightning', desc:'Aandhi toofan'},
  96: {icon:'bxs-cloud-lightning', desc:'Ole ke sath toofan'},
  99: {icon:'bxs-cloud-lightning', desc:'Bhari ole toofan'}
};

function getWeatherInfo(code){
  return weatherMap[code] || {icon:'bx-cloud', desc:'Mausam ki jaankari'};
}

function showLoading(msg){
  content.innerHTML = `
    <div class="status-msg">
      <div class="spinner-border mb-2" role="status"></div>
      <div>${msg}</div>
    </div>`;
}

function showError(msg){
  content.innerHTML = `
    <div class="status-msg">
      <i class='bx bx-error-circle'></i>
      ${msg}
    </div>`;
}

async function geocodeCity(name){
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=hi&format=json`;
  const res = await fetch(url);
  const data = await res.json();
  if(!data.results || data.results.length === 0) return null;
  return data.results[0];
}

async function fetchWeather(lat, lon){
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,pressure_msl` +
    `&hourly=temperature_2m,weather_code` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
    `&timezone=auto`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Weather data nahi mila');
  return res.json();
}

function renderWeather(place, data){
  const cur = data.current;
  const info = getWeatherInfo(cur.weather_code);
  const now = new Date();
  const dateStr = now.toLocaleDateString('hi-IN', {weekday:'long', day:'numeric', month:'long'});

  // Next 8 hourly readings from now
  const nowIso = data.hourly.time.findIndex(t => new Date(t) >= now);
  const startIdx = nowIso === -1 ? 0 : nowIso;
  let hourlyHtml = '';
  for(let i=startIdx; i<Math.min(startIdx+8, data.hourly.time.length); i++){
    const t = new Date(data.hourly.time[i]);
    const hInfo = getWeatherInfo(data.hourly.weather_code[i]);
    const timeLabel = t.toLocaleTimeString('hi-IN', {hour:'2-digit', minute:'2-digit'});
    hourlyHtml += `
      <div class="glass-card hour-chip">
        <div class="h-time">${timeLabel}</div>
        <i class='bx ${hInfo.icon}'></i>
        <div class="h-temp">${Math.round(data.hourly.temperature_2m[i])}°</div>
      </div>`;
  }

  // 5-day forecast
  let dailyHtml = '';
  const dayNames = ['Ravi','Som','Mangal','Budh','Guru','Shukra','Shani'];
  for(let i=0; i<Math.min(6, data.daily.time.length); i++){
    const d = new Date(data.daily.time[i]);
    const dInfo = getWeatherInfo(data.daily.weather_code[i]);
    const label = i===0 ? 'Aaj' : dayNames[d.getDay()];
    dailyHtml += `
      <div class="col-4 col-sm-3 col-md-2 mb-3">
        <div class="glass-card forecast-card">
          <div class="day">${label}</div>
          <i class='bx ${dInfo.icon}'></i>
          <div class="fc-temp">${Math.round(data.daily.temperature_2m_max[i])}°</div>
          <div class="fc-low">${Math.round(data.daily.temperature_2m_min[i])}°</div>
        </div>
      </div>`;
  }

  content.innerHTML = `
    <div class="glass-card hero-card">
      <div class="hero-left">
        <div class="place"><i class='bx bxs-map'></i> ${place}</div>
        <div class="date-line">${dateStr}</div>
        <div class="temp-big">${Math.round(cur.temperature_2m)}°C</div>
        <div class="desc">${info.desc}</div>
        <div class="feels">Feels like ${Math.round(cur.apparent_temperature)}°C</div>
      </div>
      <div class="hero-right">
        <i class='bx ${info.icon}'></i>
      </div>
    </div>

    <div class="row stat-grid g-3">
      <div class="col-6 col-md-3">
        <div class="glass-card stat-box">
          <i class='bx bxs-droplet-half'></i>
          <div class="stat-val">${cur.relative_humidity_2m}%</div>
          <div class="stat-label">Namee</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="glass-card stat-box">
          <i class='bx bx-wind'></i>
          <div class="stat-val">${Math.round(cur.wind_speed_10m)} km/h</div>
          <div class="stat-label">Hawa</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="glass-card stat-box">
          <i class='bx bxs-thermometer'></i>
          <div class="stat-val">${Math.round(cur.pressure_msl)} hPa</div>
          <div class="stat-label">Dabaav</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="glass-card stat-box">
          <i class='bx bxs-sun'></i>
          <div class="stat-val">${Math.round(cur.apparent_temperature)}°C</div>
          <div class="stat-label">Mehsoos</div>
        </div>
      </div>
    </div>

    <div class="section-title">Agle Ghante</div>
    <div class="hourly-scroll">${hourlyHtml}</div>

    <div class="section-title">5 Din ka Poorvanumaan</div>
    <div class="row">${dailyHtml}</div>
  `;
}

async function loadByCity(name){
  showLoading('Shehar dhoonda ja raha hai...');
  try{
    const place = await geocodeCity(name);
    if(!place){
      showError('Shehar nahi mila. Kripya sahi naam likhein.');
      return;
    }
    showLoading('Mausam data laaya ja raha hai...');
    const data = await fetchWeather(place.latitude, place.longitude);
    const label = `${place.name}${place.admin1 ? ', '+place.admin1 : ''}, ${place.country}`;
    renderWeather(label, data);
  }catch(e){
    showError('Kuch galat ho gaya. Dobara koshish karein.');
  }
}

async function loadByCoords(lat, lon, label){
  showLoading('Mausam data laaya ja raha hai...');
  try{
    const data = await fetchWeather(lat, lon);
    renderWeather(label || 'Aapki Location', data);
  }catch(e){
    showError('Kuch galat ho gaya. Dobara koshish karein.');
  }
}

searchBtn.addEventListener('click', () => {
  const val = cityInput.value.trim();
  if(val) loadByCity(val);
});

cityInput.addEventListener('keydown', (e) => {
  if(e.key === 'Enter'){
    const val = cityInput.value.trim();
    if(val) loadByCity(val);
  }
});

locateBtn.addEventListener('click', () => {
  if(!navigator.geolocation){
    showError('Geolocation is browser mein supported nahi hai.');
    return;
  }
  showLoading('Aapki location pata ki ja rahi hai...');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      loadByCoords(pos.coords.latitude, pos.coords.longitude, 'Aapki Location');
    },
    () => {
      showError('Location access nahi mil paya. Kripya shehar search karein.');
    }
  );
});

// Load a default city on start
loadByCity('Mathura');
