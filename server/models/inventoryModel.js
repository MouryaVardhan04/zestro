import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "restaurant",
      required: true,
      index: true
    },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    unit: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0 },
    minStock: { type: Number, required: true, min: 0 },
    required: { type: Boolean, default: false },
    vendor: { type: String, default: "", trim: true },
    lastUpdated: { type: Date, default: Date.now },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

inventorySchema.index({ restaurantId: 1, name: 1, category: 1 });

const inventoryModel = mongoose.models.inventory || mongoose.model("inventory", inventorySchema);

export default inventoryModel;
