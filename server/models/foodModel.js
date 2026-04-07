import mongoose from "mongoose";

const foodSchema = new mongoose.Schema({
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: "restaurant", default: null },
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true},
    image: { type: String, required: true },
    category:{ type:String, required:true},
    catalog: { type: String, default: "Meals" },
    subCategory: { type: String, default: "Lunch" },
    discountPct: { type: Number, default: 0 },
    tags: { type: String, default: "" },
    available: { type: Boolean, default: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    reviews: [
        {
            userId: { type: String, default: "" },
            orderId: { type: String, default: "" },
            userName: { type: String, default: "Guest" },
            rating: { type: Number, min: 1, max: 5, required: true },
            comment: { type: String, default: "" },
            replyText: { type: String, default: "" },
            repliedAt: { type: Date, default: null },
            reported: { type: Boolean, default: false },
            createdAt: { type: Date, default: Date.now }
        }
    ]
})

const foodModel = mongoose.models.food || mongoose.model("food", foodSchema);
export default foodModel;