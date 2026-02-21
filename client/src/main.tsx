import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Load Google Maps API
const loadGoogleMapsAPI = () => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    console.warn('Google Maps API key not found');
    return;
  }

  const script = document.createElement('script');
  script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&language=en`;
  script.async = true;
  script.defer = true;
  document.head.appendChild(script);
};

loadGoogleMapsAPI();

createRoot(document.getElementById("root")!).render(<App />);
