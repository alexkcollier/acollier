import { lexer, type Token, type Tokens } from 'marked';
import { Fragment, useMemo, type ReactNode } from 'react';
import {
  resolveReference,
  settleMarkdown,
  type SiteMap,
} from '../lib/references';

interface Props {
  markdown: string;
  site: SiteMap;
  /** Still arriving, so its last line may be half-written. */
  isPartial: boolean;
}

/**
 * A reply's Markdown as elements. Built from the parser's tokens rather than
 * as HTML, so nothing in a reply can inject markup: HTML shows as the text it
 * is, and a link only exists if the site knows where it goes.
 */
export default function ReplyText({ markdown, site, isPartial }: Props) {
  const tokens = useMemo(
    () => lexer(isPartial ? settleMarkdown(markdown) : markdown),
    [markdown, isPartial],
  );

  return <div className="reply-text">{renderAll(tokens, site)}</div>;
}

const renderAll = (tokens: Token[] | undefined, site: SiteMap): ReactNode =>
  tokens?.map((token, index) => (
    <Fragment key={index}>{render(token, site)}</Fragment>
  ));

function renderList({ ordered, start, items }: Tokens.List, site: SiteMap) {
  const children = items.map((item, index) => (
    <li key={index}>{renderAll(item.tokens, site)}</li>
  ));

  return ordered ? <ol start={start || 1}>{children}</ol> : <ul>{children}</ul>;
}

function renderLink({ href, tokens }: Tokens.Link, site: SiteMap) {
  const text = renderAll(tokens, site);
  const reference = resolveReference(href, site);

  return reference ? <a href={reference.href}>{text}</a> : text;
}

function render(token: Token, site: SiteMap): ReactNode {
  switch (token.type) {
    case 'space':
    case 'def':
      return null;
    case 'paragraph':
      return <p>{renderAll(token.tokens, site)}</p>;
    // The panel is too small for headings to have levels.
    case 'heading':
      return (
        <p>
          <strong>{renderAll(token.tokens, site)}</strong>
        </p>
      );
    case 'list':
      return renderList(token as Tokens.List, site);
    case 'blockquote':
      return <blockquote>{renderAll(token.tokens, site)}</blockquote>;
    case 'hr':
      return <hr />;
    case 'code':
      return (
        <pre>
          <code>{token.text}</code>
        </pre>
      );
    case 'codespan':
      return <code>{token.text}</code>;
    case 'strong':
      return <strong>{renderAll(token.tokens, site)}</strong>;
    case 'em':
      return <em>{renderAll(token.tokens, site)}</em>;
    case 'del':
      return <del>{renderAll(token.tokens, site)}</del>;
    case 'br':
      return <br />;
    case 'link':
      return renderLink(token as Tokens.Link, site);
    case 'text':
    case 'escape':
    case 'image':
      return 'tokens' in token && token.type === 'text' && token.tokens
        ? renderAll(token.tokens, site)
        : token.text;
    // HTML, tables and anything else: as written.
    default:
      return token.raw;
  }
}
