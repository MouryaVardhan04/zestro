import mongoose from "mongoose";

const foodCatalogSchema = new mongoose.Schema(
  {
    categoryName: { type: String, required: true, unique: true },
    items: [{ type: String, required: true }],
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
)

const foodCatalogModel = mongoose.models.foodCatalog || mongoose.model("foodCatalog", foodCatalogSchema)

export default foodCatalogModel
