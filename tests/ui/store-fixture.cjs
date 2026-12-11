// Read-only isolated store API for SSR and browser regression tests. No external services.
const { createServer } = require("node:http");
const { defaultSiteContent, defaultStoreBranding, catalogSections, productColorKey } = require("../../packages/shared/dist");
const category = {
  id: "111111111111111111111111",
  slug: "mens-clogs",
  nameAr: "صابو رجالي",
  nameFr: "Sabots",
  nameEn: "Clogs",
  publishedCount: 1,
};
const variant = (id, color, size, stock) => ({
  id,
  productId: "222222222222222222222222",
  sku: id,
  color: color === "أسود" ? "#000000" : "#804000",
  colorNameAr: color,
  colorNameFr: color,
  colorNameEn: color,
  size,
  stock,
});
const product = {
  id: "222222222222222222222222",
  slug: "fixture-sabot",
  nameAr: "صابو تجريبي",
  nameFr: "Sabot fictif",
  nameEn: "Fixture clog",
  descriptionAr: "",
  descriptionFr: "",
  descriptionEn: "",
  category,
  price: 230,
  freeShipping: true,
  status: "ACTIVE",
  images: ["/images/catalogue-test/sac.webp"],
  variants: [
    variant("333333333333333333333330", "أسود", "40", 2),
    variant("333333333333333333333331", "أسود", "44", 0),
    variant("333333333333333333333332", "بني", "40", 0),
    variant("333333333333333333333333", "بني", "44", 3),
    variant("333333333333333333333334", "أسود", "40 41 42 43 44", 9),
  ],
};
const oneSizeProduct = {
  ...product, slug: "fixture-one-size", freeShipping: false,
  images: ["/images/catalogue-test/sac.webp", "/images/catalogue-test/abaya.webp"],
  variants: [variant("999999999999999999999990", "أسود", "Unique", 0),
    variant("999999999999999999999991", "بني", "unique", 1),
    variant("999999999999999999999992", "أسود", "unique", 2),
    variant("999999999999999999999993", "بني", "Standard", 2),
    variant("999999999999999999999994", "بني", "Unique", 2)],
  colorPhotos: [{colorKey: productColorKey(variant("", "بني", "unique", 1)), image: "/images/catalogue-test/abaya.webp"}],
};
const recommended = (id, slug, nameAr, price) => ({ ...product, id, slug, nameAr, nameFr: nameAr, nameEn: nameAr, price,
  variants: [ { ...variant(id.slice(0,23)+"1", "أسود", "M", 6), productId:id } ] });
const premium = recommended("444444444444444444444444", "fixture-premium", "موديل للمقارنة", 300);
const accessory = recommended("555555555555555555555555", "fixture-accessory", "قطعة مكملة تجريبية", 50);
const secondSource = recommended("666666666666666666666666", "fixture-second-source", "منتج ثان تجريبي", 80);
const coatCategory = {...category, id:"111111111111111111111113", slug:"manteau-femme", nameAr:"معاطف نسائية", nameFr:"Manteaux femme", productImages:["/images/catalogue-test/abaya.webp"]};
const homeProducts = [product,
  {...premium, category:coatCategory, freeShipping:false, images:coatCategory.productImages},
  {...accessory, quantityDiscounts:[{minQuantity:2,totalPrice:90,unitPrice:45}]}];
// Five published categories exercise overflow and the uneven desktop row without changing products.
const extraHomeCategories = ["alpha", "beta", "gamma"].map((name, i) => ({
  ...category, id: `ccccccccccccccccccccccc${i}`, slug: `fixture-category-${name}`,
  nameAr: ["مجموعة أوشحة تجريبية", "حقائب تجريبية", "إكسسوارات تجريبية"][i], nameFr: `Collection ${name}`,
  productImages: ["/images/catalogue-test/abaya.webp"],
}));
// Disposable, coherent catalogue data for the shared framed-card journey.
const framedProducts = [
  {...product, slug:"fixture-framed-sabot", category:coatCategory,
    descriptionAr:"قطعة تجريبية محفوظة بوصفها وصورتها الأصلية.", compareAtPrice:280,
    images:[...product.images,"/images/catalogue-test/abaya.webp"],
    colorPhotos:[{colorKey:productColorKey(product.variants[3]),image:"/images/catalogue-test/abaya.webp"}]},
  {...premium, category:coatCategory, freeShipping:false, images:coatCategory.productImages,
    nameAr:"قطعة طويلة بتفاصيل ناعمة وإطلالة يومية مريحة", descriptionAr:"وصف تجريبي طويل لاختبار وضوح البطاقة. ".repeat(8)},
  {...accessory, category:coatCategory, freeShipping:false, quantityDiscounts:[{minQuantity:2,totalPrice:90,unitPrice:45}]},
  {...secondSource, category:coatCategory, freeShipping:false, images:coatCategory.productImages},
];
const catalogueAttempts = new Map();
let metaDomainVerification = null;
let fixtureBranding;
const fixtureBrands = {
  imad: defaultStoreBranding,
  atelier: { ...defaultStoreBranding, name: "Atelier Démonstration" },
  dar: { ...defaultStoreBranding, name: "دار الأناقة", primaryColor: "#163c31", accentColor: "#f5dd95" },
};
createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");
  // Fixed fictitious identities for sequential SSR/browser tests. This server
  // listens only on loopback and never loads a real database or credentials.
  const brandKey = req.url?.match(/^\/__fixture\/brand\/(imad|atelier|dar)$/)?.[1];
  if (brandKey && req.method === "POST") {
    fixtureBranding = fixtureBrands[brandKey];
    res.writeHead(204);
    return res.end();
  }
  // Disposable UI fixture state only; never included in the application server.
  if (req.url === "/__fixture/meta-domain" && req.method === "PUT") {
    let body = "";
    req.on("data", chunk => { body += chunk; });
    req.on("end", () => {
      try {
        const value = JSON.parse(body).value;
        if (value !== null && (typeof value !== "string" || value.length > 512)) throw new Error();
        metaDomainVerification = value;
        res.end(JSON.stringify({success:true}));
      } catch { res.writeHead(400); res.end("{}"); }
    });
    return;
  }
  if (req.method !== "GET") {
    res.writeHead(405);
    return res.end("{}");
  }
  const url = new URL(req.url, "http://127.0.0.1");
  const pathname = url.pathname;
  let data;
  if (pathname === "/api/settings")
    data = { shippingCost: 45, freeShippingMin: 500, codEnabled: true, metaPixelEnabled: false, metaDomainVerification, ...(fixtureBranding ? { branding: fixtureBranding } : {}) };
  else if (pathname === "/api/content") data = defaultSiteContent;
  else if (pathname === "/api/categories") data = [category, coatCategory, ...extraHomeCategories, {...category, id:"111111111111111111111112", slug:"empty-category", nameAr:"مجموعة فارغة", nameFr:"Collection vide", publishedCount:0}];
  else if (pathname === "/api/products") {
    if (url.searchParams.get("limit") === "8" && url.searchParams.get("availability") === "in-stock")
      return res.end(JSON.stringify({success:true,data:homeProducts,total:3,totalPages:1,page:1}));
    const search = url.searchParams.get("search");
    if (url.searchParams.has("reference") || search === "reference-fixture") {
      const matches = search === "reference-fixture" || url.searchParams.get("reference") === "P-000001";
      return res.end(JSON.stringify({success:true,data:matches?[{...product,slug:"fixture-reference",reference:"P-000001"}]:[],total:matches?1:0,page:1,totalPages:matches?1:0}));
    }

    if (search === "framed-fixture") {
      const size=url.searchParams.get("size"),color=url.searchParams.get("color");
      const items=framedProducts.filter(p => p.variants.some(v=>v.stock>0 &&
        (!size || v.size===size) && (!color || v.color===color)));
      return res.end(JSON.stringify({success:true,data:items,total:items.length,totalPages:items.length?1:0,page:1,
        filterOptions:{sizes:["40","44","M"],colors:[{value:"#000000",label:"أسود"},{value:"#804000",label:"بني"}]}}));
    }
    const section = url.searchParams.get("section");
    if (section) {
      if (!Object.hasOwn(catalogSections,section)) {
        res.writeHead(400);
        return res.end(JSON.stringify({success:false}));
      }
      const categorySlug=url.searchParams.get("category");
      const items=homeProducts.filter(p => catalogSections[section].categorySlugs.includes(p.category.slug)
        && (!categorySlug || p.category.slug===categorySlug));
      return res.end(JSON.stringify({success:true,data:items,total:items.length,totalPages:items.length?1:0,page:1,filterOptions:{sizes:[]}}));
    }
    if (search === "preview-fixture") {
      const previewProduct = { ...product, images: [`/uploads/${"a".repeat(64)}.webp`, ...product.images] };
      return res.end(JSON.stringify({success:true,data:[previewProduct],total:1,totalPages:1,page:1}));
    }
    if (/^retry-fixture-(390|1440)$/.test(search || "")) {
      const attempts = catalogueAttempts.get(search) || 0;
      catalogueAttempts.set(search, attempts + 1);
      if (attempts === 0) {
        res.writeHead(503);
        return res.end(JSON.stringify({ success: false }));
      }
    }
    if ((url.searchParams.has("minPrice") && url.searchParams.has("maxPrice") &&
        Number(url.searchParams.get("minPrice")) > Number(url.searchParams.get("maxPrice"))) ||
        url.searchParams.get("sort") === "invalid-sort") {
      res.writeHead(400);
      return res.end(JSON.stringify({ success: false }));
    }
    if (search === "one-size-fixture") {
      const size = url.searchParams.get("size");
      const data = !size || oneSizeProduct.variants.some(v => v.stock > 0 && v.size.toLowerCase() === size.toLowerCase()) ? [oneSizeProduct] : [];
      return res.end(JSON.stringify({success:true,data,total:data.length,page:1,totalPages:1,filterOptions:{
        sizes:["Unique","unique","Standard"], colors:[{value:"#804000",label:"بني"},{value:"#804001",label:"بني"}],
      }}));
    }
    if (search === "size-race") {
      return res.end(JSON.stringify({success:true,data:[{...product,slug:"fixture-sold-size"}],total:1,page:1,totalPages:1,filterOptions:{sizes:["40","44"]}}));
    }
    if (search === "size-fixture" || search === "size-no-options") {
      const size = url.searchParams.get("size");
      const color = url.searchParams.get("color");
      const catalog = [product, premium].filter(p => (!size && !color) || p.variants.some(v =>
        v.stock > 0 && (!size || v.size?.toLowerCase() === size.toLowerCase()) && (!color || v.color === color)));
      return res.end(JSON.stringify({ success:true, data:catalog, total:catalog.length, page:1, totalPages:catalog.length ? 1 : 0,
        ...(search === "size-fixture" && url.searchParams.get("includeFilters") === "1" ? {filterOptions:{
          sizes:["40","44","M"], colors:[{value:"#000000",label:"أسود"},{value:"#804000",label:"بني"}],
        }} : {}),
      }));
    }
    if (search === "outage-fixture") {
      res.writeHead(503);
      return res.end(JSON.stringify({ success: false }));
    }
    if (search === "page-fixture" || search === "empty-fixture") {
      const page = Number(url.searchParams.get("page") || 1);
      const totalPages = search === "page-fixture" ? 3 : 0;
      return res.end(JSON.stringify({ success: true, data: page <= totalPages ? [product] : [],
        total: totalPages ? 25 : 0, totalPages, page }));
    }
    return res.end(
      JSON.stringify({ success: true,
        data: url.searchParams.get("search") === "loading-fixture" ? [
          { ...product, images: ["/images/missing-first-cover.webp", ...product.images] },
          { ...product, id: "777777777777777777777777", slug: "fixture-lazy", images:["/images/catalogue-test/abaya.webp"] },
        ] : [product],
        total: url.searchParams.get("search") === "loading-fixture" ? 2 : 1, totalPages: 1, page: 1 }),
    );
  }
  else if (pathname === "/api/products/fixture-recommendations") data = {...product, slug:"fixture-recommendations"};
  else if (pathname === "/api/products/fixture-premium") data = premium;
  else if (pathname === "/api/products/fixture-framed-sabot") data = framedProducts[0];
  else if (pathname === "/api/products/fixture-editorial") data = {...product,slug:"fixture-editorial",descriptionAr:"هاهي الـ ad copy بالعربية للموديلات بجوج 👇\nالموديل الأول – روبة واسعة ومريحة\n*للموقع :*\nروبة واسعة بقماش ناعم.\n*للإعلانات / تيك توك :*\nصيغة الإعلان\nالمنتج الآخر: جيوب وطيات."};
  else if (pathname === "/api/products/fixture-size-guide") data = {...premium,slug:"fixture-size-guide",category:coatCategory,variants:[...premium.variants,{...premium.variants[0],id:"333333333333333333333339",sku:"GUIDE-L",size:"L",stock:3}],productInformation:{composition:"خامة اختبار فقط",care:"تعليمات اختبار فقط",fit:"قصة اختبار فقط",sizeGuide:{basis:"GARMENT",verified:true,rows:[{size:"M",chest:100,length:120}]}}};
  else if (pathname === "/api/products/fixture-foot-guide") data = {...product,slug:"fixture-foot-guide",productInformation:{sizeGuide:{basis:"FOOT",verified:true,rows:[{size:"40",footLength:25.5}]}}};
  else if (pathname === "/api/products/fixture-accessory") data = accessory;
  else if (pathname === "/api/products/fixture-second-source") data = secondSource;
  else if (pathname === "/api/products/fixture-recommendations/recommendations") data = {upsell:[premium],crossSell:[accessory]};
  else if (pathname === "/api/products/fixture-second-source/recommendations") data = {upsell:[],crossSell:[accessory,premium,product]};
  else if (pathname.endsWith("/recommendations")) data = {upsell:[],crossSell:[]};
  else if (pathname === "/api/products/fixture-one-size") data = oneSizeProduct;
  else if (pathname === "/api/products/fixture-sold-size") data = {...product,slug:"fixture-sold-size",variants:product.variants.map(v => v.size === "40" ? {...v,stock:0} : v)};
  else if (pathname === "/api/products/fixture-reference") data = {...product,slug:"fixture-reference",reference:"P-000001"};
  else if (pathname === "/api/products/fixture-sabot") data = product;
  else if (pathname === "/api/products/fixture-readable") data = {
    ...product, slug: "fixture-readable", images: ["/images/catalogue-test/abaya.webp"],
    descriptionAr: "> *عنوان القطعة*\n> وصف القطعة الأصلي.\n- لون بني\n- طول 90 cm\n5 > 3\n<script>window.untrustedProductCopy=true</script>",
  };
  else if (pathname === "/api/products/fixture-gallery-long") data = {
    ...product, slug: "fixture-gallery-long",
    images: Array.from({length:25}, (_,i) => `/images/catalogue-test/sac.webp?gallery=${i+1}`),
  };
  else if (pathname === "/api/products/fixture-gallery") data = {
    ...product, slug: "fixture-gallery", images: [
      "/images/catalogue-test/sac.webp", "/images/catalogue-test/abaya.webp", "/images/catalogue-test/chale.webp",
    ],
  };
  else if (pathname === "/api/products/fixture-color-photos") data = {
    ...product, slug: "fixture-color-photos",
    images: ["/images/catalogue-test/sac.webp", "/images/catalogue-test/abaya.webp", "/images/catalogue-test/chale.webp"],
    variants: [
      ...product.variants,
      variant("333333333333333333333335", "بني", "45", 4),
      { ...variant("333333333333333333333336", "أزرق", "44", 3), color: "#222288" },
    ],
    colorPhotos: [
      { colorKey: productColorKey(product.variants[0]), image: "/images/catalogue-test/chale.webp" },
      { colorKey: productColorKey(product.variants[3]), image: "/images/catalogue-test/abaya.webp" },
    ],
  };
  else if (pathname === "/api/products/fixture-offer") data = {
    ...product, slug: "fixture-offer", quantityDiscounts: [{minQuantity:2,unitPrice:200},{minQuantity:3,unitPrice:180}],
  };
  else if (pathname === "/api/products/fixture-pack") data = {
    ...product, slug: "fixture-pack", quantityDiscounts: [{minQuantity:3,unitPrice:500/3,totalPrice:500}],
  };
  else if (pathname === "/api/products/fixture-manual") data = {
    ...product, slug: "fixture-manual", quantityDiscounts: [{minQuantity:2,unitPrice:200,totalPrice:400}],
  };
  else if (pathname === "/api/products/fixture-quantity-input") data = {
    ...product, slug: "fixture-quantity-input",
    quantityDiscounts: [{minQuantity:2,unitPrice:200,totalPrice:400}],
    variants: product.variants.map(v => v.id === "333333333333333333333330" ? {...v, stock:20} : v),
  };
  else if (pathname === "/api/products/fixture-paid-shipping") data = {
    ...product, slug: "fixture-paid-shipping", freeShipping: false,
    quantityDiscounts: [{minQuantity:2,unitPrice:200,totalPrice:400}],
  };
  else if (pathname === "/api/products/fixture-override") data = {
    ...product, slug: "fixture-override", quantityDiscounts: [{minQuantity:2,unitPrice:200,totalPrice:400},{minQuantity:3,unitPrice:650/3,totalPrice:650}],
  };
  else {
    res.writeHead(404);
    return res.end("{}");
  }
  res.end(JSON.stringify({ success: true, data }));
}).listen(4000, "127.0.0.1");
