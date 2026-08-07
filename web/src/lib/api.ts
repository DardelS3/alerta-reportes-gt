import { API_URL } from './config';
import type { NearbyReport, ReportDetail } from '../types';

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

  const text = await res.text();
  const body = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new ApiError(res.status, body?.error ?? `HTTP ${res.status}`, body?.details);
  }
  return body as T;
}

export const api = {
  async getNearby(
    latitude: number,
    longitude: number,
    radiusMeters: number
  ): Promise<NearbyReport[]> {
    const qs = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      radiusMeters: String(radiusMeters),
    });
    return request<NearbyReport[]>(`/reports/nearby?${qs.toString()}`);
  },

  async getById(id: string): Promise<ReportDetail> {
    return request<ReportDetail>(`/reports/${id}`);
  },
};
