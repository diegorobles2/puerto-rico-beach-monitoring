import { useEffect, useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { BeachDetails } from '../components/beach/BeachDetails';
import { BeachSearch } from '../components/beach/BeachSearch';
import { useGeolocation } from '../hooks/useGeolocation';
import { filterBeaches, listMunicipalities } from '../utils/beachFilters';
import { formatDistance } from '../utils/distance';
import { BeachMap } from '../components/map/BeachMap';
import { OceanRiskCard } from '../components/status/OceanRiskCard';
import { AlertsCard } from '../components/status/AlertsCard';
import { WaterQualityCard } from '../components/status/WaterQualityCard';
import { WeatherCard } from '../components/status/WeatherCard';
import { getAlerts, getOceanRisk, getBeachConditions, getBeaches, getWeather } from '../services/beachApi';
import type { AlertsResponse, OceanRiskResponse, Beach, WaterQualityCondition, WeatherResponse } from '../types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

interface Resource<T> { data?: T; loading: boolean; error?: string }

export function BeachPage() {
  const [beaches, setBeaches] = useState<Beach[]>([]);
  const [selectedBeachId, setSelectedBeachId] = useState<number | string | null>(null);
  const [beach, setBeach] = useState<Beach | null>(null);
  const [condition, setCondition] = useState<WaterQualityCondition | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [risks, setRisks] = useState<Record<string, Resource<OceanRiskResponse>>>({});
  const [alerts, setAlerts] = useState<Record<string, Resource<AlertsResponse>>>({});
  const [weather, setWeather] = useState<Record<string, Resource<WeatherResponse>>>({});
  const [query, setQuery] = useState('');
  const [municipality, setMunicipality] = useState('');
  const geolocation = useGeolocation();

  const municipalities = useMemo(() => listMunicipalities(beaches), [beaches]);
  const results = useMemo(
    () => filterBeaches(beaches, { query, municipality, location: geolocation.location }),
    [beaches, query, municipality, geolocation.location],
  );
  const selectedDistanceKm = results.find((result) => String(result.beach.id) === String(selectedBeachId))?.distanceKm ?? null;

  // Keep the current selection while it still matches; otherwise move to the
  // first match. With no matches, leave the last selection in place.
  useEffect(() => {
    if (results.length === 0) return;
    if (results.some((result) => String(result.beach.id) === String(selectedBeachId))) return;
    setSelectedBeachId(results[0].beach.id);
  }, [results, selectedBeachId]);

  useEffect(() => {
    if (selectedBeachId == null) return;
    const id = String(selectedBeachId);
    const controller = new AbortController();
    setRisks(previous => ({ ...previous, [id]: { data: previous[id]?.data, loading: true } }));
    setAlerts(previous => ({ ...previous, [id]: { data: previous[id]?.data, loading: true } }));
    setWeather(previous => ({ ...previous, [id]: { data: previous[id]?.data, loading: true } }));
    void getWeather(id, controller.signal).then(data => {
      if (!controller.signal.aborted) setWeather(previous => {
        const last = previous[id]?.data;
        const next: WeatherResponse = !data.forecast && last?.forecast
          ? { ...last, availability: 'stale', unavailableReason: data.unavailableReason } : data;
        return { ...previous, [id]: { data: next, loading: false } };
      });
    }).catch(() => {
      if (!controller.signal.aborted) setWeather(previous => ({ ...previous, [id]: { ...previous[id], loading: false, error: 'Unable to load weather forecast' } }));
    });
    void getOceanRisk(id, controller.signal).then(data => {
      if (!controller.signal.aborted) setRisks(previous => ({ ...previous, [id]: { data, loading: false } }));
    }).catch(() => {
      if (!controller.signal.aborted) setRisks(previous => ({ ...previous, [id]: { ...previous[id], loading: false, error: 'Unable to load ocean risk' } }));
    });
    void getAlerts(id, controller.signal).then(data => {
      if (!controller.signal.aborted) setAlerts(previous => ({ ...previous, [id]: { data, loading: false } }));
    }).catch(() => {
      if (!controller.signal.aborted) setAlerts(previous => ({ ...previous, [id]: { ...previous[id], loading: false, error: 'Unable to load alerts' } }));
    });
    return () => controller.abort();
  }, [selectedBeachId]);

  useEffect(() => {
    async function loadBeaches() {
      try {
        const items = await getBeaches();
        setBeaches(items);
        if (items.length > 0) {
          setSelectedBeachId(items[0].id);
        } else {
          setLoading(false);
        }
      } catch {
        setError('Unable to load beaches');
        setLoading(false);
      }
    }

    void loadBeaches();
  }, []);

  useEffect(() => {
    if (selectedBeachId == null) return;

    const beachId = selectedBeachId;
    const controller = new AbortController();

    async function loadConditions() {
      setLoading(true);
      setError(null);

      try {
        const nextCondition = await getBeachConditions(beachId, controller.signal);
        setCondition(nextCondition);
      } catch {
        if (controller.signal.aborted) return;
        setError('Unable to load water-quality conditions');
        setCondition(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadConditions();

    return () => controller.abort();
  }, [selectedBeachId]);

  useEffect(() => {
    if (!beaches.length) return;
    const selected = beaches.find((item) => String(item.id) === String(selectedBeachId));
    setBeach(selected ?? beaches[0]);
  }, [beaches, selectedBeachId]);

  return (
    <main className="beach-page">
      <header className="page-heading">
        <div>
          <h1>Puerto Rico Beach Monitoring</h1>
          <p>Find your beach. Check the conditions and their sources.</p>
        </div>
      </header>

      <div className="explore-layout">
      <div className="discovery-panel">
      {beaches.length > 0 ? (
        <BeachSearch
          query={query}
          onQueryChange={setQuery}
          municipality={municipality}
          municipalities={municipalities}
          onMunicipalityChange={setMunicipality}
          resultCount={results.length}
          totalCount={beaches.length}
          locationStatus={geolocation.status}
          onRequestLocation={geolocation.request}
          onClearLocation={geolocation.clear}
        />
      ) : null}

      {beaches.length > 0 && results.length === 0 ? (
        <p role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          No beaches match your search. Clear the filters to see all {beaches.length} beaches.
        </p>
      ) : null}

      {results.length > 0 ? (
        <div className="beach-selection">
            <label htmlFor="beach-selector" className="sr-only">Select beach</label>
          <Select
            value={String(selectedBeachId)}
            onValueChange={setSelectedBeachId}
          >
              <SelectTrigger id="beach-selector" data-value={String(selectedBeachId)} className="beach-picker-trigger">
                <MapPin aria-hidden="true" size={18} strokeWidth={1.7} />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="beach-picker-menu">
            {results.map(({ beach: item, distanceKm }) => (
              <SelectItem key={String(item.id)} value={String(item.id)} data-value={String(item.id)}>
                {item.name}
                {item.municipality ? ` (${item.municipality})` : ''}
                {distanceKm != null ? ` · ${formatDistance(distanceKm)}` : ''}
              </SelectItem>
            ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      <BeachMap
        beaches={results.map((result) => result.beach)}
        selectedBeachId={selectedBeachId}
        onSelect={setSelectedBeachId}
        userLocation={geolocation.location}
      />
      </div>

      <section className="conditions-panel" aria-label="Selected beach">
        <header className="selected-beach-heading">
          <p className="eyebrow">Selected beach</p>
          <h2>{beach?.name ?? 'Beach details'}</h2>
          {beach ? <BeachDetails beach={beach} distanceKm={selectedDistanceKm} /> : null}
        </header>

      <div id="beach-conditions" tabIndex={-1} aria-label="Beach conditions" role="region" className="conditions-grid">
        <WaterQualityCard condition={condition} loading={loading} error={error} />
        <OceanRiskCard condition={risks[String(selectedBeachId)]?.data} loading={risks[String(selectedBeachId)]?.loading} error={risks[String(selectedBeachId)]?.error} />
        <AlertsCard response={alerts[String(selectedBeachId)]?.data} loading={alerts[String(selectedBeachId)]?.loading} error={alerts[String(selectedBeachId)]?.error} />
        <WeatherCard condition={weather[String(selectedBeachId)]?.data} loading={weather[String(selectedBeachId)]?.loading} error={weather[String(selectedBeachId)]?.error} />
      </div>
      </section>
      </div>
    </main>
  );
}
