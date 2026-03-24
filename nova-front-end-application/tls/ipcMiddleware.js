const bytenode = require('bytenode');
const v8 = require('v8');
const uuid = require("uuid/v4")

const {
    fork
} = require("child_process");


module.exports.init = function () {
    if(global.proteusTLSMiddleware){
        return global.proteusTLSMiddleware //init already done
    }
    
    var promises = {};

    var ipc = fork(__dirname + "/ipcMiddlewareClient", [],{
        silent:false,
        env:{
            UV_THREADPOOL_SIZE:1024
        }
    });

    //The following might be used for debugging
    /**
    ipc.on("disconnect", function (err) {
        console.log("disconnect", err)
    })

    ipc.on("error", function (err) {
        console.log("error", err)
    })

    ipc.on("errorMsg", function (err) {
        console.log("errorMsg", err)
    })

    ipc.on("exit", function (err) {
        console.log("exit", err)
    })

    ipc.stdout.on("data", function (data) {
        console.log("stdout", data.toString())
    })

    ipc.stderr.on("data", function (data) {
        console.log("stderr", data.toString())
    })
    **/

    ipc.on("message", function (msg) {
        switch (msg.type) {
            case "resolve":
                promises[msg.id].resolve(msg.data)
                promises[msg.id] = null;
                break;

            case "reject":
                promises[msg.id].reject(msg.data)
                promises[msg.id] = null;
                break;
        
            default:
                break;
        }
    })

    function executeFunction(data, func){
        var id = uuid();

        ipc.send({
            id:id,
            function:func,
            data:data
        })
        
        let resolve, reject;

        let promise = new Promise(function (res, rej)  {
            resolve = res;
            reject = rej;
        });

        promises[id] = {
            resolve, reject
        }

        return promise;
    }

    global.proteusTLSMiddleware = class NAPIMiddleware {
        static initClient(config) {
            return executeFunction(config, "initClient")            
        }

        static changeProxy(config) {
            return executeFunction(config, "changeProxy")
        }

        static cancelRequests(config) {            
            return executeFunction(config, "cancelRequests")
        }

        static request(config) {
            return executeFunction(config, "request")
        }
    }
    return global.proteusTLSMiddleware
}
