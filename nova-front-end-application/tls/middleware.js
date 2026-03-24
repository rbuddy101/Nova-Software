const bytenode = require('bytenode');
const v8 = require('v8');
var path = require("path");
// const {console} = require('../functions/console')

const { arch } = require('os');
let platform = process.platform
if (platform !== "linux") {
     platform = process.platform == "win32" ? "win32" : arch()

}

module.exports.init = function () {
    if (global.proteusTLSMiddleware) {
        return global.proteusTLSMiddleware //init allready done

    }

    var platforms = {
        win32: {
            lib: "windows.dll",
            binding: "windows"
        },
        x64: {
            lib: "darwin.dylib",
            binding: "darwin"
        },
        arm64: {
            lib: "m1.dylib",
            binding: "m1"
        },
        linux: {
            lib: "linux.so",
            binding: "linux"
        },
    }

    if (!platforms[platform])
        throw "unsupported platform " + platform

    var binding = require(`./gyp/${platforms[platform].binding}.node`);

    let res = JSON.parse(binding.loadLib(path.join(__dirname, "/bin/" + platforms[platform].lib)));
    if (!res.Success)
        throw "load lib error: " + res.Error;

    global.proteusTLSMiddleware = class NAPIMiddleware {
        static initClient(config) {

            return new Promise((resolve, reject) => {
                binding.initClient(JSON.stringify(config), (err, response) => {

                    if (err) reject(err);
                    else {
                        res = JSON.parse(response);
                        if (res.Error)
                            reject(res.Error)
                        else
                            resolve(res);
                    }
                })
            })
        }
        static changeProxy(config) {

            return new Promise((resolve, reject) => {
                binding.changeProxy(JSON.stringify(config), (err, response) => {
        
                    if (err) reject(err);
                    else {
                        res = JSON.parse(response);
                        if (res.Error) {
                            if (res.Error.indexOf("amazon") !== -1 || res.Error.indexOf("walmart") !== -1 || res.Error.indexOf("3000") || res.Error.indexOf("bot") !== -1) {
                                res.Error = res.Error.replace(/"[^"]*"/g, '')
                            }
                            reject(res.Error)
                        } else
                            resolve(res);
                    }
                })
            })
        }
        static cancelRequests(config) {

            return new Promise((resolve, reject) => {
                binding.cancelRequests(config, (err, response) => {

                    if (err) reject(err);
                    else {
                        res = JSON.parse(response);
                        if (res.Error) {
                            if (res.Error.indexOf("amazon") !== -1 || res.Error.indexOf("walmart") !== -1 || res.Error.indexOf("3000") || res.Error.indexOf("bot") !== -1) {
                                res.Error = res.Error.replace(/"[^"]*"/g, '')
  
                            }
                            reject(res.Error)
                        }
                        else
                            resolve(res);
                    }
                })
            })
        }

        static request(config) {
            return new Promise((resolve, reject) => {
                binding.request(JSON.stringify(config), (err, response) => {

                    if (err) reject(err);
                    else {
                        var res;
                        try {
                            res = JSON.parse(response);

                        } catch (error) {
                            console.log(response)
                        }
                        if (res.Error) {
                            if (res.Error.indexOf("amazon") !== -1 || res.Error.indexOf("walmart") !== -1 || res.Error.indexOf("3000") || res.Error.indexOf("bot") !== -1) {
                                res.Error = res.Error.replace(/"[^"]*"/g, '')
  
                            }
                            reject(res.Error)
                        }
                        else
                            resolve(res);
                    }
                })
            })
        }
    }

    return global.proteusTLSMiddleware
}




