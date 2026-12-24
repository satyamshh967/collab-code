import React from 'react';
import { Link } from 'react-router-dom';

/** A score's system bracket with three parts in it. Same drawing as public/favicon.svg. */
const Brand = ({ iconOnly = false }) => (
  <Link to="/" className="brand" aria-label="CodeCollab home">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
      <path d="M8 3H3.500v18H8M11 7h10M11 12h6M11 17h8" />
    </svg>
    {!iconOnly && 'CodeCollab'}
  </Link>
);

export default Brand;
