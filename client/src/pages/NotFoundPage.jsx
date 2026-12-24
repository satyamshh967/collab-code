import React from 'react';
import { Link } from 'react-router-dom';
import Brand from '../components/Layout/Brand';

const NotFoundPage = () => (
  <main className="center-screen">
    <Brand />
    <h1>Page not found</h1>
    <p className="muted">Check the link, or start from the home page.</p>
    <Link to="/" className="btn primary">Go to home page</Link>
  </main>
);

export default NotFoundPage;
