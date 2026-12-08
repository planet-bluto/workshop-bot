"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_TIME = void 0;
exports.rangeAutocomplete = rangeAutocomplete;
exports.rangeLength = rangeLength;
exports.rangeIntercept = rangeIntercept;
const ALL_TIME = () => ([0, Date.now()]);
exports.ALL_TIME = ALL_TIME;
function rangeAutocomplete(range) {
    var _a;
    return [range[0], ((_a = range[1]) !== null && _a !== void 0 ? _a : Date.now())];
}
function rangeLength(range) {
    const complete_range = rangeAutocomplete(range);
    const result = Math.abs(complete_range[1] - complete_range[0]);
    // print("rangeLength Result: ", range, result)
    return result;
}
function _calcRangeDelta(rangeA, rangeB, inRange) {
    return (rangeLength(rangeA) == 0 ? (inRange ? 1 : 0) : rangeLength(rangeA) / rangeLength(rangeB));
}
function rangeIntercept(innerRange, outerRange) {
    const c_innerRange = rangeAutocomplete(innerRange);
    // print("c_innerRange: ", c_innerRange)
    const c_outerRange = rangeAutocomplete(outerRange);
    // print("outerRange: ", outerRange)
    if (c_outerRange[1] == Infinity) {
        print("dont do that");
    }
    let outOfRange = [false, false];
    let finalRange = c_innerRange;
    let intercepts = true;
    if (c_innerRange[0] < c_outerRange[0]) {
        finalRange[0] = c_outerRange[0];
        outOfRange[0] = true;
    }
    if (c_innerRange[1] > c_outerRange[1]) {
        finalRange[1] = c_outerRange[1];
        outOfRange[1] = true;
    }
    if (c_innerRange[1] < c_outerRange[0] || c_innerRange[0] > c_outerRange[1]) {
        finalRange = [0, 0];
        intercepts = false;
    }
    const inRange = outOfRange.every(bool => !bool);
    const result = {
        outOfRange,
        inRange,
        intercepts,
        range: finalRange,
        outerDelta: _calcRangeDelta(finalRange, c_outerRange, intercepts),
        innerDelta: _calcRangeDelta(finalRange, c_innerRange, inRange)
    };
    // print("result: ", result)
    return result;
}
