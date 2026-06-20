import { API_URL, API_KEY } from './config';
import type {
  NearbyReport,
  ReportDetail,
  CreateReportPayload,
  CreateReportResponse,
  ValidateReportPayload,
  ValidateReportResponse,
} from '../types';

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': API_KEY,
      ...(init.headers ?? {}),
    },
  });

  const text = await res.text();
  const body = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new ApiError(
      res.status,
      body?.error ?? `HTTP ${res.status}`,
      body?.details
    );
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

  async create(payload: CreateReportPayload): Promise<CreateReportResponse> {
    return request<CreateReportResponse>('/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async validate(
    id: string,
    payload: ValidateReportPayload
  ): Promise<ValidateReportResponse> {
    return request<ValidateReportResponse>(`/reports/${id}/validate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
