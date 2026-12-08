"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rates = void 0;
var rates;
(function (rates) {
    rates.LEVEL_SCALE_FACTOR = 200.00;
    rates.COWORK_PER_HOUR = 13.00;
    rates.COWORK_PER_MS = (rates.COWORK_PER_HOUR / 3600000);
    rates.PER_REACT = 7.00;
})(rates || (exports.rates = rates = {}));
exports.default = rates;
