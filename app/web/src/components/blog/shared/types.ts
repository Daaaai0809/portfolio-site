/** 一覧・記事で表示するタグ */
export type BlogTagItem = {
  id: string;
  name: string;
};

/** 一覧に並べる記事 (シリアライズできる値だけにする。日時は ISO 8601) */
export type BlogListItem = {
  id: string;
  title: string;
  /** 投稿日 (公開済みのため必ずある想定だが、型は null を許す) */
  publishedAt: string | null;
  updatedAt: string;
  views: number;
  tags: readonly BlogTagItem[];
};
