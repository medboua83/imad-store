/** Cache misses share a promise. Bound both sharp workers and names awaiting a worker. */
export function previewQueue<T>(generate: (name: string) => Promise<T>) {
    const pending = new Map<string, Promise<T>>();
    const waiting: Array<() => void> = [];
    let running = 0;
    return (name: string): Promise<T> | undefined => {
        const existing = pending.get(name);
        if (existing) return existing;
        if (pending.size >= 16) return;
        const job = new Promise<void>(resolve => {
            if (running < 2) {
                running++;
                resolve();
            } else waiting.push(resolve);
        }).then(() => generate(name)).finally(() => {
            pending.delete(name);
            const next = waiting.shift();
            if (next) next();
            else running--;
        });
        pending.set(name, job);
        return job;
    };
}
