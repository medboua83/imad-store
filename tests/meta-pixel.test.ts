import { test } from "node:test";
import assert from "node:assert/strict";
import {
    configurePixel, registerMetaProduct, metaOrderConsent,
    choosePixelConsent,
    metaPage,
    metaAddToCart,
    metaPurchase,
    purchaseUsdValue,
} from "../apps/web/src/lib/meta-pixel";
import { chooseCampaignConsent } from "../apps/web/src/lib/campaign-attribution";
test("Pixel requires opt-in, preserves refusals, excludes tests/admin and deduplicates orders", () => {
    const storage = new Map<string, string>(),
        calls: unknown[][] = [],
        scripts: unknown[] = [];
    const location = {
        protocol: "https:",
        hostname: "shop.example.invalid",
        pathname: "/",
        search: "",
    };
    Object.defineProperty(globalThis, "window", { configurable: true, value: { location } });
    Object.defineProperty(globalThis, "navigator", {
        configurable: true,
        value: { doNotTrack: "0" },
    });
    const store = {
        getItem: (k: string) => storage.get(k) || null,
        removeItem: (k: string) => storage.delete(k),
        setItem: (k: string, v: string) => storage.set(k, v),
    };
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: store });
    Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: store });
    Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: {
            createElement: () => ({}),
            head: { appendChild: (s: unknown) => {
                assert.equal(window.fbq?.disablePushState, true, "disable SDK history tracking before its script runs");
                scripts.push(s);
            } },
        },
    });
    configurePixel(false, "123456789");
    metaPage("/");
    assert.equal(scripts.length, 0);
    configurePixel(true, "123456789", 10);
    choosePixelConsent(false);
    metaPage("/");
    assert.equal(scripts.length, 0);
    storage.delete("imad-meta-consent:123456789");
    metaPage("/");
    assert.equal(scripts.length, 0);
    chooseCampaignConsent(true);
    choosePixelConsent(true);
    assert.equal(metaOrderConsent(), undefined);
    choosePixelConsent(true, true);
    assert.equal(metaOrderConsent()?.pixelId, "123456789");
    location.search = "?stats_test=1";
    metaPage("/");
    assert.equal(scripts.length, 0);
    location.search = "";
    location.pathname = "/admin";
    metaPage("/");
    assert.equal(scripts.length, 0);
    for(const path of ["/meta-review","/data-deletion","/privacy/media-buyer"]) {
      location.pathname = path;
      metaPage(path);
      assert.equal(scripts.length, 0, "review and privacy help never load the real Pixel");
    }
    location.pathname = "/";
    storage.set("imad:admin:profile", JSON.stringify({id:"fixture"}));
    metaPage("/");
    assert.equal(scripts.length, 0, "cookie-session administrators stay excluded on the storefront");
    storage.delete("imad:admin:profile");
    metaPage("/");
    assert.equal(scripts.length, 1);
    assert.equal(storage.get("imad-meta-consent:123456789"), "granted");
    const pixel = window.fbq!;
    calls.push(...pixel.queue);
    pixel.callMethod = (...args) => {
        calls.push(args);
    };
    metaPage("/");
    location.pathname = "/products/test-shoe";
    metaPage(location.pathname);
    const product = {slug:"test-shoe", name:"Test", price:155};
    registerMetaProduct(product);
    registerMetaProduct(product);
    assert.deepEqual(calls.find(c=>c[2]==="ViewContent")?.[3], {
        content_ids:["test-shoe"], content_type:"product", content_name:"Test", value:15.5, currency:"USD"
    });
    location.pathname = "/checkout";
    metaPage("/checkout");
    metaAddToCart("test-shoe", 2, 200);
    metaAddToCart("test-shoe", 0, 0);
    metaAddToCart("invalid?email=private", 1, 100);
    assert.deepEqual(calls.filter((c) => c[2] === "AddToCart"), [
        ["trackSingle", "123456789", "AddToCart", {
            content_type: "product", contents: [{ id: "test-shoe", quantity: 2, item_price: 10 }],
            currency: "USD", value: 20,
        }],
    ]);
    metaPurchase("order-one", 130);
    metaPurchase("order-one", 130);
    assert.equal(calls.filter((c) => c[2] === "Purchase").length, 1);
    assert.deepEqual(calls.find((c) => c[2] === "Purchase")?.slice(3), [
        { currency: "USD", value: 13 }, { eventID: "order-order-one" }
    ]);
    storage.set("imad-meta-purchase:123456789:previous-order", "1");
    metaPurchase("previous-order", 130);
    assert.equal(calls.filter((c) => c[2] === "Purchase").length, 1);
    assert.equal(calls.filter((c) => c[2] === "PageView").length, 3);
    assert.equal(calls.filter((c) => c[2] === "ViewContent").length, 1);
    choosePixelConsent(false);
    assert.equal(metaOrderConsent(), undefined);
    metaAddToCart("test-shoe", 1, 100);
    assert.equal(calls.filter((c) => c[2] === "AddToCart").length, 1);
    metaPurchase("order-two", 130);
    assert.equal(calls.filter((c) => c[2] === "Purchase").length, 1);
    configurePixel(false, "123456789");
    choosePixelConsent(true);
    metaPage("/shop");
    assert.equal(scripts.length, 1);
    configurePixel(true, "123456789");
    pixel.callMethod = () => {
        throw new Error("Blocked advertising SDK");
    };
    assert.doesNotThrow(() => metaPage("/shop"));
    assert.doesNotThrow(() => metaAddToCart("test-shoe", 1, 100));
});
test("Purchase converts MAD to USD without inventing a missing rate", () => {
    assert.equal(purchaseUsdValue(230, 10), 23);
    assert.equal(purchaseUsdValue(230, 9.78), 23.52);
    for (const rate of [null, undefined, 0, -1, Infinity, NaN]) {
        assert.equal(purchaseUsdValue(230, rate), null);
    }
    assert.equal(purchaseUsdValue(-1, 10), null);
    assert.equal(purchaseUsdValue(Infinity, 10), null);
});
