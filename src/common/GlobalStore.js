import React, { createContext, useContext, useEffect, useState } from 'react';
import { emitter } from 'src/utils/common';

const GlobalStoreContext = createContext({ store: {}, setValue: () => {} });

export const GlobalStoreProvider = ({ children }) => {
  const [store, setStore] = useState({});

  const setValue = (key, value) => {
    setStore(prev => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    emitter.on('UPDATE_GLOBAL_STORE', setValue);
    return () => {
      emitter.off('UPDATE_GLOBAL_STORE', setValue);
    };
  }, []);

  return <GlobalStoreContext.Provider value={{ store, setValue }}>{children}</GlobalStoreContext.Provider>;
};

export const useGlobalStore = () => {
  const ctx = useContext(GlobalStoreContext);
  // Guard against missing Provider (e.g. sidebar Mingo rendered outside Provider tree)
  if (!ctx) {
    return { store: {}, setValue: () => {} };
  }
  return ctx;
};
