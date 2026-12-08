"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
class TaskManager {
    constructor(running = true, sync = false) {
        this._global_tid = 0;
        this._pending_tid = null;
        this._tasks = {};
        this._proms = {};
        // this._running = running
        this.running = running;
        this.sync = sync;
    }
    set running(value) {
        let continuing = (value == true && this._running == false);
        this._running = value;
        if (continuing) {
            this._advance(this._pending_tid);
            this._pending_tid = null;
        }
    }
    get running() {
        return this._running;
    }
    _advance(tid) {
        return __awaiter(this, void 0, void 0, function* () {
            // console.log("ADVANCING!!!")
            let this_task = this._tasks[tid];
            let this_prom = this._proms[tid];
            if (this_task) {
                if (!this.sync) {
                    var result = yield this_task();
                    this_prom(result);
                }
                else {
                    this_task().then(result => {
                        this_prom(result);
                    });
                }
            }
            delete this._tasks[tid];
            delete this._proms[tid];
            if (this._running && Object.keys(this._tasks).length > 0) {
                var next_tid = String(Number(tid) + 1);
                this._advance(next_tid);
            }
        });
    }
    add(task) {
        // let task: Promise<void> = ((typeof(raw_task) == "function") ? raw_task() : raw_task)
        let tid = String(this._global_tid);
        this._global_tid += 1;
        this._tasks[tid] = task;
        var prom = new Promise((resolve, reject) => {
            this._proms[tid] = resolve;
        });
        if (Object.keys(this._tasks).length == 1) {
            if (this._running) {
                this._advance(tid);
            }
        }
        if (!this._running && this._pending_tid == null) {
            this._pending_tid = tid;
        }
        return prom;
    }
}
exports.default = TaskManager;
