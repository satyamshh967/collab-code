import React, { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SocketProvider } from './context/SocketContext';
import { RoomProvider } from './context/RoomContext';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';

// The workspace pulls in Monaco, Yjs and the editor tooling; load it only
// when a room is opened so the landing page stays fast.
const RoomPage = lazy(() => import('./pages/RoomPage'));

const PageLoader = () => (
  <div className="center-screen muted"><span className="spinner" />Opening the room...</div>
);

function App() {
  return (
    <SocketProvider>
      <RoomProvider>
        <div className="app-container">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/room/:roomId" element={<RoomPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </div>
        <Toaster
          position="bottom-center"
          containerStyle={{ bottom: 40 }}
          toastOptions={{
            duration: 3000,
            style: { background: 'var(--page)', color: 'var(--ink)', border: '1px solid var(--line)', boxShadow: 'var(--shadow)' }
          }}
        />
      </RoomProvider>
    </SocketProvider>
  );
}

export default App;
