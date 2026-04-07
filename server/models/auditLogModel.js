import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    admin: { type: String, default: "admin" },
    role: { type: String, default: "SUPER_ADMIN" },
    action: { type: String, required: true },
    target: { type: String, default: "-" },
    ip: { type: String, default: "-" },
    metadata: { type: Object, default: {} }
  },
  { timestamps: true }
);

const auditLogModel = mongoose.models.audit_logs || mongoose.model("audit_logs", auditLogSchema);

export default auditLogModel;
