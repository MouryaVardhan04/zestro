import mongoose from "mongoose";

const ratingSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "order",
      required: true,
      unique: true,
      index: true
    },
    userId: { type: String, required: true, trim: true, index: true },
    partnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "delivery_partner",
      required: true,
      index: true
    },
    score: { type: Number, required: true, min: 1, max: 5 },
    feedback: { type: String, default: "", trim: true }
  },
  {
    timestamps: true,
    collection: "ratings"
  }
);

const ratingModel = mongoose.models.rating || mongoose.model("rating", ratingSchema);

export default ratingModel;
