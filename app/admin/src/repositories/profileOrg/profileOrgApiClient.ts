import type { Result } from "@portfolio/schema";
import type { ProfileOrgRequest, ProfileOrgResponse } from "../../controller/profileOrg/schema";
import { requestJson } from "../request";

/** 管理画面 (ブラウザ) から呼び出す現在の所属の操作 */
export interface IProfileOrgApiClient {
  update(input: ProfileOrgRequest): Promise<Result<ProfileOrgResponse>>;
}

/** admin の API ルート (/api/profile-org) を呼ぶ */
export class ProfileOrgApiClient implements IProfileOrgApiClient {
  update(input: ProfileOrgRequest): Promise<Result<ProfileOrgResponse>> {
    return requestJson("/api/profile-org", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });
  }
}
