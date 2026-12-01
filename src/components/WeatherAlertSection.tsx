import React, { useCallback, useEffect, useState } from 'react';
import { store } from '../services/store';
import {
  fetchOpenMeteoWeather,
  LiveWeatherReport,
  ODISHA_DISTRICTS,
  resolveDistrictCoords,
  SPRAY_WEATHER_DISCLAIMER,
  SPRAY_WEATHER_DISCLAIMER_OR,
} from '../services/weather';
import { Farm, UserProfile, WeatherPreference } from '../types';

interface WeatherAlertSectionProps {
  farms: Farm[];
  profile: UserProfile | null;
  weatherPref: WeatherPreference | null;
  lang: 'en' | 'or';
  focusedFarmId?: string;
  compact?: boolean;
}

export const WeatherAlertSection: React.FC<WeatherAlertSectionProps> = ({
  farms,
  profile,
  weatherPref,
  lang,
  focusedFarmId,
  compact = false,
}) => {
  // Determine initial coordinates from focused farm -> saved weatherPref -> first farm -> profile district
  const resolveInitialSelection = useCallback(() => {
    if (focusedFarmId) {
      const f = farms.find((item) => item.id === focusedFarmId);
      if (f) {
        return {
          mode: 'farm' as const,
          farmId: f.id,
          district: f.district,
          latitude: f.centroid?.[0] ?? resolveDistrictCoords(f.district).latitude,
          longitude: f.centroid?.[1] ?? resolveDistrictCoords(f.district).longitude,
        };
      }
    }

    if (weatherPref) {
      return {
        mode: weatherPref.useGps ? ('gps' as const) : weatherPref.farmId ? ('farm' as const) : ('district' as const),
        farmId: weatherPref.farmId || '',
        district: weatherPref.district,
        latitude: weatherPref.latitude,
        longitude: weatherPref.longitude,
      };
    }

    if (farms.length > 0) {
      const primary = farms[0];
      return {
        mode: 'farm' as const,
        farmId: primary.id,
        district: primary.district,
        latitude: primary.centroid?.[0] ?? resolveDistrictCoords(primary.district).latitude,
        longitude: primary.centroid?.[1] ?? resolveDistrictCoords(primary.district).longitude,
      };
    }

    const districtCoords = resolveDistrictCoords(profile?.district || 'Kandhamal');
    return {
      mode: 'district' as const,
      farmId: '',
      district: districtCoords.district,
      latitude: districtCoords.latitude,
      longitude: districtCoords.longitude,
    };
  }, [farms, focusedFarmId, profile?.district, weatherPref]);

  const initialSel = resolveInitialSelection();
  const [locationMode, setLocationMode] = useState<'farm' | 'district' | 'gps'>(initialSel.mode);
  const [selectedFarmId, setSelectedFarmId] = useState<string>(initialSel.farmId);
  const [selectedDistrict, setSelectedDistrict] = useState<string>(initialSel.district);
  const [coords, setCoords] = useState<{ lat: number; lon: number }>({
    lat: initialSel.latitude,
    lon: initialSel.longitude,
  });

  const [weather, setWeather] = useState<LiveWeatherReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [savingPref, setSavingPref] = useState(false);
  const [prefFeedback, setPrefFeedback] = useState<string | null>(null);

  // Keep synced if focusedFarmId changes (e.g., clicking a different polygon on Farm Management map)
  useEffect(() => {
    if (!focusedFarmId) return;
    const f = farms.find((item) => item.id === focusedFarmId);
    if (f) {
      setLocationMode('farm');
      setSelectedFarmId(f.id);
      setSelectedDistrict(f.district);
      setCoords({
        lat: f.centroid?.[0] ?? resolveDistrictCoords(f.district).latitude,
        lon: f.centroid?.[1] ?? resolveDistrictCoords(f.district).longitude,
      });
    }
  }, [focusedFarmId, farms]);

  // Keep synced when Supabase weatherPref finishes loading after login
  useEffect(() => {
    if (focusedFarmId || !weatherPref) return;
    setLocationMode(weatherPref.useGps ? 'gps' : weatherPref.farmId ? 'farm' : 'district');
    setSelectedFarmId(weatherPref.farmId || '');
    setSelectedDistrict(weatherPref.district);
    setCoords({ lat: weatherPref.latitude, lon: weatherPref.longitude });
  }, [focusedFarmId, weatherPref]);

  const loadWeather = useCallback(async (lat: number, lon: number, districtLabel: string) => {
    setLoading(true);
    setError(null);
    try {
      const report = await fetchOpenMeteoWeather(lat, lon, districtLabel);
      setWeather(report);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch Open-Meteo weather data.';
      setError(msg);
      setWeather(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWeather(coords.lat, coords.lon, selectedDistrict);
  }, [coords.lat, coords.lon, selectedDistrict, loadWeather]);

  const handleSelectFarm = (farmId: string) => {
    const farm = farms.find((f) => f.id === farmId);
    if (!farm) return;
    setGpsError(null);
    setPrefFeedback(null);
    setLocationMode('farm');
    setSelectedFarmId(farm.id);
    setSelectedDistrict(farm.district);
    setCoords({
      lat: farm.centroid?.[0] ?? resolveDistrictCoords(farm.district).latitude,
      lon: farm.centroid?.[1] ?? resolveDistrictCoords(farm.district).longitude,
    });
  };

  const handleSelectDistrict = (districtName: string) => {
    const resolved = resolveDistrictCoords(districtName);
    setGpsError(null);
    setPrefFeedback(null);
    setLocationMode('district');
    setSelectedFarmId('');
    setSelectedDistrict(resolved.district);
    setCoords({ lat: resolved.latitude, lon: resolved.longitude });
  };

  const handleUseGpsLocation = () => {
    setGpsError(null);
    setPrefFeedback(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError(
        lang === 'or'
          ? 'ଏହି ବ୍ରାଉଜରରେ GPS ସମର୍ଥିତ ନୁହେଁ। ଦୟାକରି ଜିଲ୍ଲା କିମ୍ବା ଫାର୍ମ ବାଛନ୍ତୁ।'
          : 'GPS geolocation is not supported in this browser. Please choose your farm or district manually.'
      );
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Math.round(position.coords.latitude * 10000) / 10000;
        const lon = Math.round(position.coords.longitude * 10000) / 10000;

        // Match nearest known Odisha district label cleanly for bilingual display
        let nearestDistrict = ODISHA_DISTRICTS[0];
        let minDist = Infinity;
        for (const d of ODISHA_DISTRICTS) {
          const dist = Math.hypot(d.latitude - lat, d.longitude - lon);
          if (dist < minDist) {
            minDist = dist;
            nearestDistrict = d;
          }
        }

        setGpsLoading(false);
        setLocationMode('gps');
        setSelectedFarmId('');
        setSelectedDistrict(nearestDistrict.district);
        setCoords({ lat, lon });
      },
      (geoErr) => {
        setGpsLoading(false);
        if (geoErr.code === 1) {
          setGpsError(
            lang === 'or'
              ? 'GPS ଅନୁମତି ବନ୍ଦ ଅଛି। ଦୟାକରି ବ୍ରାଉଜରରେ ଲୋକେସନ୍ ଅନୁମତି ଦିଅନ୍ତୁ କିମ୍ବା ଜିଲ୍ଲା ବାଛନ୍ତୁ।'
              : 'Location permission denied. Allow GPS in your browser or choose your farm/district manually.'
          );
        } else {
          setGpsError(
            lang === 'or'
              ? 'GPS ସ୍ଥାନ ମିଳିଲା ନାହିଁ। ଦୟାକରି ଜିଲ୍ଲା କିମ୍ବା ଫାର୍ମ ବାଛନ୍ତୁ।'
              : 'Unable to determine GPS position right now. Choose your farm or district below.'
          );
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const handleSavePreference = async () => {
    setSavingPref(true);
    setPrefFeedback(null);
    const res = await store.saveWeatherPreferenceAsync({
      farmId: locationMode === 'farm' ? selectedFarmId : null,
      district: selectedDistrict,
      latitude: coords.lat,
      longitude: coords.lon,
      useGps: locationMode === 'gps',
      preferredLanguage: lang,
    });
    setSavingPref(false);

    if (!res.ok) {
      setPrefFeedback(res.error || 'Failed to save weather location.');
    } else {
      setPrefFeedback(
        store.isUsingLiveSupabase()
          ? lang === 'or'
            ? 'ଆପଣଙ୍କ ପାଣିପାଗ ସ୍ଥାନ Supabase ରେ ସେଭ୍ ହେଲା!'
            : 'Weather farm location & language saved to Supabase!'
          : lang === 'or'
            ? 'ସ୍ଥାନ ସେଭ୍ ହେଲା (Preview Mode)!'
            : 'Location preference saved!'
      );
      setTimeout(() => setPrefFeedback(null), 4000);
    }
  };

  const toggleLanguage = (targetLang: 'en' | 'or') => {
    store.setLanguage(targetLang);
  };

  const districtInfo = resolveDistrictCoords(selectedDistrict);

  const alertColors =
    weather?.alertLevel === 'unsafe'
      ? 'bg-error-container/70 border-error/40 text-error'
      : weather?.alertLevel === 'caution'
        ? 'bg-tertiary-fixed/70 border-tertiary/40 text-on-tertiary-fixed'
        : 'bg-secondary-fixed/70 border-secondary/30 text-on-secondary-fixed';

  return (
    <section
      id="weather-alerts-section"
      className="bg-surface-container-lowest rounded-3xl p-5 sm:p-7 shadow-sm border border-outline-variant/30 space-y-5"
    >
      {/* Header + EN / OR Switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-surface-container">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center flex-shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[26px]">partly_cloudy_day</span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h3 className="font-headline font-bold text-lg sm:text-xl text-primary">
                {lang === 'or'
                  ? 'ଓଡ଼ିଆ ପାଣିପାଗ ସତର୍କତା / Farm Weather Alerts'
                  : 'Odia Farm Weather & Spray Alert System'}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-surface-container text-primary">
                Open-Meteo Live
              </span>
            </div>
            <p className="font-body text-xs text-on-surface-variant">
              {lang === 'or'
                ? 'ବର୍ଷା ଏବଂ ପବନ ଆଧାରରେ ଔଷଧ ସ୍ପ୍ରେ ପୂର୍ବରୁ ଫାର୍ମ ପାଣିପାଗ ଯାଞ୍ଚ କରନ୍ତୁ।'
                : 'Live temperature, rainfall probability, wind speed & forecast for your farm plot coordinates or district.'}
            </p>
          </div>
        </div>

        {/* Bilingual EN / OR Toggle + Refresh */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-surface-container p-1 border border-outline-variant/20">
            <button
              type="button"
              onClick={() => toggleLanguage('en')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                lang === 'en' ? 'bg-primary text-on-primary shadow-xs' : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => toggleLanguage('or')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                lang === 'or' ? 'bg-primary text-on-primary shadow-xs' : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              ଓଡ଼ିଆ
            </button>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadWeather(coords.lat, coords.lon, selectedDistrict)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high text-xs font-bold disabled:opacity-60 transition-colors"
          >
            <span className={`material-symbols-outlined text-[16px] ${loading ? 'animate-spin' : ''}`}>
              refresh
            </span>
            <span>{lang === 'or' ? 'ରିଫ୍ରେସ୍' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Location Selector Toolbar: Saved Farm / District / GPS / Save */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 bg-surface-container-low/70 p-4 rounded-2xl border border-outline-variant/20 items-end">
        {farms.length > 0 && (
          <div className="lg:col-span-4">
            <label className="block text-[11px] font-bold text-outline uppercase mb-1">
              {lang === 'or' ? 'ସେଭ୍ ହୋଇଥିବା ଫାର୍ମ' : 'Select Saved Farm'}
            </label>
            <select
              value={locationMode === 'farm' ? selectedFarmId : ''}
              onChange={(e) => {
                if (e.target.value) handleSelectFarm(e.target.value);
              }}
              className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest text-xs sm:text-sm font-semibold text-on-surface border border-outline-variant/30"
            >
              <option value="">{lang === 'or' ? '-- ଫାର୍ମ ବାଛନ୍ତୁ --' : '-- Choose Farm --'}</option>
              {farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.district})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className={farms.length > 0 ? 'lg:col-span-3' : 'lg:col-span-5'}>
          <label className="block text-[11px] font-bold text-outline uppercase mb-1">
            {lang === 'or' ? 'ଜିଲ୍ଲା ବାଛନ୍ତୁ (Odisha District)' : 'Manual Odisha District'}
          </label>
          <select
            value={selectedDistrict}
            onChange={(e) => handleSelectDistrict(e.target.value)}
            className="w-full h-11 px-3 rounded-xl bg-surface-container-lowest text-xs sm:text-sm font-semibold text-on-surface border border-outline-variant/30"
          >
            {ODISHA_DISTRICTS.map((d) => (
              <option key={d.district} value={d.district}>
                {d.labelOr} ({d.district})
              </option>
            ))}
          </select>
        </div>

        <div className={farms.length > 0 ? 'lg:col-span-3' : 'lg:col-span-4'}>
          <button
            type="button"
            disabled={gpsLoading}
            onClick={handleUseGpsLocation}
            className="w-full h-11 px-4 rounded-xl bg-surface-container text-primary hover:bg-surface-container-high border border-outline-variant/30 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">
              {gpsLoading ? 'progress_activity' : 'my_location'}
            </span>
            <span>
              {gpsLoading
                ? lang === 'or'
                  ? 'GPS ଖୋଜାଯାଉଛି...'
                  : 'Locating GPS...'
                : lang === 'or'
                  ? 'ମୋ GPS ସ୍ଥାନ ବ୍ୟବହାର କରନ୍ତୁ'
                  : 'Use My GPS Location'}
            </span>
          </button>
        </div>

        <div className={farms.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <button
            type="button"
            disabled={savingPref}
            onClick={() => void handleSavePreference()}
            className="w-full h-11 px-4 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-60 transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]">bookmark_added</span>
            <span>{savingPref ? 'Saving...' : lang === 'or' ? 'ସ୍ଥାନ ସେଭ୍' : 'Save Location'}</span>
          </button>
        </div>
      </div>

      {/* Location Coordinates Strip & Feedback */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-primary">
            {lang === 'or' ? 'ବଚ୍ଛିତ ସ୍ଥାନ:' : 'Active Location:'} {districtInfo.labelOr} ({selectedDistrict})
          </span>
          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
            {coords.lat.toFixed(4)}°N, {coords.lon.toFixed(4)}°E (
            {locationMode === 'gps' ? 'GPS' : locationMode === 'farm' ? 'Farm Plot' : 'District'})
          </span>
        </div>

        {weather && (
          <span className="font-mono text-[11px] text-outline">
            {lang === 'or' ? 'ଶେଷ ଅପଡେଟ୍:' : 'Last updated:'}{' '}
            {new Date(weather.fetchedAt).toLocaleString()}
          </span>
        )}
      </div>

      {gpsError && (
        <div className="p-3 rounded-xl bg-tertiary-fixed/50 border border-tertiary/30 text-xs text-on-tertiary-fixed font-semibold">
          {gpsError}
        </div>
      )}

      {prefFeedback && (
        <div className="p-3 rounded-xl bg-secondary-fixed/60 border border-secondary/30 text-xs text-on-secondary-fixed font-bold">
          {prefFeedback}
        </div>
      )}

      {/* Loading / Error / Weather Content */}
      {loading ? (
        <div className="p-8 rounded-2xl bg-surface-container-low/60 border border-outline-variant/20 text-center text-xs text-on-surface-variant">
          <span className="material-symbols-outlined text-[32px] text-primary animate-spin block mb-2">
            progress_activity
          </span>
          {lang === 'or'
            ? `${districtInfo.labelOr} ପାଇଁ ଲାଇଭ୍ ପାଣିପାଗ ତଥ୍ୟ ଅଣାଯାଉଛି...`
            : `Fetching live Open-Meteo weather forecast for ${selectedDistrict}...`}
        </div>
      ) : error ? (
        <div className="p-5 rounded-2xl bg-error-container/60 border border-error/30 text-xs text-error flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-bold">
              {lang === 'or'
                ? 'ପାଣିପାଗ ତଥ୍ୟ ଆଣିବାରେ ତ୍ରୁଟି ହେଲା। ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।'
                : 'Unable to load live Open-Meteo weather data.'}
            </p>
            <p className="mt-0.5 opacity-90">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadWeather(coords.lat, coords.lon, selectedDistrict)}
            className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold self-start sm:self-auto"
          >
            {lang === 'or' ? 'ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ' : 'Retry'}
          </button>
        </div>
      ) : weather ? (
        <div className="space-y-4">
          {/* Primary Farmer Alert Banner */}
          <div className={`p-4 sm:p-5 rounded-2xl border ${alertColors} space-y-1.5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-headline font-bold text-sm flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[20px]">
                  {weather.alertLevel === 'unsafe'
                    ? 'thunderstorm'
                    : weather.alertLevel === 'caution'
                      ? 'air'
                      : 'wb_sunny'}
                </span>
                <span>
                  {weather.alertLevel === 'unsafe'
                    ? lang === 'or'
                      ? 'ସ୍ପ୍ରେ ସତର୍କତା: ବର୍ଷା / ପ୍ରତିକୂଳ ପାଗ'
                      : 'Unsuitable Spraying Conditions Alert'
                    : weather.alertLevel === 'caution'
                      ? lang === 'or'
                        ? 'ପବନ ସତର୍କତା (Wind Caution)'
                        : 'Strong Wind Caution'
                      : lang === 'or'
                        ? 'ସାଧାରଣ ପାଗ (ଲେବଲ୍ ଯାଞ୍ଚ କରନ୍ତୁ)'
                        : 'Favorable Forecast (Verify Product Label)'}
                </span>
              </span>
            </div>

            {lang === 'or' ? (
              <>
                <p className="text-sm sm:text-base font-bold leading-relaxed">{weather.alertOdia}</p>
                <p className="text-xs opacity-90">{weather.alertEnglish}</p>
              </>
            ) : (
              <>
                <p className="text-sm sm:text-base font-bold leading-relaxed">{weather.alertEnglish}</p>
                <p className="text-xs opacity-90">{weather.alertOdia}</p>
              </>
            )}
          </div>

          {/* 4 Live Weather Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/20">
              <span className="text-[11px] font-bold text-outline uppercase block">
                {lang === 'or' ? 'ତାପମାତ୍ରା / Temperature' : 'Temperature'}
              </span>
              <span className="font-headline font-bold text-2xl text-primary block mt-1">
                {weather.temperatureC}°C
              </span>
              <span className="text-[11px] text-on-surface-variant">
                Min {weather.todayMinC}°C / Max {weather.todayMaxC}°C
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/20">
              <span className="text-[11px] font-bold text-outline uppercase block">
                {lang === 'or' ? 'ବର୍ଷା ସମ୍ଭାବନା / Rainfall' : 'Rainfall & Chance'}
              </span>
              <span className="font-headline font-bold text-2xl text-primary block mt-1">
                {weather.rainProbabilityPct}%
              </span>
              <span className="text-[11px] text-on-surface-variant">
                Today: {weather.todayRainSumMm} mm (Now: {weather.precipitationMm} mm)
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/20">
              <span className="text-[11px] font-bold text-outline uppercase block">
                {lang === 'or' ? 'ପବନ ବେଗ / Wind Speed' : 'Wind Speed'}
              </span>
              <span className="font-headline font-bold text-2xl text-primary block mt-1">
                {weather.windSpeedKmh} km/h
              </span>
              <span className="text-[11px] text-on-surface-variant">
                {weather.windSpeedKmh >= 18
                  ? lang === 'or'
                    ? 'ଅଧିକ ପବନ (Drift Risk)'
                    : 'High wind drift risk'
                  : lang === 'or'
                    ? 'ସାଧାରଣ ପବନ'
                    : 'Low drift wind'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/20">
              <span className="text-[11px] font-bold text-outline uppercase block">
                {lang === 'or' ? 'ଆକାଶ ଓ ଆର୍ଦ୍ରତା' : 'Conditions & Humidity'}
              </span>
              <span className="font-headline font-bold text-lg text-primary block mt-1 truncate">
                {lang === 'or' ? weather.conditionLabelOr : weather.conditionLabel}
              </span>
              <span className="text-[11px] text-on-surface-variant">
                {lang === 'or' ? 'ଆର୍ଦ୍ରତା:' : 'Humidity:'} {weather.humidityPct}%
              </span>
            </div>
          </div>

          {/* Hourly Forecast & 3-Day Forecast (full view) */}
          {!compact && weather.hourlyForecast.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Next 6 Hours Strip */}
              <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-outline-variant/20 space-y-3">
                <h4 className="font-headline font-bold text-sm text-primary">
                  {lang === 'or' ? 'ଆଗାମୀ ୬ ଘଣ୍ଟାର ପାଣିପାଗ' : 'Next 6 Hours Forecast'}
                </h4>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                  {weather.hourlyForecast.map((hr) => (
                    <div
                      key={hr.timeIso}
                      className="p-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20 text-xs"
                    >
                      <span className="font-mono font-bold text-primary block">{hr.hourLabel}</span>
                      <span className="font-bold text-on-surface block mt-1">{hr.tempC}°C</span>
                      <span className="text-[10px] text-secondary block mt-0.5">{hr.rainProbPct}% rain</span>
                      <span className="text-[10px] text-outline block">{hr.windKmh} km/h</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3-Day Outlook */}
              <div className="p-4 rounded-2xl bg-surface-container-low/70 border border-outline-variant/20 space-y-3">
                <h4 className="font-headline font-bold text-sm text-primary">
                  {lang === 'or' ? 'ଆଗାମୀ ୩ ଦିନର ପୂର୍ବାନୁମାନ' : '3-Day Farm Weather Forecast'}
                </h4>
                <div className="space-y-2">
                  {weather.forecastSummary.map((day) => (
                    <div
                      key={day.date}
                      className="p-2.5 px-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/20 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-mono font-bold text-primary">{day.date}</span>
                      <span className="text-on-surface font-semibold">
                        {day.minC}°C – {day.maxC}°C
                      </span>
                      <span className="text-secondary font-semibold">
                        Rain: {day.rainProbPct}% ({day.rainMm} mm)
                      </span>
                      <span className="text-outline">Max Wind: {day.windMaxKmh} km/h</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Non-Guarantee Spraying Disclaimer */}
          <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/20 text-[11px] text-on-surface-variant flex items-start gap-2">
            <span className="material-symbols-outlined text-[16px] text-tertiary mt-0.5">info</span>
            <div>
              <p className="font-semibold text-on-surface">
                {lang === 'or' ? SPRAY_WEATHER_DISCLAIMER_OR : SPRAY_WEATHER_DISCLAIMER}
              </p>
              <p className="mt-0.5 opacity-85">
                {lang === 'or' ? SPRAY_WEATHER_DISCLAIMER : SPRAY_WEATHER_DISCLAIMER_OR}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
};
