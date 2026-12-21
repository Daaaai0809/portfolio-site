import type { SocialService } from "../../../lib/profile";
import * as styles from "../../../styles/social-links.css";
import { SocialIcon } from "./social-icons";

/** サービスの表示名 (aria-label に使う) */
const serviceNames: Record<SocialService, string> = {
  x: "X",
  github: "GitHub",
  zenn: "Zenn",
};

const join = (...classes: (string | undefined)[]) => classes.filter(Boolean).join(" ");

export type SocialIconButtonProps = {
  service: SocialService;
  href: string;
  className?: string;
};

/** SNS のアイコンボタン。新しいタブで開く。サービス名は aria-label で伝える */
export const SocialIconButton = ({ service, href, className }: SocialIconButtonProps) => (
  <a
    className={join(styles.button, className)}
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={`${serviceNames[service]} (新しいタブで開きます)`}
  >
    <SocialIcon service={service} className={styles.icon} />
  </a>
);

export type SocialLinksProps = {
  /** 表示する SNS の URL。並び順は X / GitHub / Zenn で固定 */
  links: Readonly<Record<SocialService, string>>;
  className?: string;
};

const order: SocialService[] = ["x", "github", "zenn"];

/** SNS のアイコンボタンを横に並べる */
export const SocialLinks = ({ links, className }: SocialLinksProps) => (
  <ul className={join(styles.list, className)} aria-label="SNS">
    {order.map((service) => (
      <li key={service}>
        <SocialIconButton service={service} href={links[service]} />
      </li>
    ))}
  </ul>
);
