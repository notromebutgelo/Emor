---
name: tdd
description: Test-Driven Development protocol: Red-Green-Refactor cycle, AAA test structuring, boundary testing, mock strategy, and fast test execution.
---

# Test-Driven Development (TDD) Protocol

This skill enforces Test-Driven Development practices to ensure code correctness, robust test suites, and clean architecture.

## 1. The Red-Green-Refactor Cycle

1. **RED Phase (Write a Failing Test)**:
   - Before writing or modifying production code, write a unit test specifying the exact expected behavior or bug fix.
   - Run the test suite and verify that the new test fails as expected for the correct failure reason.

2. **GREEN Phase (Make It Pass)**:
   - Implement the minimum amount of production code necessary to satisfy the test requirement.
   - Re-run the test suite and verify that all tests pass cleanly.

3. **REFACTOR Phase (Optimize & Clean)**:
   - Refactor both production code and test code to eliminate duplication, enhance naming, and improve structure.
   - Continuously run the test suite to verify that refactoring introduces no regressions.

## 2. Test Organization: AAA Pattern (Arrange-Act-Assert)

Structure every unit test explicitly into three distinct steps:
```typescript
test('should compute total price with discount correctly', () => {
  // 1. ARRANGE
  const cart = new ShoppingCart();
  cart.addItem({ price: 100, quantity: 2 });
  const discountCode = 'SUMMER10';

  // 2. ACT
  const total = cart.calculateTotal(discountCode);

  // 3. ASSERT
  expect(total).toBe(180);
});
```

## 3. Boundary & Negative Test Coverage
- **Happy Path**: Test standard valid inputs and expected successful execution paths.
- **Boundary Conditions**: Test minimum, maximum, empty (`""`, `[]`, `{}`), and zero values.
- **Negative Testing & Errors**: Test invalid inputs, malformed parameters, unauthorized states, and verify that expected custom exceptions or error envelopes are thrown.

## 4. Test Isolation & Fast Execution
- **Independent Execution**: Tests must not rely on execution order or state left behind by preceding tests.
- **Cleanup & Teardown**: Reset stubs, mocks, database tables, or temporary filesystem state in `afterEach` / `teardown` hooks.
- **Prudent Mocking**: Mock external network dependencies and heavy IO operations, but avoid over-mocking internal domain logic.
