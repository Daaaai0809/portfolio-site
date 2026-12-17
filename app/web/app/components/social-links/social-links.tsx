import type { SocialService } from "../../lib/profile";
import { SocialIcon } from "./social-icons";
import * as styles from "./social-links.css";

/** サービスの表示名 (aria-label に使う) */
const serviceNames: Record<SocialService, string> = {
  x: "X",
  github: "GitHub",
  zenn: "Zenn",
};

export type SocialIconButtonProps = {
  service: SocialService;
  href: string;
  class?: string;
};

/** SNS のアイコンボタン。新しいタブで開く。サービス名は aria-label で伝える */
export const SocialIconButton = ({ service, href, class: className }: SocialIconButtonProps) => (
  <a
    class={[styles.button, className].filter(Boolean).join(" ")}
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={`${serviceNames[service]} (新しいタブで開きます)`}
  >
    <SocialIcon service={service} class={styles.icon} />
  </a>
);

export type SocialLinksProps = {
  /** 表示する SNS の URL。並び順は X / GitHub / Zenn で固定 */
  links: Record<SocialService, string>;
  class?: string;
};

const order: SocialService[] = ["x", "github", "zenn"];

/** SNS のアイコンボタンを横に並べる */
export const SocialLinks = ({ links, class: className }: SocialLinksProps) => (
  <ul class={[styles.list, className].filter(Boolean).join(" ")} aria-label="SNS">
    {order.map((service) => (
      <li>
        <SocialIconButton service={service} href={links[service]} />
      </li>
    ))}
  </ul>
);
