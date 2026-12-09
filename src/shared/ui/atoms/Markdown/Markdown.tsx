import type { ComponentProps } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn, externalHref } from "@/shared/lib";

export type MarkdownProps = Omit<ComponentProps<"div">, "children"> & {
  /** Markdown source. Raw HTML in it is not rendered. */
  text: string;
  /** Opens a web or mail link outside the app; without it such links show as plain text. */
  onOpenLink?: (href: string) => void;
};

function components(onOpenLink: ((href: string) => void) | undefined): Components {
  return {
    a: ({ href, children }) => {
      const target = externalHref(href);
      if (target === null || onOpenLink === undefined) return <span className="font-medium">{children}</span>;
      return (
        <a
          href={target}
          className="font-medium text-primary underline underline-offset-2 hover:no-underline"
          onClick={(event) => {
            // The webview must never navigate away from the app.
            event.preventDefault();
            onOpenLink(target);
          }}
        >
          {children}
        </a>
      );
    },
    // Remote images are not loaded; their description stands in for them.
    img: ({ alt }) => (alt ? <span className="text-muted-foreground italic">[{alt}]</span> : null),
  };
}

/**
 * Renders Markdown (CommonMark + GitHub tables, task lists, strikethrough) as compact text for message bubbles
 * and panels. Inherits the surrounding font size and color.
 */
export function Markdown({ text, onOpenLink, className, ...props }: MarkdownProps) {
  return (
    <div
      data-slot="markdown"
      className={cn(
        "min-w-0 leading-relaxed break-words",
        "[&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
        "[&_p]:my-2 [&_ul]:my-2 [&_ol]:my-2 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_li]:my-0.5",
        "[&_li>ul]:my-0.5 [&_li>ol]:my-0.5 [&_.contains-task-list]:list-none [&_.contains-task-list]:pl-1",
        "[&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-base [&_h1]:font-semibold",
        "[&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold",
        "[&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:font-semibold [&_h4]:mt-3 [&_h4]:mb-1 [&_h4]:font-semibold",
        "[&_strong]:font-semibold [&_hr]:my-3 [&_hr]:border-border",
        "[&_blockquote]:my-2 [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
        "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.9em]",
        "[&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:text-xs",
        "[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-[1em]",
        "[&_table]:my-2 [&_table]:block [&_table]:overflow-x-auto [&_table]:border-collapse",
        "[&_th]:border [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:font-semibold",
        "[&_td]:border [&_td]:px-2 [&_td]:py-1",
        className,
      )}
      {...props}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components(onOpenLink)} skipHtml>
        {text}
      </ReactMarkdown>
    </div>
  );
}
