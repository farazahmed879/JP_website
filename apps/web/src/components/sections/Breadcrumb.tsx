import Link from "next/link";
import { spaced } from "@/lib/spaced";

type Crumb = { label: string; href: string; bold?: boolean; active?: boolean };

/**
 * Breadcrumb list as the theme marks it up: a home icon, then the trail. The live site linked the
 * current page to "javascript:;"; here it links to itself, which looks and behaves the same.
 */
export function Breadcrumb({ items, dark }: { items: Crumb[]; dark?: boolean }) {
  return (
    <ul>
      <li>
        <Link href="/" aria-label="Home">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny icon, CSS-sized */}
          <img
            src={
              dark
                ? "/assets/images/breadcum-home-icon-black.png"
                : "/assets/images/breadcum-home-icon.png"
            }
            alt=""
          />
        </Link>
      </li>
      {spaced(
        items.map((item, i) => (
          <li key={i} className={item.active ? "active" : undefined}>
            <Link href={item.href} aria-current={i === items.length - 1 ? "page" : undefined}>
              {item.bold ? <b>{item.label}</b> : item.label}
            </Link>
          </li>
        )),
      )}
    </ul>
  );
}
