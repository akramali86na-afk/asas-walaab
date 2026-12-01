// بديل محلي لمكتبة @instinct/files عند التشغيل خارج المنصة: يحفظ البيانات في localStorage
import React, { useEffect, useState } from 'react';
export const FileRouter = ({ children }: { children: React.ReactNode }) => <>{children}</>;
export function useLocalState<T>(key: string, initial: T): [T, (v: T) => void, { ready: boolean }] {
    const [v, setV] = useState<T>(() => { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) as T : initial; } catch { return initial; } });
    const [ready, setReady] = useState(false);
    useEffect(() => setReady(true), []);
    const set = (n: T) => { setV(n); try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* */ } };
    return [v, set, { ready }];
}
