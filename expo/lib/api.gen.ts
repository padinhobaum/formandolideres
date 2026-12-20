// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface GetClimateOutput {
  weekStart: string;
  blocked: ("admin" | "no_class" | "__unknown__") | null;
  current: {
    id: string;
    weekStart: string;
    moodScore: number;
    comment: string | null;
    createdAt: string;
  } | null;
  history: {
    id: string;
    weekStart: string;
    moodScore: number;
    comment: string | null;
    createdAt: string;
  }[];
}
export function getClimate(): Promise<GetClimateOutput> {
  return api.get<GetClimateOutput>(`/api/public/climate`).then((data) => _knownEnums(data, {"props":{"blocked":{"anyOf":{"string":{"enum":["admin","no_class"]}}}}}) as GetClimateOutput);
}

export interface GetLinksOutput {
  resetPasswordUrl: string;
  privacyUrl: string;
  termsUrl: string;
}
export function getLinks(): Promise<GetLinksOutput> {
  return api.get<GetLinksOutput>(`/api/public/links`);
}

export interface GetMeOutput {
  fullName: string;
  className: string | null;
  avatarUrl: string | null;
  isAdmin: boolean;
  hasReleasedResults: boolean;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface SubmitClimateInput {
  moodScore: number;
  comment?: string;
}
export interface SubmitClimateOutput {
  id: string;
  weekStart: string;
  moodScore: number;
  comment: string | null;
  createdAt: string;
}
export function submitClimate(input: SubmitClimateInput): Promise<SubmitClimateOutput> {
  return api.post<SubmitClimateOutput>(`/api/public/climate`, input);
}
