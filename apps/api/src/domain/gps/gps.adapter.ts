export interface NormalizedGPSLocation {
  deviceId: string;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  recordedAt: string;
}

export interface IGPSProviderAdapter {
  normalizeLocation(rawPayload: unknown): NormalizedGPSLocation;
}

export class StandardGPSProviderAdapter implements IGPSProviderAdapter {
  public normalizeLocation(rawPayload: unknown): NormalizedGPSLocation {
    if (!rawPayload || typeof rawPayload !== 'object') {
      throw new Error('Invalid raw GPS payload');
    }
    const data = rawPayload as Record<string, unknown>;
    const lat = Number(data.latitude ?? data.lat);
    const lon = Number(data.longitude ?? data.lon ?? data.lng);

    if (isNaN(lat) || lat < -90 || lat > 90) {
      throw new Error(`Invalid latitude value: ${lat}. Must be between -90 and +90.`);
    }
    if (isNaN(lon) || lon < -180 || lon > 180) {
      throw new Error(`Invalid longitude value: ${lon}. Must be between -180 and +180.`);
    }

    const recordedAt = String(data.recordedAt || data.timestamp || new Date().toISOString());
    const recTimeMs = new Date(recordedAt).getTime();
    if (isNaN(recTimeMs) || recTimeMs > Date.now() + 600000) {
      throw new Error(`Invalid GPS fix timestamp: ${recordedAt}. Timestamp is invalid or too far in the future.`);
    }

    return {
      deviceId: String(data.deviceId || data.device_id || data.imei),
      latitude: lat,
      longitude: lon,
      speed: data.speed !== undefined ? Math.max(0, Number(data.speed)) : undefined,
      heading: data.heading !== undefined ? Number(data.heading) : undefined,
      accuracy: data.accuracy !== undefined ? Math.max(0, Number(data.accuracy)) : undefined,
      recordedAt,
    };
  }
}
