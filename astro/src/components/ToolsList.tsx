import './ToolsList.css';

interface Tool {
  name: string;
  img: string;
  href: string;
}

interface Props {
  tools: Tool[];
}

export default function ToolsList({ tools }: Props) {
  return (
    <ul className="tool-list list-bare">
      {tools.map(({ href, img, name }) => (
        <li
          key={name}
          className="tool-list__item"
        >
          <a
            href={href}
            target="_blank"
            rel="nofollow"
            className="tool-list__link"
          >
            <img
              src={img}
              alt={name}
              title={name}
              className="tool-list__image"
            />

            <span className="tool-list__link-text font-mono">{name}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
