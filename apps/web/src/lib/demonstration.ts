/** Server configuration only. Never infer a demonstration from a browser URL parameter. */
export function demonstrationEnabled(): boolean {
    return process.env.IMAD_DEMO_MODE === "true";
}
