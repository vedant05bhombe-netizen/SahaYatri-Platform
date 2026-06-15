import { createContext, useContext, useState } from 'react';

const VoiceResultsContext = createContext(null);

/**
 * Holds results produced by voice commands (e.g. "search route from X to Y",
 * "show arrivals at Central", "show safe stops") so that the page the user
 * gets navigated to can pick them up and display them immediately.
 */
export function VoiceResultsProvider({ children }) {
  const [routeResult, setRouteResult] = useState(null);       // { results, source, destination }
  const [arrivalsResult, setArrivalsResult] = useState(null); // { arrivals, station }
  const [safeStopsResult, setSafeStopsResult] = useState(null); // stops[]

  return (
    <VoiceResultsContext.Provider
      value={{
        routeResult, setRouteResult,
        arrivalsResult, setArrivalsResult,
        safeStopsResult, setSafeStopsResult,
      }}
    >
      {children}
    </VoiceResultsContext.Provider>
  );
}

export const useVoiceResults = () => useContext(VoiceResultsContext);
