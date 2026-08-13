/**
 * Smart Vending Machine Logic Engine
 * Server-Authoritative Logic Evaluator for Input -> Condition -> Output
 */

const PRODUCTS = {
  'orange-juice': {
    id: 'orange-juice',
    name: 'น้ำส้ม',
    price: 15,
    icon: '🍊',
    color: '#ff9f43'
  },
  'bubble-tea': {
    id: 'bubble-tea',
    name: 'ชามุก',
    price: 20,
    icon: '🧋',
    color: '#a855f7'
  },
  'coffee': {
    id: 'coffee',
    name: 'กาแฟ',
    price: 25,
    icon: '☕',
    color: '#e17055'
  }
};

const ALLOWED_MONEY_VALUES = [10, 15, 20, 25, 30, 40, 50];

/**
 * Evaluates the input from a student controller against the vending machine conditions.
 * @param {Object} rawInput 
 * @param {number} rawInput.money - Amount of money inserted
 * @param {boolean} rawInput.isMember - Member status boolean
 * @param {string} rawInput.productId - Selected product ID
 * @returns {Object} Full result payload including condition trace and summary
 */
function processVendingInput(rawInput) {
  const money = Number(rawInput?.money) || 0;
  const isMember = Boolean(rawInput?.isMember);
  const productId = String(rawInput?.productId || '').trim();

  const product = PRODUCTS[productId] || null;

  // Track raw input for transparency
  const inputData = {
    money,
    isMember,
    productId,
    productName: product ? product.name : 'ไม่ระบุ'
  };

  // If product invalid
  if (!product) {
    return {
      success: false,
      input: inputData,
      product: null,
      change: 0,
      stamp: 0,
      missingMoney: 0,
      message: 'กรุณาเลือกสินค้าที่ถูกต้อง',
      conditionTrace: [
        {
          label: 'สินค้าอยู่ในตู้',
          expression: `PRODUCTS['${productId}'] !== undefined`,
          actualValue: 'ไม่พบสินค้า',
          expectedValue: 'สินค้าถูกต้อง',
          result: false
        }
      ],
      booleanSummary: 'FALSE'
    };
  }

  // Step 1: Product Selection match check
  const step1 = {
    label: `เลือกสินค้า = ${product.name}`,
    expression: `productId === '${product.id}'`,
    actualValue: product.name,
    expectedValue: product.name,
    result: true
  };

  // Step 2: Money condition check (money >= price)
  const isMoneySufficient = money >= product.price;
  const missingMoney = isMoneySufficient ? 0 : product.price - money;
  const step2 = {
    label: `จำนวนเงิน (${money}฿) >= ราคา (${product.price}฿)`,
    expression: `money (${money}) >= price (${product.price})`,
    actualValue: `${money} บาท`,
    expectedValue: `>= ${product.price} บาท`,
    result: isMoneySufficient
  };

  // Step 3: Member condition check for Stamp bonus (specifically for Bubble Tea or member status)
  const isMemberTrue = isMember === true;
  const step3 = {
    label: `สมาชิก == TRUE (โบนัสแสตมป์)`,
    expression: `isMember === true`,
    actualValue: isMember ? 'TRUE' : 'FALSE',
    expectedValue: 'TRUE',
    result: isMemberTrue
  };

  const conditionTrace = [step1, step2, step3];

  if (!isMoneySufficient) {
    return {
      success: false,
      input: inputData,
      product: {
        id: product.id,
        name: product.name,
        price: product.price,
        icon: product.icon
      },
      change: 0,
      stamp: 0,
      missingMoney: missingMoney,
      message: `จำนวนเงินไม่เพียงพอ (ต้องการเพิ่มอีก ${missingMoney} บาท)`,
      conditionTrace,
      booleanSummary: `[สินค้า == ${product.name} (TRUE)] AND [เงิน >= ${product.price} (FALSE)] => FALSE (ไม่จ่ายสินค้า)`
    };
  }

  // Purchase is successful
  const change = money - product.price;

  // Stamp bonus logic: If product is Bubble Tea and student is Member
  const earnedStamp = (product.id === 'bubble-tea' && isMemberTrue) ? 1 : 0;

  let message = '';
  if (product.id === 'bubble-tea') {
    if (isMemberTrue) {
      message = `ซื้อสำเร็จ! รับชามุก + แสตมป์สะสม 1 ดวง ${change > 0 ? `(เงินทอน ${change} บาท)` : ''}`.trim();
    } else {
      message = `ซื้อสำเร็จ! รับชามุก ${change > 0 ? `(เงินทอน ${change} บาท)` : ''} [ไม่ได้รับแสตมป์ เนื่องจาก สมาชิก = FALSE]`.trim();
    }
  } else {
    message = `ซื้อสำเร็จ! รับ${product.name} ${change > 0 ? `(เงินทอน ${change} บาท)` : ''}`.trim();
  }

  let booleanSummary = '';
  if (product.id === 'bubble-tea') {
    booleanSummary = `[ชามุก (TRUE)] AND [เงิน >= 20 (TRUE)] AND [สมาชิก (TRUE)] => ${earnedStamp ? 'TRUE (รับชามุก + แสตมป์)' : 'TRUE สินค้า / FALSE แสตมป์'}`;
  } else {
    booleanSummary = `[${product.name} (TRUE)] AND [เงิน >= ${product.price} (TRUE)] => TRUE (จ่ายสินค้า${change > 0 ? ` + ทอน ${change}฿` : ''})`;
  }

  return {
    success: true,
    input: inputData,
    product: {
      id: product.id,
      name: product.name,
      price: product.price,
      icon: product.icon
    },
    change,
    stamp: earnedStamp,
    missingMoney: 0,
    message,
    conditionTrace,
    booleanSummary
  };
}

module.exports = {
  PRODUCTS,
  ALLOWED_MONEY_VALUES,
  processVendingInput
};
