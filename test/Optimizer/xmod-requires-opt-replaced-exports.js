/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// RUN: %hermesc -O -dump-ir -Xdump-functions=requireAll %s | %FileCheckOrRegen --match-full-lines %s
// RUN: %hermesc -O4 -dump-ir -Xdump-functions=requireAll %s | %FileCheckOrRegen --match-full-lines %s

// Tests which modules the Metro require optimization can cache the exports of.
// A call that requires a module which may replace `module.exports` after
// another module could have seen it must not have [metro-require].

// Assigned before anything else runs, so it can be cached.
define($SHBuiltin.moduleFactory(
  0,
  function (global, require, importDefault, importAll, module, exports) {
    module.exports = function () {};
    require(100);
  }));

// Only adds properties to its exports, so it can be cached.
define($SHBuiltin.moduleFactory(
  1,
  function (global, require, importDefault, importAll, module, exports) {
    require(100);
    exports.x = 1;
    module.exports.y = 2;
  }));

// Object literals with accessors and methods don't run any code.
define($SHBuiltin.moduleFactory(
  2,
  function (global, require, importDefault, importAll, module, exports) {
    module.exports = {
      get a() {
        return require(100);
      },
      b() {},
      c: 1,
    };
  }));

// Captured by a nested function, which may assign it at any time.
define($SHBuiltin.moduleFactory(
  3,
  function (global, require, importDefault, importAll, module, exports) {
    module.exports = function () {
      module.exports = null;
    };
  }));

// Assigned after a call.
define($SHBuiltin.moduleFactory(
  4,
  function (global, require, importDefault, importAll, module, exports) {
    module.exports = require(100);
  }));

// Assigned after a property access, which may call a getter.
define($SHBuiltin.moduleFactory(
  5,
  function (global, require, importDefault, importAll, module, exports) {
    module.exports = {fetch: global.fetch};
  }));

// Assigned after a computed key is converted, which may call toString().
define($SHBuiltin.moduleFactory(
  6,
  function (global, require, importDefault, importAll, module, exports) {
    module.exports = {[global]: 1};
  }));

// The same, with a key that becomes a literal in the IR when self() is
// inlined. Only -O4 then merges the assignment back into the first block.
define($SHBuiltin.moduleFactory(
  7,
  function (global, require, importDefault, importAll, module, exports) {
    function self() {
      return this;
    }
    module.exports = {[self()]: 1};
  }));

// Assigned after defining a property of an object that isn't an object
// literal, here the prototype of a class.
define($SHBuiltin.moduleFactory(
  8,
  function (global, require, importDefault, importAll, module, exports) {
    class A {
      m() {}
    }
    module.exports = A;
  }));

// Assigned on a branch.
define($SHBuiltin.moduleFactory(
  9,
  function (global, require, importDefault, importAll, module, exports) {
    if (global) {
      module.exports = null;
    }
  }));

// Assigned through a computed key, which may call toString() first.
define($SHBuiltin.moduleFactory(
  10,
  function (global, require, importDefault, importAll, module, exports) {
    module[global] = null;
  }));

// Uses another property of the module object, which may be an accessor.
define($SHBuiltin.moduleFactory(
  11,
  function (global, require, importDefault, importAll, module, exports) {
    exports.hot = module.hot;
  }));

// The module object escapes through its own exports.
define($SHBuiltin.moduleFactory(
  12,
  function (global, require, importDefault, importAll, module, exports) {
    module.exports = module;
  }));

// The module object is reachable through `arguments`.
define($SHBuiltin.moduleFactory(
  13,
  function (global, require, importDefault, importAll, module, exports) {
    exports.args = arguments;
  }));

// The module object is reachable through a rest parameter.
define($SHBuiltin.moduleFactory(
  14,
  function (global, require, ...rest) {
    global.rest = rest;
  }));

// Every unsigned 32-bit integer is a valid module ID, and this one can be
// cached.
define($SHBuiltin.moduleFactory(
  4294967295,
  function (global, require, importDefault, importAll, module, exports) {
    exports.x = 1;
  }));

// Requires each of the modules above, and one that isn't defined here.
define($SHBuiltin.moduleFactory(
  200,
  function requireAll(global, require) {
    require(0);
    require(1);
    require(2);
    require(3);
    require(4);
    require(5);
    require(6);
    require(7);
    require(8);
    require(9);
    require(10);
    require(11);
    require(12);
    require(13);
    require(14);
    require(4294967295);
    require(300);
  }));

// Auto-generated content below. Please do not modify manually.

// CHECK:function requireAll(global: any, require: any): undefined
// CHECK-NEXT:%BB0:
// CHECK-NEXT:  %0 = LoadParamInst (:any) %require: any
// CHECK-NEXT:  %1 = CallInst [metro-require] (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 0: number
// CHECK-NEXT:  %2 = CallInst [metro-require] (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 1: number
// CHECK-NEXT:  %3 = CallInst [metro-require] (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 2: number
// CHECK-NEXT:  %4 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 3: number
// CHECK-NEXT:  %5 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 4: number
// CHECK-NEXT:  %6 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 5: number
// CHECK-NEXT:  %7 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 6: number
// CHECK-NEXT:  %8 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 7: number
// CHECK-NEXT:  %9 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 8: number
// CHECK-NEXT:  %10 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 9: number
// CHECK-NEXT:  %11 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 10: number
// CHECK-NEXT:  %12 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 11: number
// CHECK-NEXT:  %13 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 12: number
// CHECK-NEXT:  %14 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 13: number
// CHECK-NEXT:  %15 = CallInst (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 14: number
// CHECK-NEXT:  %16 = CallInst [metro-require] (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 4294967295: number
// CHECK-NEXT:  %17 = CallInst [metro-require] (:any) %0: any, empty: any, false: boolean, empty: any, undefined: undefined, undefined: undefined, 300: number
// CHECK-NEXT:        ReturnInst undefined: undefined
// CHECK-NEXT:function_end
