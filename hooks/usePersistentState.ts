import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// useState that loads from / saves to AsyncStorage. `merge` lets callers fill in fields added since the data was saved.
export function usePersistentState<T>(key: string, initial: () => T, merge: (saved: any) => T = s => s) {
    const [value, setValue] = useState<T>(initial);
    const loaded = useRef(false);

    useEffect(() => {
        AsyncStorage.getItem(key)
            .then(raw => {
                if (raw == null) return;
                try { setValue(merge(JSON.parse(raw))); }
                // Unreadable data: keep a copy before the first change saves the defaults over it.
                catch { return AsyncStorage.setItem(`${key}:backup`, raw); }
            })
            .catch(() => {}) // unavailable storage: keep defaults
            .finally(() => { loaded.current = true; });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    useEffect(() => {
        // Don't overwrite saved data with defaults before it has been read.
        if (loaded.current) AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
    }, [key, value]);

    return [value, setValue] as const;
}
