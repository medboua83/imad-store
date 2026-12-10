import { defineConfig } from "@playwright/test";
export default defineConfig({
    testDir: "tests/ui",
    timeout: 30_000,
    workers: 1,
    use: {
        baseURL: "http://127.0.0.1:3131",
        trace: "retain-on-failure",
        // Hosted runners include Chrome. Local runs keep bundled Chromium by default.
        channel: process.env.PLAYWRIGHT_CHANNEL === "chrome" ? "chrome" : undefined,
    },
    webServer: [{
        command: "node tests/ui/store-fixture.cjs",
        url: "http://127.0.0.1:4000/api/settings",
        reuseExistingServer: false,
    }, {
        command: "npm --prefix apps/web run start -- --hostname 127.0.0.1 --port 3131",
        url: "http://127.0.0.1:3131/checkout",
        reuseExistingServer: false,
        timeout: 90_000,
        env: { IMAD_DEMO_MODE: process.env.IMAD_DEMO_MODE === "true" ? "true" : "false", NEXT_PUBLIC_API_URL: "/api", NODE_ENV: "production", API_UPSTREAM_URL: "http://127.0.0.1:4000" },
    }],
});
