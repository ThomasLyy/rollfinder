import { useEffect, useRef, useState } from 'react';

// "Tap again to confirm": the first press arms it for 3 s, a second press within that time runs the action.
export function useConfirm(action: () => void) {
    const [armed, setArmed] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);

    const press = () => {
        clearTimeout(timer.current);
        if (!armed) {
            setArmed(true);
            timer.current = setTimeout(() => setArmed(false), 3000);
            return;
        }
        setArmed(false);
        action();
    };
    return [armed, press] as const;
}
