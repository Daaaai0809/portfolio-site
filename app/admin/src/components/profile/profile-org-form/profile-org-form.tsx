import { PROFILE_ORG_MAX_LENGTH, type FieldErrors } from "@portfolio/schema";
import { Button, TextField, Toaster, toast } from "@portfolio/ui/components";
import { type FormEvent, useState } from "react";
import * as styles from "../../../styles/home.css";
import type { ProfileOrgResponse } from "../../../controller/profileOrg/schema";
import {
  type IProfileOrgApiClient,
  ProfileOrgApiClient,
} from "../../../repositories/profileOrg/profileOrgApiClient";

export type ProfileOrgFormProps = {
  /** 現在の所属 (ページの表示時に取得したもの) */
  initialProfileOrg: ProfileOrgResponse;
  /** 保存先。省略時は admin の API ルート (Storybook ではモックを渡す) */
  api?: IProfileOrgApiClient;
};

/** 保存先の既定 (admin の API ルート) */
const defaultApi: IProfileOrgApiClient = new ProfileOrgApiClient();

/**
 * 現在の所属の編集 (admin の Home)
 *
 * - 公開サイトの Home の About に表示する所属を 1 件だけ持つ
 * - 空で保存すると、公開サイトには何も表示しない
 * - 保存の結果はトーストで知らせ、入力の誤りは欄の下に表示する
 * NOTE: ブラウザ上で状態を持つため、ページ (pages/index.tsx) は island ではなく通常のページ (全体をハイドレーション) にする
 */
export const ProfileOrgForm = ({ initialProfileOrg, api = defaultApi }: ProfileOrgFormProps) => {
  const [currentOrg, setCurrentOrg] = useState(initialProfileOrg.currentOrg);
  const [saved, setSaved] = useState(initialProfileOrg.currentOrg);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setErrors({});
    try {
      const result = await api.update({ currentOrg });
      if (!result.ok) {
        const fieldErrors = result.error.fieldErrors ?? {};
        setErrors(fieldErrors);
        if (!fieldErrors.currentOrg) toast.danger(`保存できませんでした: ${result.error.message}`);
        return;
      }
      setCurrentOrg(result.data.currentOrg);
      setSaved(result.data.currentOrg);
      toast.success(
        result.data.currentOrg === ""
          ? "所属を空にしました (公開サイトには表示しません)"
          : "所属を保存しました",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <TextField
        name="currentOrg"
        label="現在の所属"
        description="公開サイトの Home の About に表示します。空にすると表示しません"
        value={currentOrg}
        onChange={(event) => setCurrentOrg(event.target.value)}
        maxLength={PROFILE_ORG_MAX_LENGTH}
        errors={errors}
        disabled={pending}
      />
      <div className={styles.formActions}>
        <Button
          variant="secondary"
          onClick={() => {
            setCurrentOrg(saved);
            setErrors({});
          }}
          disabled={pending || currentOrg === saved}
        >
          元に戻す
        </Button>
        <Button type="submit" loading={pending} disabled={currentOrg === saved}>
          保存
        </Button>
      </div>
      <Toaster />
    </form>
  );
};
