// backend/src/models/PesticideUsage.js
import mongoose from 'mongoose';

const pesticideUsageSchema = new mongoose.Schema({
    pesticideName: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    dosagePerAcre: {
        type: Number, // Amount in liters or kg
        required: true,
    },
    safetyInstructions: {
        type: String,
        required: true,
    }
}, {
    timestamps: true,
});

pesticideUsageSchema.index({ pesticideName: 1 });

export default mongoose.model('PesticideUsage', pesticideUsageSchema);
