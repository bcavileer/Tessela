import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Service Worker disabled - actively unregister and clear caches
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      // Unregister any existing service workers
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        await registration.unregister();
      }
      
      // Clear all caches
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
      );
      
      console.log('Tessella: Service workers unregistered and caches cleared');
    } catch (error) {
      console.log('Tessella: Service Worker cleanup failed:', error);
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);
