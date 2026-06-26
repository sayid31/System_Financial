// =============================================================================
// src/App.tsx — Application Shell
// =============================================================================
// ARCHITECTURE DECISION: App.tsx is the shell — layout that persists across
// every page (Sidebar, global error boundaries, theme providers, etc.).
//
// In a multi-page app, this is where you'd add React Router:
//   <Routes>
//     <Route path="/" element={<Dashboard />} />
//     <Route path="/history" element={<History />} />
//   </Routes>
//
// For now, we render Dashboard directly. Adding routing later requires only
// touching THIS file — nothing else changes.
// =============================================================================

import { Sidebar } from './components/layout/Sidebar';
import { Dashboard } from './pages/Dashboard';

export default function App() {
  return (
    // Full-screen flex container. `h-screen overflow-hidden` prevents double
    // scrollbars — only the individual panels scroll, not the root.
    <div className="flex h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <Sidebar />
      <main className="flex flex-1 flex-col overflow-hidden">
        <Dashboard />
      </main>
    </div>
  );
}
