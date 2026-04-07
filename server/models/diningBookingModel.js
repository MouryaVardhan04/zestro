import mongoose from "mongoose";

const diningBookingSchema = new mongoose.Schema(
  {
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: "restaurant", required: true, index: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, default: "", trim: true },
    tableNumber: { type: String, required: true, trim: true },
    tableType: {
      type: String,
      enum: ["2_SEATER", "4_SEATER", "6_SEATER", "8_SEATER", "8_PLUS"],
      default: "2_SEATER"
    },
    bookingDate: { type: Date, required: true },
    appointmentSlot: { type: String, default: "", trim: true },
    bookingTime: { type: String, required: true, trim: true },
    guests: { type: Number, required: true, min: 1, max: 50 },
    status: {
      type: String,
      enum: ["BOOKED", "CONFIRMED", "SEATED", "COMPLETED", "CANCELLED"],
      default: "BOOKED"
    },
    notes: { type: String, default: "", trim: true }
  },
  { timestamps: true }
);

const diningBookingModel = mongoose.models.diningBooking || mongoose.model("diningBooking", diningBookingSchema);

export default diningBookingModel;
