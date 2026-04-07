import mongoose from "mongoose";

const restaurantInventorySchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "restaurant",
      required: true,
      index: true
    },
    catalogId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "inventory_catalog",
      required: true,
      index: true
    },
    stock: { type: Number, required: true, min: 0, default: 0 },
    minStock: { type: Number, required: true, min: 0, default: 0 },
    vendor: { type: String, default: "", trim: true },
    required: { type: Boolean, default: false },
    lastUpdated: { type: Date, default: Date.now },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

restaurantInventorySchema.index({ restaurantId: 1, catalogId: 1 }, { unique: true });

const restaurantInventoryModel =
  mongoose.models.restaurant_inventory || mongoose.model("restaurant_inventory", restaurantInventorySchema);

export default restaurantInventoryModel;
