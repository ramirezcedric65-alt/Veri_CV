'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type { ValidationRecord } from '@/types/validation';

const STORAGE_KEY = 'vericv-validaciones';

export function useValidations() {
  const [validations, setValidations] = useState<ValidationRecord[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as ValidationRecord[];
        setValidations(parsed);
      }
    } catch (error) {
      console.error('No se pudieron recuperar las validaciones guardadas', error);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') return;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(validations));
    } catch (error) {
      console.error('No se pudieron guardar las validaciones en localStorage', error);
    }
  }, [isHydrated, validations]);

  const addValidation = useCallback((entry: ValidationRecord) => {
    setValidations((current) => [entry, ...current]);
  }, []);

  const hasDuplicate = useCallback(
    (message: string, address?: string | null) => {
      if (!address) return false;
      const normalizedMessage = message.trim().toLowerCase();
      const target = address.toLowerCase();

      return validations.some(
        (validation) =>
          validation.message.trim().toLowerCase() === normalizedMessage &&
          validation.address.toLowerCase() === target,
      );
    },
    [validations],
  );

  const orderedValidations = useMemo(
    () => [...validations].sort((a, b) => b.timestamp - a.timestamp),
    [validations],
  );

  return {
    validations: orderedValidations,
    addValidation,
    hasDuplicate,
    isHydrated,
  };
}


