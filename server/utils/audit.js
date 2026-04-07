import auditLogModel from "../models/auditLogModel.js";

const resolveIp = (req) => {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || "-";
};

const createAuditLog = async (req, { action, target = "-", metadata = {} }) => {
  try {
    await auditLogModel.create({
      admin: req.auth?.email || "admin",
      role: req.auth?.role || "SUPER_ADMIN",
      action,
      target,
      ip: resolveIp(req),
      metadata
    });
  } catch (error) {
    console.log("Audit log write failed:", error?.message || error);
  }
};

export { createAuditLog };
