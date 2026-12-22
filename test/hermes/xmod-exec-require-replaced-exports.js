/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

// RUN: %hermes -O -target=HBC -emit-binary -out=%t %s && %hermes -O -b %t | %FileCheck --match-full-lines %s
// RUN: %hermes -O -Xmetro-require=false -target=HBC -emit-binary -out=%t %s && %hermes -O -b %t | %FileCheck --match-full-lines %s
// RUN: %shermes -exec %s | %FileCheck --match-full-lines %s

// Tests that the Metro require optimization preserves CommonJS semantics when
// a module replaces `module.exports` after another module may have seen it.

var factories = [];
var modules = [];

function define(factory, id) {
  factories[id] = factory;
}

function metroRequire(id) {
  'noinline';
  var mod = modules[id];
  if (!mod) {
    mod = modules[id] = {exports: {}};
    factories[id](
      undefined, metroRequire, undefined, undefined, mod, mod.exports);
  }
  return mod.exports;
}

// A cycle: module 0 requires module 1 while loading, then replaces its exports.
define($SHBuiltin.moduleFactory(
  0,
  function (global, require, importDefault, importAll, module, exports) {
    require(1);
    module.exports = function A() {};
  }), 0);

// Module 1 requires module 0 during the cycle, and again later.
define($SHBuiltin.moduleFactory(
  1,
  function (global, require, importDefault, importAll, module, exports) {
    exports.early = require(0);
    exports.getA = function () {
      return require(0);
    };
  }), 1);

// Enter the cycle from outside a module. A CallRequire that enters it caches
// the final exports of module 0 when it returns.
metroRequire(0);
print('cycle:', typeof metroRequire(1).early, typeof metroRequire(1).getA());
// CHECK-LABEL: cycle: object function

// A function that replaces itself the first time it is called, as several
// Babel runtime helpers do.
define($SHBuiltin.moduleFactory(
  2,
  function (global, require, importDefault, importAll, module, exports) {
    function helper() {
      module.exports = function specialized() {
        return 'specialized';
      };
      return 'setup';
    }
    module.exports = helper;
  }), 2);

define($SHBuiltin.moduleFactory(
  3,
  function (global, require, importDefault, importAll, module, exports) {
    exports.callHelper = function () {
      return require(2)();
    };
  }), 3);

print('late:', metroRequire(3).callHelper(), metroRequire(3).callHelper());
// CHECK-NEXT: late: setup specialized

// A module object that escapes, and is written to by another function.
function replaceExports(mod) {
  'noinline';
  return function () {
    mod.exports = 'replaced';
  };
}

define($SHBuiltin.moduleFactory(
  4,
  function (global, require, importDefault, importAll, module, exports) {
    exports.replace = replaceExports(module);
  }), 4);

define($SHBuiltin.moduleFactory(
  5,
  function (global, require, importDefault, importAll, module, exports) {
    exports.get = function () {
      return require(4);
    };
  }), 5);

var get = metroRequire(5).get;
get().replace();
print('escape:', get());
// CHECK-NEXT: escape: replaced
