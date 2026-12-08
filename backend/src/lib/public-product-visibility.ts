import type { Prisma } from "@prisma/client";

/** The storefront and its preparation checks must agree on published products. */
export function publicProductVisibility(): Prisma.ProductWhereInput {
  return {
    status: "ACTIVE",
    images: { isEmpty: false },
    NOT: [{ slug: { startsWith: "test-19a-" } }, { slug: "demo-bag-sample" }],
  };
}
