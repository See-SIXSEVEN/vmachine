const assert = require('assert');
const { processVendingInput } = require('../server/vendingLogic');

console.log('🧪 Starting Smart Vending Machine Logic Tests...\n');

let total = 0;
let passed = 0;

function runTest(testName, input, expected) {
  total++;
  process.stdout.write(`Test ${total}: ${testName} ... `);
  const result = processVendingInput(input);

  try {
    if (expected.success !== undefined) {
      assert.strictEqual(result.success, expected.success, `Expected success to be ${expected.success}`);
    }
    if (expected.change !== undefined) {
      assert.strictEqual(result.change, expected.change, `Expected change to be ${expected.change}`);
    }
    if (expected.stamp !== undefined) {
      assert.strictEqual(result.stamp, expected.stamp, `Expected stamp to be ${expected.stamp}`);
    }
    if (expected.missingMoney !== undefined) {
      assert.strictEqual(result.missingMoney, expected.missingMoney, `Expected missingMoney to be ${expected.missingMoney}`);
    }
    console.log('✅ PASSED');
    passed++;
  } catch (err) {
    console.log('❌ FAILED');
    console.error('   ', err.message);
    console.log('   Actual Result:', result);
  }
}

// TEST 01
runTest('Orange Juice (15฿) + Money 15฿', 
  { money: 15, isMember: false, productId: 'orange-juice' },
  { success: true, change: 0, stamp: 0 }
);

// TEST 02
runTest('Orange Juice (15฿) + Money 20฿', 
  { money: 20, isMember: false, productId: 'orange-juice' },
  { success: true, change: 5, stamp: 0 }
);

// TEST 03
runTest('Bubble Tea (20฿) + Money 20฿ + Member TRUE', 
  { money: 20, isMember: true, productId: 'bubble-tea' },
  { success: true, change: 0, stamp: 1 }
);

// TEST 04
runTest('Bubble Tea (20฿) + Money 20฿ + Member FALSE', 
  { money: 20, isMember: false, productId: 'bubble-tea' },
  { success: true, change: 0, stamp: 0 }
);

// TEST 05
runTest('Bubble Tea (20฿) + Money 15฿ (Insufficient)', 
  { money: 15, isMember: false, productId: 'bubble-tea' },
  { success: false, missingMoney: 5 }
);

// TEST 06
runTest('Coffee (25฿) + Money 25฿', 
  { money: 25, isMember: false, productId: 'coffee' },
  { success: true, change: 0 }
);

// TEST 07
runTest('Coffee (25฿) + Money 50฿', 
  { money: 50, isMember: false, productId: 'coffee' },
  { success: true, change: 25 }
);

// TEST 08
runTest('Coffee (25฿) + Money 20฿ (Insufficient)', 
  { money: 20, isMember: false, productId: 'coffee' },
  { success: false, missingMoney: 5 }
);

console.log(`\nResults: ${passed}/${total} tests passed.`);
if (passed === total) {
  console.log('🎉 All logic unit tests passed successfully!\n');
  process.exit(0);
} else {
  console.log('❌ Some tests failed.');
  process.exit(1);
}
