import mongoose from "mongoose";

const earningSchema = new mongoose.Schema(
  {
    partnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "delivery_partner",
      required: true,
      index: true
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "order",
      required: true,
      unique: true,
      index: true
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR", uppercase: true, trim: true },
    source: { type: String, default: "ORDER_DELIVERY", trim: true }
  },
  {
    timestamps: true,
    collection: "earnings"
  }
);

const earningModel = mongoose.models.earning || mongoose.model("earning", earningSchema);

export default earningModel;
