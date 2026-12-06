import { Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import { encryptMail, gmailTransport } from "../lib/gmail-smtp";
import { verifyCurrentPassword, lockTeam } from "../lib/team-access";
import { accessSmtpHosts, assertAccessSmtpHost } from "../lib/access-smtp-hosts";

export async function readGmail(req: AuthRequest, res: Response) {
    const row = await prisma.gmailConfig.findUnique({ where: { id: "gmail" } });
    res.json({ success: true, data: { enabled: row?.enabled ?? false, gmailUser: row?.gmailUser ?? req.user!.email,
        host: row?.smtpHost ?? "smtp.gmail.com", allowedHosts: accessSmtpHosts(), port: row?.port ?? 465,
        hasPassword: !!row?.passwordCiphertext, revision: row?.revision ?? 0 } });
}
export async function saveGmail(req: AuthRequest, res: Response) {
    const body = z.object({ enabled: z.boolean(), gmailUser: z.string().trim().email().max(254).transform(v => v.toLowerCase()),
        host: z.string().trim().toLowerCase().max(253).optional(),
        port: z.union([z.literal(465), z.literal(587)]), appPassword: z.string().max(256).default(""),
        clearPassword: z.boolean().default(false), revision: z.number().int().min(0), currentPassword: z.string().min(1).max(128) }).strict().parse(req.body);
    await verifyCurrentPassword(req.user!.id, body.currentPassword);
    await prisma.$transaction(async tx => {
        await lockTeam(tx, req.user!);
        const row = await tx.gmailConfig.findUnique({ where: { id: "gmail" } });
        if ((row?.revision ?? 0) !== body.revision) throw new AppError("Les réglages ont changé. Rechargez la configuration.", 409);
        const host = assertAccessSmtpHost(body.host ?? row?.smtpHost ?? "smtp.gmail.com");
        const secret = host === "smtp.gmail.com" ? body.appPassword.replace(/\s/g, "") : body.appPassword;
        if (secret && host === "smtp.gmail.com" && !/^[a-zA-Z0-9]{16}$/.test(secret))
            throw new AppError("Utilisez le mot de passe d’application Google de 16 caractères.");
        if (secret && /[\r\n\0]/.test(secret)) throw new AppError("Le mot de passe SMTP contient un caractère interdit.");
        if (secret && body.clearPassword) throw new AppError("Choisissez un nouveau mot de passe ou son effacement.");
        if (row && (row.gmailUser !== body.gmailUser || row.smtpHost !== host) && !secret && !body.clearPassword)
            throw new AppError("Renseignez un nouveau mot de passe SMTP pour cette adresse ou ce serveur.");
        const encrypted = secret ? encryptMail(secret) : undefined;
        const passwordCiphertext = body.clearPassword ? null : encrypted ?? row?.passwordCiphertext ?? null;
        if (body.enabled && !passwordCiphertext) throw new AppError("Renseignez le mot de passe SMTP avant d’activer l’envoi.");
        const data = { enabled: body.enabled, gmailUser: body.gmailUser, smtpHost: host, port: body.port, passwordCiphertext };
        if (row) {
            const updated = await tx.gmailConfig.updateMany({ where: { id: "gmail", revision: body.revision }, data: { ...data, revision: { increment: 1 } } });
            if (updated.count !== 1) throw new AppError("Les réglages ont changé. Rechargez la configuration.", 409);
        } else await tx.gmailConfig.create({ data });
        await tx.accessEvent.create({ data: { actorId: req.user!.id, action: "GMAIL_CONFIG_UPDATED" } });
    }, { isolationLevel: "ReadCommitted" });
    await readGmail(req, res);
}
export async function testGmail(_req: AuthRequest, res: Response) {
    const { transport } = await gmailTransport();
    try { await transport.verify(); }
    catch { throw new AppError("Connexion SMTP impossible. Vérifiez l’adresse, le mot de passe et le serveur SMTP.", 502); }
    finally { transport.close(); }
    res.json({ success: true, data: { connected: true, emailSent: false } });
}
