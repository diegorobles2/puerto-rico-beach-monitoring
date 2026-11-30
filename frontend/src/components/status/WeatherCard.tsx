import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import type { WeatherResponse } from '../../types';
import { useEffect, useState } from 'react';
import { NwsProvenance } from '../common/NwsProvenance';
import { formatTimestamp } from '../../utils/formatTimestamp';
import { ConditionDetails } from './ConditionDetails';
import { ConditionLoading } from './ConditionLoading';
import { Alert, AlertDescription } from '../ui/alert';
import { Cloud, CloudLightning, CloudRain, Moon, Sun, Wind } from 'lucide-react';

export function WeatherCard({ condition, loading = false, error }: {
  condition?: WeatherResponse; loading?: boolean; error?: string;
}) {
  const [, refreshClock] = useState(0);
  useEffect(() => {
    if (!condition?.forecast) return;
    const deadline = Math.min(Date.parse(condition.forecast.validTo),
      Date.parse(condition.observedAt ?? '') + 24 * 60 * 60 * 1000,
      Date.parse(condition.retrievedAt ?? '') + 6 * 60 * 60 * 1000);
    const remaining = deadline - Date.now();
    if (!Number.isFinite(remaining) || remaining <= 0) return;
    const timer = setTimeout(() => refreshClock(value => value + 1), Math.min(remaining + 1, 2147483647));
    return () => clearTimeout(timer);
  }, [condition]);
  const forecast = condition?.forecast;
  const now = Date.now();
  const issued = Date.parse(condition?.observedAt ?? '');
  const retrieved = Date.parse(condition?.retrievedAt ?? '');
  // Keep the same conservative forecast-age policy as the weather API, including older API responses.
  const fresh = forecast && issued <= now && now - issued <= 24 * 60 * 60 * 1000
    && retrieved <= now && now - retrieved <= 6 * 60 * 60 * 1000
    && Date.parse(forecast.validFrom) <= now && now < Date.parse(forecast.validTo);
  const historical = loading || !!error || condition?.availability === 'stale' || !fresh;
  const description = forecast?.shortForecast.toLowerCase() ?? '';
  const sky = /thunder|storm/.test(description) ? 'storm' : /rain|shower|drizzle/.test(description) ? 'rain'
    : /wind|breezy|gust/.test(description) ? 'wind' : /cloud|overcast|fog|haze/.test(description) ? 'cloud' : 'clear';
  const theme = historical ? 'historical' : forecast?.isDaytime === false ? 'night'
    : sky !== 'clear' ? sky : forecast?.isDaytime === true ? 'day' : 'neutral';
  const WeatherIcon = sky === 'storm' ? CloudLightning : sky === 'rain' ? CloudRain : sky === 'wind' ? Wind
    : sky === 'cloud' ? Cloud : forecast?.isDaytime === false ? Moon : forecast?.isDaytime === true ? Sun : Cloud;
  return <Card asChild className="condition-card"><article aria-label="Weather" aria-busy={loading}>
    <div className="condition-overview"><div className="condition-overview-content">
    <CardHeader className="p-0"><CardTitle asChild><h2>Weather</h2></CardTitle></CardHeader><CardContent className="p-0">
    {loading && <p role="status">Loading weather forecast...</p>}
    {loading && !forecast && <ConditionLoading />}
    {error && <Alert role="status" variant="destructive" className="mt-3"><AlertDescription>{error}. Current forecast could not be verified.</AlertDescription></Alert>}
    {!loading && (!forecast || condition?.availability === 'unavailable') && <p>
      Weather unavailable. {condition?.unavailableReason === 'unsupported-location'
        ? 'NWS has no supported forecast mapping for these coordinates.' : 'No usable weather forecast is available.'}
    </p>}
    {forecast && condition?.availability !== 'unavailable' && <>
      {historical && <Alert role="status" variant="warning" className="mt-3"><AlertDescription>Stale data: current weather forecast is unknown. Last-known forecast (historical).</AlertDescription></Alert>}
      <div className="weather-widget" data-weather={theme}>
      <div className="weather-widget-heading"><span>{historical ? 'Historical forecast' : 'NWS forecast'}</span><WeatherIcon className="weather-symbol" aria-hidden="true" /></div>
      <p className="weather-summary">{forecast.name}: {forecast.shortForecast}</p>
      <dl className="forecast-values weather-widget-values">
        <div><dt>Air temperature (forecast)</dt><dd>{forecast.temperature}°{forecast.temperatureUnit}</dd></div>
        <div><dt><Wind size={13} aria-hidden="true" /> Wind (forecast)</dt><dd>{forecast.windSpeed} {forecast.windDirection}</dd></div>
      </dl>
      </div>
    </>}
    <p className="safety-note">Weather forecasts are not live observations or a swimming-safety assessment. Check water quality, ocean risk, and official alerts separately.</p>
    </CardContent></div></div>
    {condition && <ConditionDetails>
      {forecast && condition.availability !== 'unavailable' && <>
      <dl className="forecast-values">
        <div><dt>Precipitation probability</dt><dd>{forecast.precipitationProbabilityPercent == null ? 'Not reported' : `${forecast.precipitationProbabilityPercent}%`}</dd></div>
        <div className="forecast-period"><dt>Forecast valid from</dt><dd><time dateTime={forecast.validFrom}>{formatTimestamp(forecast.validFrom)}</time></dd></div>
        <div className="forecast-period"><dt>Forecast valid until</dt><dd><time dateTime={forecast.validTo}>{formatTimestamp(forecast.validTo)}</time></dd></div>
      </dl>
      <p className="mt-3">{forecast.detailedForecast}</p>
    </>}
      <NwsProvenance {...condition} />
    </ConditionDetails>}
  </article></Card>;
}
