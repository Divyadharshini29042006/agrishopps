// backend/src/models/WholesaleInquiry.js
import mongoose from "mongoose";

const wholesaleInquirySchema = new mongoose.Schema(
  {
    inquiryNumber: {
      type: String,
      required: true,
      unique: true,
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    message: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "quoted", "accepted", "rejected", "completed"],
      default: "pending",
    },

    supplierResponse: {
      quotedPrice: Number,
      message: String,
      respondedAt: Date,
    },

    customerResponse: {
      accepted: Boolean,
      message: String,
      respondedAt: Date,
    },
  },
  { timestamps: true }
);

// Generate inquiry number
wholesaleInquirySchema.pre("save", async function (next) {
  if (this.isNew && !this.inquiryNumber) {
    try {
      const count = await this.constructor.countDocuments();
      this.inquiryNumber = `WHL${Date.now()}${String(count + 1).padStart(4, "0")}`;
    } catch (error) {
      return next(error);
    }
  }
  next();
});

export default mongoose.model("WholesaleInquiry", wholesaleInquirySchema);