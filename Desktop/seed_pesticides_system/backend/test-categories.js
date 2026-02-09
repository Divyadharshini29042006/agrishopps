import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import Category from './src/models/Category.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/test';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('✅ Connected to MongoDB');
    
    // Count all categories
    const total = await Category.countDocuments();
    console.log('📊 Total categories:', total);
    
    // Count main categories
    const mainCount = await Category.countDocuments({ level: 'main' });
    console.log('📊 Main categories:', mainCount);
    
    // Show one example
    const example = await Category.findOne();
    console.log('📄 Example category:', JSON.stringify(example, null, 2));
    
    // Show all distinct levels
    const levels = await Category.distinct('level');
    console.log('📋 All level values:', levels);
    
    process.exit(0);
  })
  .catch(err => {
    console.error('❌ Error:', err);
    process.exit(1);
  });