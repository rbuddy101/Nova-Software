const bytenode = require('bytenode');
const v8 = require('v8');
exports.console = {
    log: function (message) {
        setTimeout(function() {
        process.send({
            type: 'log',
            msg: message
        })
    }, 0);
    },
    error: function (message) {
        setTimeout(function() {
        process.send({
            type: 'err',
            msg: message
        })
    }, 0);
    },
    error: function (message) {
        setTimeout(function() {
        process.send({
            type: 'log',
            msg: message
        })
    }, 0);
    },
    info: function (message) {
        setTimeout(function() {
        process.send({
            type: 'log',
            msg: message
        })
    }, 0);
    }
};

