// backend/test-translation.js
// Test script for translation service
import * as translationService from './src/services/translationService.js';

console.log('🧪 Testing Translation Service...\n');

async function runTests() {
    let passed = 0;
    let failed = 0;

    // Test 1: Single text translation
    console.log('Test 1: Single text translation (English to Hindi)');
    try {
        const result = await translationService.translateText(
            'Hello, how are you?',
            'hi',
            'en'
        );
        console.log('✅ PASSED');
        console.log('   Original: Hello, how are you?');
        console.log(`   Translated: ${result.translatedText}`);
        console.log(`   Source: ${result.sourceLanguage}, Target: ${result.targetLanguage}\n`);
        passed++;
    } catch (error) {
        console.log('❌ FAILED');
        console.log(`   Error: ${error.message}\n`);
        failed++;
    }

    // Test 2: Same language (should return original)
    console.log('Test 2: Same language translation');
    try {
        const result = await translationService.translateText(
            'Hello',
            'en',
            'en'
        );
        if (result.translatedText === 'Hello') {
            console.log('✅ PASSED');
            console.log('   Correctly returned original text\n');
            passed++;
        } else {
            console.log('❌ FAILED');
            console.log('   Should return original text for same language\n');
            failed++;
        }
    } catch (error) {
        console.log('❌ FAILED');
        console.log(`   Error: ${error.message}\n`);
        failed++;
    }

    // Test 3: Batch translation
    console.log('Test 3: Batch translation (English to Tamil)');
    try {
        const texts = [
            'Welcome',
            'Thank you',
            'Good morning'
        ];
        const results = await translationService.translateBatch(texts, 'ta', 'en');
        console.log('✅ PASSED');
        console.log('   Translations:');
        results.forEach((r, i) => {
            console.log(`   ${i + 1}. ${r.originalText} → ${r.translatedText}`);
        });
        console.log('');
        passed++;
    } catch (error) {
        console.log('❌ FAILED');
        console.log(`   Error: ${error.message}\n`);
        failed++;
    }

    // Test 4: Invalid language code
    console.log('Test 4: Invalid language code handling');
    try {
        await translationService.translateText('Hello', 'xyz', 'en');
        console.log('❌ FAILED');
        console.log('   Should throw error for invalid language\n');
        failed++;
    } catch (error) {
        console.log('✅ PASSED');
        console.log(`   Correctly threw error: ${error.message}\n`);
        passed++;
    }

    // Test 5: Empty text
    console.log('Test 5: Empty text handling');
    try {
        await translationService.translateText('', 'hi', 'en');
        console.log('❌ FAILED');
        console.log('   Should throw error for empty text\n');
        failed++;
    } catch (error) {
        console.log('✅ PASSED');
        console.log(`   Correctly threw error: ${error.message}\n`);
        passed++;
    }

    // Test 6: Get supported languages
    console.log('Test 6: Get supported languages');
    try {
        const languages = translationService.getSupportedLanguages();
        if (languages.length === 5) {
            console.log('✅ PASSED');
            console.log('   Supported languages:');
            languages.forEach(lang => {
                console.log(`   - ${lang.code}: ${lang.name}`);
            });
            console.log('');
            passed++;
        } else {
            console.log('❌ FAILED');
            console.log(`   Expected 5 languages, got ${languages.length}\n`);
            failed++;
        }
    } catch (error) {
        console.log('❌ FAILED');
        console.log(`   Error: ${error.message}\n`);
        failed++;
    }

    // Summary
    console.log('═══════════════════════════════════════');
    console.log(`📊 Test Results: ${passed} passed, ${failed} failed`);
    console.log('═══════════════════════════════════════\n');

    if (failed === 0) {
        console.log('🎉 All tests passed!');
        process.exit(0);
    } else {
        console.log('⚠️  Some tests failed. Please check the errors above.');
        process.exit(1);
    }
}

runTests().catch(error => {
    console.error('💥 Test suite crashed:', error);
    process.exit(1);
});
