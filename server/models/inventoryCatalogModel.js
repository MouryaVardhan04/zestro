import mongoose from "mongoose";

const inventoryCatalogSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    unit: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

inventoryCatalogSchema.index({ name: 1, category: 1, unit: 1 }, { unique: true });

const inventoryCatalogModel =
  mongoose.models.inventory_catalog || mongoose.model("inventory_catalog", inventoryCatalogSchema);

export default inventoryCatalogModel;
