import auditLogModel from "../models/auditLogModel.js";

const listAuditLogs = async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query?.limit) || 100, 1), 500);

    const rows = await auditLogModel
      .find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const data = rows.map((row) => ({
      id: row._id,
      timestamp: row.createdAt,
      admin: row.admin || "admin",
      role: row.role || "SUPER_ADMIN",
      action: row.action || "-",
      target: row.target || "-",
      ip: row.ip || "-"
    }));

    return res.json({ success: true, data });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

export { listAuditLogs };
