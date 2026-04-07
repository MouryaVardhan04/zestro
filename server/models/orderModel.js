import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
    userId: {type:String,required:true},
    restaurantId: { type: String, default: "", trim: true },
    items: { type: Array, required:true},
    amount: { type: Number, required: true},
    address:{type:Object,required:true},
    discountAmount: { type: Number, default: 0 },
    appliedCouponCode: { type: String, default: "", trim: true, uppercase: true },
    specialInstructions: { type: String, default: "", trim: true },
    prepTimeMins: { type: Number, default: 0 },
    prepTimeSetAt: { type: Date, default: null },
    statusReason: { type: String, default: "", trim: true },
    status: {type:String,default:"Food Processing"},
    partnerId: { type: mongoose.Schema.Types.ObjectId, ref: "delivery_partner", default: null },
    assignmentStatus: {
        type: String,
        enum: ["UNASSIGNED", "ASSIGNED", "ACCEPTED", "REJECTED", "EXPIRED"],
        default: "UNASSIGNED"
    },
    assignmentRequestedAt: { type: Date, default: null },
    assignmentExpiresAt: { type: Date, default: null },
    deliveryStatus: {
        type: String,
        enum: ["unassigned", "assigned", "accepted", "arrived_at_restaurant", "picked_up", "out_for_delivery", "delivered", "rejected"],
        default: "unassigned"
    },
    deliveryTimeline: {
        assignedAt: { type: Date, default: null },
        acceptedAt: { type: Date, default: null },
        arrivedAtRestaurantAt: { type: Date, default: null },
        pickedUpAt: { type: Date, default: null },
        outForDeliveryAt: { type: Date, default: null },
        deliveredAt: { type: Date, default: null }
    },
    date: {type:Date,default:Date.now()},
    payment:{type:Boolean,default:false}
})

const orderModel = mongoose.models.order || mongoose.model("order", orderSchema);
export default orderModel;