import { AppError } from "../middleware/error.middleware";

// Only the server operator can extend the destinations. An administrator cannot
// turn the SMTP test endpoint into a network scanner or send secrets to any host.
export function accessSmtpHosts(): string[] {
    const configured = (process.env.IMAD_SMTP_ALLOWED_HOSTS || "").split(",")
        .map(host => host.trim().toLowerCase()).filter(Boolean);
    if (configured.some(host => host.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(host)))
        throw new AppError("La liste des serveurs SMTP doit être corrigée sur le serveur.", 503);
    return [...new Set(["smtp.gmail.com", ...configured])];
}

export function assertAccessSmtpHost(host: string): string {
    if (!accessSmtpHosts().includes(host))
        throw new AppError("Ce serveur SMTP n’est pas autorisé pour cette boutique.", 400);
    return host;
}
