import { validateObjectId } from "../lib/validation";
import { Router, IRouter } from "express";
import {
    getProducts,
    getAdminProductBySlug,
    getAdminProducts,
    getProduct,
    getProductRecommendations,
    createProduct,
    updateProduct,
    deleteProduct,
} from "../controllers/product.controller";
import { authenticate, requirePermission } from "../middleware/auth.middleware";

import { inventory, overview } from "../controllers/operations-summary.controller";
import { catalogueSearch } from "../controllers/catalogue-search.controller";

export const productRoutes: IRouter = Router();
productRoutes.param("id", validateObjectId);

// Public
productRoutes.get("/", getProducts);
productRoutes.get("/admin/inventory", authenticate, requirePermission("catalogue.manage", "content.manage"), inventory);
productRoutes.get("/admin/search", authenticate, requirePermission("catalogue.manage", "content.manage"), catalogueSearch);
productRoutes.get("/admin/overview", authenticate, requirePermission("orders.read", "catalogue.manage", "content.manage"), overview);
productRoutes.get("/admin/by-id/:id", authenticate, requirePermission("catalogue.manage", "content.manage"), async (req, res) => {
    const { prisma } = await import("../lib/prisma");
    const data = await prisma.product.findUnique({where:{id:req.params.id},include:{category:true,variants:true}});
    res.setHeader("Cache-Control", "private, no-store");
    if (!data) {res.status(404).json({success:false,error:"Produit introuvable"});return;}
    res.json({success:true,data});
});
productRoutes.get("/admin/catalog", authenticate, requirePermission("catalogue.manage", "content.manage"), getAdminProducts);
productRoutes.get("/admin/catalog/:slug", authenticate, requirePermission("catalogue.manage", "content.manage"), getAdminProductBySlug);
productRoutes.get("/:slug/recommendations", getProductRecommendations);
productRoutes.get("/:slug", getProduct);

// Admin only
productRoutes.post("/", authenticate, requirePermission("catalogue.manage"), createProduct);
productRoutes.put("/:id", authenticate, requirePermission("catalogue.manage"), updateProduct);
productRoutes.delete("/:id", authenticate, requirePermission("catalogue.manage"), deleteProduct);
