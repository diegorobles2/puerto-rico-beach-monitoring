export interface SourceMetadata { sourceName: string; sourceUrl?: string; observedAt: string | null; retrievedAt: string; }
export interface Beach { id: string; name: string; municipality: string; latitude: number; longitude: number; }
export type WaterQualityStatus = 'suitable' | 'advisory' | 'unknown';
export interface WaterQualityObservation {
  stationId: string | null;
  beachName: string | null;
  status: WaterQualityStatus;
  sampleType: 'routine' | 'resampling' | 'unknown';
  enterococcus: {
    value: number | null;
    qualifier: 'less-than' | 'greater-than' | null;
    unit: 'colonies/100 mL';
  };
  temperatureCelsius: number | null;
  ph: number | null;
  notes?: string;
  source: SourceMetadata;
}
export interface OceanCondition {
  zoneId: string;
  forecastPeriod: string | null;
  risk: 'low' | 'moderate' | 'high' | 'extreme' | 'unknown';
  summary: string;
  source: SourceMetadata;
}
export interface BeachAlert {
  id: string;
  title: string;
  description: string;
  instruction: string | null;
  severity: string;
  certainty: string;
  urgency: string;
  effectiveAt: string;
  expiresAt: string;
  zones: string[];
  source: SourceMetadata;
}
export interface CommunityReport {
  id: string; beachId: string; category: 'conditions' | 'crowds' | 'cleanliness' | 'parking' | 'access';
  message: string; createdAt: string;
  author: { userId: string; username: string; avatarUrl: string | null };
}
export interface WeatherForecast {
  isDaytime?: boolean;
  name: string;
  validFrom: string;
  validTo: string;
  temperature: number;
  temperatureUnit: 'C' | 'F';
  windSpeed: string;
  windDirection: string;
  precipitationProbabilityPercent: number | null;
  shortForecast: string;
  detailedForecast: string;
  source: SourceMetadata;
}
