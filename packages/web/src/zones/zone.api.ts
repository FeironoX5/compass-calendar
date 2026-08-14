import { type ZoneId } from "@core/types/domain-primitives";
import {
  type CreateZoneInput,
  type ReplaceZoneInput,
  type Zone,
  type ZoneListQuery,
  ZoneListResponseSchema,
  ZoneResponseSchema,
} from "@core/types/zone.contracts";
import { BaseApi } from "@web/api/base/base.api";

const queryString = ({ start, end }: ZoneListQuery) => {
  const params = new URLSearchParams({ start, end });
  return params.toString();
};

export const ZoneApi = {
  async listAll(): Promise<Zone[]> {
    const response = await BaseApi.get<unknown>("/zone");
    return ZoneListResponseSchema.parse(response.data).zones;
  },
  async list(query: ZoneListQuery): Promise<Zone[]> {
    const response = await BaseApi.get<unknown>(`/zone?${queryString(query)}`);
    return ZoneListResponseSchema.parse(response.data).zones;
  },
  async create(input: CreateZoneInput): Promise<Zone> {
    const response = await BaseApi.post<unknown>("/zone", input);
    return ZoneResponseSchema.parse(response.data).zone;
  },
  async replace(id: ZoneId, input: ReplaceZoneInput): Promise<Zone> {
    const response = await BaseApi.put<unknown>(`/zone/${id}`, input);
    return ZoneResponseSchema.parse(response.data).zone;
  },
  async delete(id: ZoneId): Promise<void> {
    await BaseApi.delete<void>(`/zone/${id}`);
  },
};
