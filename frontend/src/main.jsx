import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';

// Import global design variables, resets, and Tailwind utility directives
import './styles/globals.css';

/**
 * Main Application Bootstrap
 * Attaches the React virtual DOM tree to the '#root' element in index.html.
 * Wraps the application inside React.StrictMode and React Router's BrowserRouter.
 */
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* Enables HTML5 pushState routing across all child components */}
    <BrowserRouter>
      {/* Root component holding Providers and route declarations */}
      <App />
    </BrowserRouter>
  </React.StrictMode>
);