"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const luxon_1 = require("luxon");
const startTime = luxon_1.DateTime.now();
print("DateTime: ", startTime.toObject({
    includeConfig: true,
}));
print("DateTime.zone: ", startTime.zone.name);
