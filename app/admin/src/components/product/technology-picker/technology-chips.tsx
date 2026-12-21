import type { ProductTechnologyResponse } from "../../../controller/product/schema";
import * as styles from "../../../styles/products.css";
import type { ChipItem } from "../../shared/chip-picker/chip-picker";

/** 使用技術のアイコン (装飾。名前を併記するため代替テキストは空にする) */
export const TechnologyIcon = ({ src }: { src: string }) => (
  <img className={styles.technologyIcon} src={src} alt="" loading="lazy" />
);

/** 使用技術をアイコン付きのチップの項目にする */
export const toChipItems = (technologies: readonly ProductTechnologyResponse[]): ChipItem[] =>
  technologies.map(({ id, name, iconUrl }) => ({
    id,
    name,
    icon: <TechnologyIcon src={iconUrl} />,
  }));
