import { BUSINESS_TYPES, type BusinessType } from "@/lib/domain";

export const BUSINESS_SELECTION_KEY = "punch_business_type";

export function parseBusinessType(value: unknown): BusinessType | undefined {
  return BUSINESS_TYPES.find((item) => item.value === value)?.value;
}

export function resolveBusinessType(queryValue: unknown, savedValue: unknown): BusinessType {
  return parseBusinessType(queryValue) ?? parseBusinessType(savedValue) ?? "shop";
}