import { MarkdownStyles } from "@portfolio/markdown/component";
import { jsxRenderer } from "hono/jsx-renderer";
import { Link, Script } from "honox/server";

export default jsxRenderer(({ children }) => {
  return (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" href="/favicon.ico" />
        <Link href="/app/style.css" rel="stylesheet" />
        <MarkdownStyles entry="/app/markdown.ts" />
        <Script src="/app/client.ts" async />
      </head>
      <body class="bg-background text-foreground">{children}</body>
    </html>
  );
});
