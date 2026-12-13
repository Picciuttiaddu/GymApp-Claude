import React, { useState } from 'react';

// This hook was incomplete, causing multiple errors across the application.
// It has now been fully implemented to correctly handle state and localStorage persistence.
function useLocalStorage<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item === null) {
        // No value in storage, use initial value
        return initialValue;
      }
      
      return JSON.parse(item);

    } catch (error) {
      console.error(`Error reading or parsing localStorage key "${key}":`, error);
      // Fallback to initial value if there's an error
      return initialValue;
    }
  });

  // This function will be returned by the hook, allowing components to update the value.
  const setValue: React.Dispatch<React.SetStateAction<T>> = (value) => {
    try {
      // Allow value to be a function so we have same API as useState
      const valueToStore =
        value instanceof Function ? value(storedValue) : value;
      
      // Save state
      setStoredValue(valueToStore);
      
      // Save to local storage
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  };

  // FIX: A function whose declared type is neither 'undefined', 'void', nor 'any' must return a value.
  return [storedValue, setValue];
}

// FIX: Module has no default export, which caused import errors in other files.
export default useLocalStorage;
