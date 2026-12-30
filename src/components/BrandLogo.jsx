import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Official BiteBliss cupcake logo component.
 * Uses the single canonical logo asset at /images/bitebliss-logo.jpg everywhere
 * (navbar, homepage, login pages, admin dashboard, footer, favicon).
 * Replace public/images/bitebliss-logo.jpg with your provided logo file to update the entire site.
 */
export function BrandLogo({ to = '/', size = 'md', showTagline = false, light = false }) {
  const sizes = {
    sm: { img: 'h-9 w-9', title: 'text-lg', tag: 'text-[10px]' },
    md: { img: 'h-11 w-11', title: 'text-xl', tag: 'text-[10px]' },
    lg: { img: 'h-16 w-16', title: 'text-3xl', tag: 'text-xs' },
    xl: { img: 'h-20 w-20', title: 'text-4xl', tag: 'text-xs' },
  };
  const s = sizes[size] || sizes.md;

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none group">
      <img
        src="/images/bitebliss-logo.jpg"
        alt="BiteBliss Cupcake Logo"
        className={`${s.img} rounded-full object-cover ring-2 ring-[#F8D7E5] shadow-sm bg-white transition-transform duration-300 group-hover:scale-105`}
      />
      <span className="flex flex-col leading-tight">
        <span
          className={`font-display font-bold tracking-tight ${s.title} ${
            light ? 'text-white' : 'text-[#4B2925]'
          }`}
        >
          Bite<span className={light ? 'text-[#F8D7E5]' : 'text-[#C96F8E]'}>Bliss</span>
        </span>
        {showTagline && (
          <span
            className={`${s.tag} font-medium tracking-wider uppercase ${
              light ? 'text-[#FCE8EF]/85' : 'text-[#8B5E58]'
            }`}
          >
            A Little Bite, A Lot of Bliss!
          </span>
        )}
      </span>
    </span>
  );

  if (!to) return content;
  return (
    <Link to={to} aria-label="BiteBliss Home" className="inline-flex items-center">
      {content}
    </Link>
  );
}
