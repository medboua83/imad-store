import { previewQueue } from "../lib/preview-queue";
import { hasAdminCookie } from "../lib/admin-cookies";
import express, { Router, IRouter } from "express";
import path from "node:path";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { authenticate, requirePermission } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma";
import { objectIdSchema } from "../lib/validation";
import { createCutoutService, readCutoutRuntime, uploadImageName } from "../lib/image-cutout";
const { resolveUploadDirectory, seedPublishedUploads } =
  require("../../../scripts/upload-storage.cjs") as {
    resolveUploadDirectory: (root: string) => string;
    seedPublishedUploads: (root: string, directory: string) => number;
  };
export const uploadDirectory = resolveUploadDirectory(path.resolve(__dirname, "../../.."));
seedPublishedUploads(path.resolve(__dirname, "../../.."), uploadDirectory);
export const uploadRoutes: IRouter = Router();
const cutouts = createCutoutService({ uploadDirectory, runtime: readCutoutRuntime });
const cutoutLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    error: "Trop de demandes de détourage. Réessayez dans quelques minutes.",
  },
});
const cutoutProduct = z.object({ productId: objectIdSchema }).strict();
async function sourceForProduct(id: string) {
  const product = await prisma.product.findUnique({ where: { id }, select: { images: true } });
  if (!product) throw new AppError("Produit introuvable.", 404);
  return uploadImageName(product.images[0]);
}
uploadRoutes.get(
  "/cutout/config",
  authenticate,
  requirePermission("content.manage"),
  async (_req, res) => {
    res.json({ success: true, data: await cutouts.status() });
  },
);
uploadRoutes.post(
  "/cutout",
  authenticate,
  requirePermission("content.manage"),
  cutoutLimit,
  async (req, res) => {
    const { productId } = cutoutProduct.parse(req.body);
    const source = await sourceForProduct(productId);
    const data = await cutouts.start(source);
    res.status(data.state === "ready" ? 200 : 202).json({ success: true, data });
  },
);
uploadRoutes.get(
  "/cutout/:jobId",
  authenticate,
  requirePermission("content.manage"),
  async (req, res) => {
    const { productId } = cutoutProduct.parse(req.query);
    const source = await sourceForProduct(productId);
    res.json({ success: true, data: await cutouts.read(String(req.params.jobId), source) });
  },
);

const previews = new Map<string, Buffer>();


async function createPreview(name: string): Promise<Buffer | null> {
  try {
    const file = path.join(uploadDirectory, name);
    const info = await lstat(file);
    if (!info.isFile() || info.size > 6 * 1024 * 1024) return null;
    const original = await readFile(file);
    if (original.length <= 32 * 1024) return original;

    const preview = await sharp(original, { limitInputPixels: 20_000_000 })
      .rotate()
      .resize({ width: 480, height: 640, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 76 })
      .toBuffer();
    return preview.length < original.length ? preview : original;
  } catch {
    return null;
  }
}

const requestPreview = previewQueue(async name => {
  const result = await createPreview(name);
  if (result && result.length <= 256 * 1024) {
    if (previews.size >= 48) {
      const oldest = previews.keys().next().value;
      if (oldest) previews.delete(oldest);
    }
    previews.set(name, result);
  }
  return result;
});

uploadRoutes.get(/^\/preview-v1\/([a-f0-9]{64}\.webp)$/, async (req, res) => {
  const name = req.params[0];
  let image = previews.get(name);
  if (!image) {
    const pending = requestPreview(name);
    if (!pending) return res.set("Cache-Control", "no-store").sendStatus(503);
    image = (await pending) ?? undefined;
  }
  if (!image) return res.set("Cache-Control", "no-store").sendStatus(404);
  if (!req.headers.authorization && !hasAdminCookie(req))
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  return res.type("webp").send(image);
});

uploadRoutes.post(
  "/",
  authenticate,
  requirePermission("catalogue.manage", "content.manage", "settings.manage"),
  express.raw({ type: ["image/png", "image/jpeg", "image/webp"], limit: "5mb" }),
  async (req, res) => {
    if (!Buffer.isBuffer(req.body) || !req.body.length)
      throw new AppError("Choisissez une image PNG, JPEG ou WebP (5 Mo maximum)", 400);
    let output: Buffer;
    try {
      const image = sharp(req.body, { limitInputPixels: 20_000_000, animated: false });
      const metadata = await image.metadata();
      const formats: Record<string, string> = {
        "image/png": "png",
        "image/jpeg": "jpeg",
        "image/webp": "webp",
      };
      if (
        metadata.format !== formats[req.get("Content-Type")?.split(";")[0] || ""] ||
        (metadata.pages || 1) > 1
      )
        throw new Error("format");
      output = await image
        .rotate()
        .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      throw new AppError("Image invalide ou trop volumineuse", 400);
    }
    const name = `${createHash("sha256").update(output).digest("hex")}.webp`;
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(path.join(uploadDirectory, name), output, { flag: "wx" }).catch((error) => {
      if (error.code !== "EEXIST") throw error;
    });
    res.status(201).json({ success: true, data: { url: `/uploads/${name}` } });
  },
);
