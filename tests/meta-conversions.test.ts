import { test } from "node:test";
import assert from "node:assert/strict";
import type { Request } from "express";
import { metaPurchaseId, metaServerNotice } from "@imad-store/shared";
import { metaServerEnabled, sendMetaPurchase } from "../backend/src/lib/meta-conversions";
import { adminCookieNames } from "../backend/src/lib/admin-cookies";

test("Committed purchase uses Pixel ID and value, filters personal data and requires separate consent", async () => {
    const origin = "https://shop.example.invalid";
    const now = Date.now();
    const settings = {metaPixelId:"123456789", metaPixelEnabled:true, metaPixelMadPerUsd:10};
    const receipt = {id:"test-receipt", createdAt:new Date(now), totalAmount:230, customerPhone:"private", notes:"private"};
    const consent = {at:now, version:metaServerNotice, pixelId:settings.metaPixelId, path:"/checkout"};
    const headers: Record<string,string> = {
        origin, "sec-fetch-site":"same-origin", "user-agent":"Test-UA",
        cookie:"_fbp=fb.1.1700000000000.12345; session=private; _fbc=fb.1.1700000000000.abcdefgh"
    };
    const request = (changes={}) => {
        const h: Record<string,string> = {...headers,...changes};
        return {headers:h,header:(k:string)=>h[k.toLowerCase()]} as unknown as Request;
    };
    const sent: {url:string; body:string}[] = [];
    const send = async (url:Parameters<typeof fetch>[0], init?:RequestInit)=>{
        sent.push({url:String(url), body:String(init?.body)});
        return Response.json({events_received:1});
    };
    const env = {SITE_URL:origin, META_CAPI_ENABLED:"true",META_CAPI_PIXEL_ID:settings.metaPixelId,
        META_CAPI_ACCESS_TOKEN:"fake-only", IMAD_DEMO_MODE:"false",INTEGRATION_TEST_MODE:"false"};
    const previous = {...process.env};
    try {
        Object.assign(process.env, env);
        assert.equal(metaServerEnabled(settings), true);
        for (const change of [{META_CAPI_ENABLED:"false"},{META_CAPI_ACCESS_TOKEN:""},{META_CAPI_PIXEL_ID:"999999"},
            {IMAD_DEMO_MODE:"true"},{INTEGRATION_TEST_MODE:"true"},{SITE_URL:"http://localhost"}]) {
            Object.assign(process.env, env, change);
            assert.equal(metaServerEnabled(settings), false);
            await sendMetaPurchase(request(),consent,settings,receipt,send);
        }
        Object.assign(process.env, env);
        for(const c of [undefined,{}, {...consent,version:"old"}, {...consent,at:now-181*86400000},
            {...consent,pixelId:"888888"},{...consent,path:"/checkout?email=private"}])
            await sendMetaPurchase(request(),c,settings,receipt,send);
        for(const h of [{dnt:"1"},{"sec-gpc":"1"},{"x-analytics-test":"1"},{authorization:"admin"},
            {"sec-fetch-site":"cross-site"},{origin:"https://other.invalid"},{cookie:"_fbp=private"},
            {cookie:headers.cookie+"; "+adminCookieNames().access+"=admin"}])
            await sendMetaPurchase(request(h),consent,settings,receipt,send);
        assert.equal(sent.length,0);
        await sendMetaPurchase(request(),consent,settings,receipt,send);
        assert.equal(sent.length,1);
        assert.equal(sent[0].url,"https://graph.facebook.com/v26.0/123456789/events");
        assert.deepEqual(JSON.parse(sent[0].body).data,[{
            event_name:"Purchase", event_id:metaPurchaseId(receipt.id), event_time:Math.floor(now/1000),
            action_source:"website",event_source_url:origin+"/checkout",
            user_data:{client_user_agent:"Test-UA",fbp:"fb.1.1700000000000.12345",fbc:"fb.1.1700000000000.abcdefgh"},
            custom_data:{currency:"USD",value:23}
        }]);
        await assert.doesNotReject(sendMetaPurchase(request(),consent,settings,receipt,async()=>{throw Error("Offline")}));
    } finally {
        for (const key of Object.keys(env)) {
            if (previous[key] === undefined) delete process.env[key]; else process.env[key]=previous[key];
        }
    }
});
