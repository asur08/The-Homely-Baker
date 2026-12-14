'use client';

import { createContext, useContext, type MouseEvent, type ReactNode } from 'react';
import Link, { type LinkProps } from 'next/link';

export interface PageTransitionContextValue {
  navigate: (href: string) => void;
}

export const PageTransitionContext = createContext<PageTransitionContextValue | null>(null);

export interface TransitionLinkProps extends Omit<LinkProps, 'href'> {
  href: string;
  children: ReactNode;
  className?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

/**
 * GSAP-free Link that hooks into PageTransitionContext when mounted inside PageTransitionProvider
 * and degrades to plain Next.js Link inside LiteShell.
 */
export function TransitionLink({
  href,
  children,
  className,
  onClick,
  ...rest
}: TransitionLinkProps) {
  const ctx = useContext(PageTransitionContext);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      !ctx ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      !href.startsWith('/')
    ) {
      return;
    }
    event.preventDefault();
    ctx.navigate(href);
  };

  return (
    <Link href={href} onClick={handleClick} className={className} {...rest}>
      {children}
    </Link>
  );
}
