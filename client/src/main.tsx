import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Register Service Worker for PWA functionality with forced update
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      // Clear all caches first
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
      );
      console.log('Tessella: Cleared all caches');
      
      // Register service worker with immediate activation
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Tessella: Service Worker registered successfully');
      
      // Force immediate update
      await registration.update();
    } catch (error) {
      console.log('Tessella: Service Worker registration failed:', error);
    }
  });
}

createRoot(document.getElementById("root")!).render(<App />);
