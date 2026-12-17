/**
 * Syntrix API client.
 *
 * Native/mobile builds cannot use the local Express proxy, so the default
 * points to the deployed backend. Local preview can still override it.
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://syntrix-backend.vercel.app/api/v1";

type JsonBody = Record<string, unknown> | unknown[];

type ApiOptions = Omit<RequestInit, "body"> & {
  body?: BodyInit | JsonBody | null;
  token?: string | null;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
};

export type SessionPayload = {
  accessToken?: string;
  refreshToken?: string;
  accessTokenExpiresIn?: number;
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
};

export type LoginResponse = {
  user?: SyntrixUser;
  session?: SessionPayload | null;
};

export type PushTokenPayload = {
  token: string;
  platform?: 'android' | 'ios' | 'web';
  device_id?: string | null;
  app_version?: string | null;
};

export type UserNotificationItem = {
  id: string;
  notification_type: string;
  title: string;
  body: string;
  data?: Record<string, unknown> | null;
  entity_type?: string | null;
  entity_id?: string | null;
  request_id?: string | null;
  region_id?: string | null;
  read_at?: string | null;
  pushed_at?: string | null;
  created_at?: string;
};

export type UserNotificationList = {
  unread_count: number;
  items: UserNotificationItem[];
};

export type SyntrixUser = {
  id?: string;
  email: string;
  role: string;
  role_name?: string;
  full_name?: string | null;
  user_code?: string | null;
  avatar_attachment_id?: string | null;
  metadata?: { avatar_attachment_id?: string | null } | null;
  region_id?: string | null;
  default_region_id?: string | null;
  region_name?: string | null;
  region?: { id?: string; region_name?: string; region_code?: string } | null;
  user_region_scopes?: Array<{ region_id?: string | null }>;
  app_user?: {
    id?: string;
    email?: string;
    role?: string;
    role_name?: string;
    full_name?: string | null;
    user_code?: string | null;
    avatar_attachment_id?: string | null;
    metadata?: { avatar_attachment_id?: string | null } | null;
    region_id?: string | null;
    default_region_id?: string | null;
    region_name?: string | null;
    user_region_scopes?: Array<{ region_id?: string | null }>;
  };
};

export type ResourceList<T> = {
  rows: T[];
  meta?: ApiEnvelope<T[]>["meta"];
};

export type RegionItem = {
  id: string;
  region_name?: string;
  region_code?: string;
  name?: string;
};

export type PopItem = {
  id: string;
  pop_name?: string;
  pop_code?: string;
  status_pop?: string;
  validation_status?: string;
  address?: string;
  city?: string;
  province?: string;
  region_id?: string | null;
  updated_at?: string;
  created_at?: string;
};

export type DeviceItem = {
  id: string;
  device_id?: string;
  device_code?: string;
  device_name?: string;
  asset_group?: string;
  device_type_key?: string;
  status?: string;
  validation_status?: string;
  validation_date?: string | null;
  last_validation_at?: string | null;
  serial_number?: string | null;
  inventory_id?: string | null;
  total_ports?: number | null;
  used_ports?: number | null;
  splitter_ratio?: string | null;
  odp_type?: string | null;
  installation_type?: string | null;
  installation_date?: string | null;
  management_ip?: string | null;
  capacity_core?: number | string | null;
  used_core?: number | string | null;
  manufacturer_name?: string | null;
  brand_name?: string | null;
  model_name?: string | null;
  project_id?: string | null;
  project_name?: string | null;
  project_code?: string | null;
  project?: {
    id?: string | null;
    project_id?: string | null;
    project_code?: string | null;
    project_name?: string | null;
  } | null;
  tags?: string[] | string | null;
  longitude?: string | number | null;
  latitude?: string | number | null;
  pop_id?: string | null;
  region_id?: string | null;
  tenant_id?: string | null;
  region?: {
    id?: string | null;
    region_code?: string | null;
    region_name?: string | null;
  } | null;
  pop?: {
    id?: string | null;
    pop_code?: string | null;
    pop_name?: string | null;
    region_id?: string | null;
  } | null;
  device_type?: {
    id?: string | null;
    device_type_code?: string | null;
    device_type_key?: string | null;
    device_type_name?: string | null;
  } | null;
  tenant_name?: string | null;
  tenant_code?: string | null;
  tenant?: {
    id?: string | null;
    tenant_code?: string | null;
    tenant_name?: string | null;
  } | null;
  address?: string | null;
  image_attachment_id?: string | null;
  image_attachments?: Array<string | { id?: string | null; attachment_id?: string | null; name?: string | null; original_name?: string | null; file_name?: string | null }> | null;
  updated_at?: string;
  created_at?: string;
};

export type PublicQrDeviceContext = {
  id: string;
  region_id?: string | null;
  pop_id?: string | null;
  project_id?: string | null;
  device_type_key?: string | null;
  device_name?: string | null;
  region?: {
    id?: string | null;
    region_code?: string | null;
    region_name?: string | null;
  } | null;
  tenant?: {
    id?: string | null;
    tenant_code?: string | null;
    tenant_name?: string | null;
  } | null;
  project?: {
    id?: string | null;
    project_id?: string | null;
    project_code?: string | null;
    project_name?: string | null;
  } | null;
};

export type TenantItem = {
  id: string;
  tenant_code?: string | null;
  tenant_name?: string | null;
};

export type DevicePortItem = {
  id: string;
  region_id?: string | null;
  device_id?: string | null;
  port_index?: number | null;
  port_label?: string | null;
  port_type?: string | null;
  status?: string | null;
  customer_id?: string | null;
  ont_device_id?: string | null;
  notes?: string | null;
};

export type DeviceTopologySummary = {
  ports?: {
    summary?: {
      total?: number | null;
      active?: number | null;
      by_status?: Record<string, number> | null;
      assigned_customers?: number | null;
      assigned_onts?: number | null;
      used_capacity?: number | null;
      total_capacity?: number | null;
    } | null;
  } | null;
  connections?: {
    summary?: {
      total?: number | null;
      by_status?: Record<string, number> | null;
      by_type?: Record<string, number> | null;
      with_route?: number | null;
      with_cable?: number | null;
    } | null;
  } | null;
  core_management?: {
    summary?: {
      total?: number | null;
      total_cores?: number | null;
      used_cores?: number | null;
      reserved_cores?: number | null;
      by_status?: Record<string, number> | null;
    } | null;
  } | null;
  fiber_cores?: {
    summary?: {
      total?: number | null;
      used?: number | null;
      by_status?: Record<string, number> | null;
      loss_warnings?: number | null;
    } | null;
  } | null;
  readiness?: {
    has_ports?: boolean | null;
    has_connections?: boolean | null;
    has_core_summary?: boolean | null;
    has_fiber_core_inventory?: boolean | null;
  } | null;
};

export type CustomerItem = {
  id: string;
  customer_id?: string | null;
  customer_code?: string | null;
  customer_name?: string | null;
  customer_number?: string | null;
  status?: string | null;
  region_id?: string | null;
  pop_id?: string | null;
};

export type OdpTypeItem = {
  id: string;
  odp_type_code?: string | null;
  odp_type_name: string;
};

export type InstallationTypeItem = {
  id: string;
  installation_type_code?: string | null;
  installation_type_name: string;
};

export type SplitterProfileItem = {
  id: string;
  ratio_label: string;
  output_port_count?: number | null;
  is_active?: boolean | null;
};

export type UploadResult = {
  id: string;
  attachment_id: string;
  original_name: string;
  mime_type: string;
  file_category: string;
  size_bytes: number;
};

export type ValidationRecordItem = {
  id: string;
  validation_id?: string | null;
  status?: string | null;
  current_status?: string | null;
  request_status?: string | null;
  validated_at?: string | null;
  validator_user_id?: string | null;
  validator_name?: string | null;
  validator_email?: string | null;
  validator_user_code?: string | null;
  findings?: string | null;
  evidence_attachment_id?: string | null;
  evidence_attachments?: Array<string | { id?: string | null; attachment_id?: string | null; file_id?: string | null; name?: string | null; original_name?: string | null; file_name?: string | null }> | null;
  payload?: {
    field_validation_type?: string | null;
    general_validation?: Record<string, unknown> | null;
    technical_validation?: Record<string, unknown> | null;
    field_inspection?: Record<string, unknown> | null;
    field_validation?: Record<string, unknown> | null;
    port_summary?: {
      total?: number | null;
      used?: number | null;
      idle?: number | null;
      reserved?: number | null;
      down?: number | null;
    } | null;
    device_ports?: Array<Record<string, unknown>> | null;
  } | null;
  created_at?: string | null;
  updated_at?: string | null;
  submitted_by_name?: string | null;
  submitted_by_email?: string | null;
  submitted_by_user_code?: string | null;
  adminregion_actor_name?: string | null;
  adminregion_actor_email?: string | null;
  adminregion_actor_user_code?: string | null;
  adminregion_action_at?: string | null;
  superadmin_actor_name?: string | null;
  superadmin_actor_email?: string | null;
  superadmin_actor_user_code?: string | null;
  superadmin_action_at?: string | null;
};

export type ValidationRequestItem = {
  id: string;
  request_id?: string | null;
  current_status?: string | null;
  adminregion_review_note?: string | null;
  superadmin_review_note?: string | null;
  evidence_attachments?: Array<string | { id?: string | null; attachment_id?: string | null; file_id?: string | null; name?: string | null; original_name?: string | null; file_name?: string | null }> | null;
  payload_snapshot?: {
    field_validation_type?: string | null;
    general_validation?: Record<string, unknown> | null;
    technical_validation?: Record<string, unknown> | null;
    field_inspection?: Record<string, unknown> | null;
    field_validation?: Record<string, unknown> | null;
    port_summary?: {
      total?: number | null;
      used?: number | null;
      idle?: number | null;
      reserved?: number | null;
      down?: number | null;
    } | null;
    device_ports?: Array<Record<string, unknown>> | null;
  } | null;
  created_at?: string | null;
  updated_at?: string | null;
  submitted_by_name?: string | null;
  submitted_by_email?: string | null;
  submitted_by_user_code?: string | null;
  adminregion_actor_name?: string | null;
  adminregion_actor_email?: string | null;
  adminregion_actor_user_code?: string | null;
  adminregion_action_at?: string | null;
  adminregion_action_type?: string | null;
  superadmin_actor_name?: string | null;
  superadmin_actor_email?: string | null;
  superadmin_actor_user_code?: string | null;
  superadmin_action_at?: string | null;
  superadmin_action_type?: string | null;
  actor_timeline?: Array<{
    action_type?: string | null;
    actor_user_id?: string | null;
    actor_role?: string | null;
    actor_name?: string | null;
    actor_email?: string | null;
    actor_user_code?: string | null;
    before_status?: string | null;
    after_status?: string | null;
    note?: string | null;
    created_at?: string | null;
  }> | null;
};

export type ValidatorValidationHistoryItem = ValidationRequestItem & {
  entity_type?: string | null;
  entity_id: string;
  region_id?: string | null;
  submitted_by_user_id?: string | null;
  submitted_at?: string | null;
  approved_at?: string | null;
  rejected_at?: string | null;
  evidence_count?: number;
  device?: DeviceItem | null;
  pop?: {
    id?: string | null;
    pop_name?: string | null;
    pop_code?: string | null;
  } | null;
  region?: {
    id?: string | null;
    region_name?: string | null;
  } | null;
};

export type ValidatorValidationHistoryPayload = {
  summary: {
    submitted_total: number;
    pending_adminregion_total: number;
    pending_superadmin_total: number;
    rejected_total: number;
    approved_total: number;
    last_submitted_at?: string | null;
  };
  items: ValidatorValidationHistoryItem[];
  meta?: {
    total?: number;
    limit?: number;
    offset?: number;
  };
};

export type ValidationProgressPoint = {
  date?: string;
  bucket?: string;
  validated: number;
  total: number;
  rate: number;
};

export type ValidationProgressRegion = {
  region_id: string;
  region_name: string;
  total: number;
  points: ValidationProgressPoint[];
};

export type ValidationProgressPayload = {
  range: {
    month: number | null;
    year: number;
    granularity: "day" | "month";
    start_date: string;
    end_date: string;
  };
  regions: ValidationProgressRegion[];
};

function buildUrl(path: string) {
  const normalizedBase = API_BASE_URL.replace(/\/$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

async function request<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { token, headers, body, ...rest } = options;
  const mergedHeaders: Record<string, string> = {
    ...(headers as Record<string, string>),
  };

  if (!(body instanceof FormData) && !mergedHeaders["Content-Type"]) {
    mergedHeaders["Content-Type"] = "application/json";
  }

  if (token) {
    mergedHeaders.Authorization = `Bearer ${token}`;
  }

  const requestBody =
    body && !(body instanceof FormData) && typeof body !== "string"
      ? JSON.stringify(body)
      : (body as BodyInit | null | undefined);

  // Hard timeout so a hung network call can never freeze session bootstrap
  // (App.tsx loadState) — the finally block must always run. Uploads get a
  // longer budget because field photos are large and links are slow.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestBody instanceof FormData ? 120_000 : 15_000);
  try {
    const response = await fetch(buildUrl(path), {
      ...rest,
      headers: mergedHeaders,
      body: requestBody,
      signal: controller.signal,
    });

    const payload = await response.json().catch((error) => {
      if (controller.signal.aborted) throw error;
      return {};
    });
    if (!response.ok) {
      throw new ApiError(payload?.message || `Request failed with status ${response.status}`, response.status);
    }

    return payload as T;
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeList<T>(payload: ApiEnvelope<T[]>): ResourceList<T> {
  return {
    rows: Array.isArray(payload.data) ? payload.data : [],
    meta: payload.meta,
  };
}

function searchParams(params: Record<string, string | number | null | undefined>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

export const api = {
  request,

  async login(credentials: { email: string; password: string }) {
    return request<ApiEnvelope<LoginResponse>>("/auth/login", {
      method: "POST",
      body: credentials,
    });
  },

  async refreshSession(refreshToken: string) {
    return request<ApiEnvelope<SessionPayload>>("/auth/refresh", {
      method: "POST",
      body: { refresh_token: refreshToken },
    });
  },

  async getMe(token: string) {
    return request<ApiEnvelope<SyntrixUser>>("/auth/me", { token });
  },

  async logout(token: string) {
    return request<ApiEnvelope<unknown>>("/auth/logout", {
      method: "POST",
      token,
    });
  },

  async updateMe(token: string, data: { full_name?: string; avatar_attachment_id?: string | null }) {
    return request<ApiEnvelope<SyntrixUser>>("/auth/me", {
      method: "PATCH",
      token,
      body: data,
    });
  },

  async registerPushToken(token: string, data: PushTokenPayload) {
    return request<ApiEnvelope<unknown>>("/me/push-tokens", {
      method: "POST",
      token,
      body: data,
    });
  },

  async revokePushToken(token: string, pushToken: string) {
    return request<ApiEnvelope<unknown>>("/me/push-tokens/revoke", {
      method: "POST",
      token,
      body: { token: pushToken },
    });
  },

  async listNotifications(token: string, limit = 30) {
    return request<ApiEnvelope<UserNotificationList>>(`/me/notifications?limit=${limit}`, { token });
  },

  async markNotificationRead(token: string, notificationId: string) {
    return request<ApiEnvelope<unknown>>(`/me/notifications/${notificationId}/read`, {
      method: "PATCH",
      token,
    });
  },

  async markAllNotificationsRead(token: string) {
    return request<ApiEnvelope<{ affected_rows: number }>>("/me/notifications/read-all", {
      method: "PATCH",
      token,
    });
  },

  async previewAttachment(token: string, id: string) {
    const response = await fetch(buildUrl(`/attachments/${id}/preview`), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      throw new ApiError(`Preview failed with status ${response.status}`, response.status);
    }
    return response.blob();
  },

  async listRegions(token: string) {
    const payload = await request<ApiEnvelope<RegionItem[]>>("/regions?limit=100", { token });
    return normalizeList(payload);
  },

  async getValidationProgress(token: string, params: { month?: number | null; year?: number | null } = {}) {
    return request<ApiEnvelope<ValidationProgressPayload>>(
      `/dashboard/validation-progress${searchParams({
        month: params.month,
        year: params.year,
      })}`,
      { token }
    );
  },

  async listPops(token: string, params: { region_id?: string | null } = {}) {
    const payload = await request<ApiEnvelope<PopItem[]>>(
      `/pops${searchParams({ limit: 100, region_id: params.region_id })}`,
      { token }
    );
    return normalizeList(payload);
  },

  async getPop(token: string, id: string) {
    return request<ApiEnvelope<PopItem>>(`/pops/${id}`, { token });
  },

  async listOdpDevices(
    token: string,
    params: { region_id?: string | null; pop_id?: string | null; search?: string | null; limit?: number } = {}
  ) {
    const payload = await request<ApiEnvelope<DeviceItem[]>>(
      `/devices${searchParams({
        limit: params.limit || 100,
        region_id: params.region_id,
        pop_id: params.pop_id,
        device_type_key: "ODP",
        search: params.search,
      })}`,
      { token }
    );
    return normalizeList(payload);
  },

  async listDevices(
    token: string,
    params: { region_id?: string | null; pop_id?: string | null; search?: string | null; device_type_key?: string | null; limit?: number } = {}
  ) {
    const payload = await request<ApiEnvelope<DeviceItem[]>>(
      `/devices${searchParams({
        limit: params.limit || 300,
        region_id: params.region_id,
        pop_id: params.pop_id,
        device_type_key: params.device_type_key,
        search: params.search,
      })}`,
      { token }
    );
    return normalizeList(payload);
  },

  async getDevice(token: string, id: string) {
    return request<ApiEnvelope<DeviceItem>>(`/devices/${id}`, { token });
  },

  async getDeviceTopologySummary(token: string, id: string, limit = 200) {
    return request<ApiEnvelope<DeviceTopologySummary>>(
      `/topology/devices/${encodeURIComponent(id)}/summary${searchParams({ limit })}`,
      { token }
    );
  },

  async getPublicQrDeviceContext(id: string) {
    return request<ApiEnvelope<PublicQrDeviceContext>>(`/public/qr/devices/${encodeURIComponent(id)}`);
  },

  async getTenant(token: string, id: string) {
    return request<ApiEnvelope<TenantItem>>(`/tenants/${id}`, { token });
  },

  async listDevicePorts(token: string, params: { device_id: string; limit?: number }) {
    const payload = await request<ApiEnvelope<DevicePortItem[]>>(
      `/devicePorts${searchParams({ limit: params.limit || 200, device_id: params.device_id })}`,
      { token }
    );
    return normalizeList(payload);
  },

  async listValidations(token: string, params: { entity_id: string; limit?: number }) {
    const payload = await request<ApiEnvelope<ValidationRecordItem[]>>(
      `/validations${searchParams({
        page: 1,
        limit: params.limit || 5,
        entity_type: "device",
        entity_id: params.entity_id,
        validation_type: "field-audit",
      })}`,
      { token }
    );
    return normalizeList(payload);
  },

  async listValidationRequests(token: string, params: { entity_id: string; limit?: number }) {
    const payload = await request<ApiEnvelope<ValidationRequestItem[]>>(
      `/validation-requests${searchParams({
        limit: params.limit || 5,
        entity_id: params.entity_id,
      })}`,
      { token }
    );
    return normalizeList(payload);
  },

  async listMyValidationHistory(token: string, params: { page?: number; limit?: number } = {}) {
    return request<ApiEnvelope<ValidatorValidationHistoryPayload>>(
      `/validation-requests/me/history${searchParams({
        page: params.page || 1,
        limit: params.limit || 50,
      })}`,
      { token }
    );
  },

  async listCustomers(token: string, params: { region_id?: string | null; pop_id?: string | null; without_odp_port?: boolean; ids?: string[]; limit?: number } = {}) {
    const payload = await request<ApiEnvelope<CustomerItem[]>>(
      `/customers${searchParams({
        limit: params.limit || 200,
        region_id: params.region_id,
        pop_id: params.pop_id,
        without_odp_port: params.without_odp_port ? 'true' : undefined,
        ids: params.ids?.length ? params.ids.join(',') : undefined,
      })}`,
      { token }
    );
    return normalizeList(payload);
  },

  async listOntDevices(token: string, params: { region_id?: string | null; pop_id?: string | null; limit?: number } = {}) {
    const payload = await request<ApiEnvelope<DeviceItem[]>>(
      `/devices${searchParams({
        limit: params.limit || 200,
        region_id: params.region_id,
        pop_id: params.pop_id,
        device_type_key: "ONT",
      })}`,
      { token }
    );
    return normalizeList(payload);
  },

  async listOdpTypes(token: string) {
    const payload = await request<ApiEnvelope<OdpTypeItem[]>>("/odpTypes?limit=200&is_active=true", { token });
    return normalizeList(payload);
  },

  async listInstallationTypes(token: string) {
    const payload = await request<ApiEnvelope<InstallationTypeItem[]>>("/installationTypes?limit=200&is_active=true", { token });
    return normalizeList(payload);
  },

  async listSplitterProfiles(token: string) {
    const payload = await request<ApiEnvelope<SplitterProfileItem[]>>("/splitterProfiles?limit=200&is_active=true", { token });
    return normalizeList(payload);
  },

  async uploadAttachment(token: string, file: File, params: { entity_id?: string; entity_type?: string; file_category?: string }) {
    const formData = new FormData();
    formData.append("file", file);
    if (params.entity_id) formData.append("entity_id", params.entity_id);
    formData.append("entity_type", params.entity_type || "device");
    formData.append("file_category", params.file_category || "evidence");
    return request<ApiEnvelope<UploadResult>>("/attachments/upload", {
      method: "POST",
      token,
      body: formData,
    });
  },

  async submitValidation(token: string, data: Record<string, unknown>) {
    return request<ApiEnvelope<unknown>>("/validation-requests", {
      method: "POST",
      token,
      body: data,
    });
  },
};
