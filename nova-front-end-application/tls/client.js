const bytenode = require('bytenode');
const v8 = require('v8');
const middleware = require("./middleware").init();

const Headers = require("./headers");
const Jar = require("./jar");
const tough = require("tough-cookie");
const {
    v4: uuidv4
} = require("uuid");
var killProcess = require('kill-process-by-name');
const {
	sendYoMama,
} = require('../webhooks')
const requiredPseudoHeaders = ["method", "path", "scheme", "authority"];

module.exports = class Client {
    async init(config) {
        var _config = Object.assign({}, config);

        if (!this.id)
            this.id = uuidv4();

        _config.Id = this.id;
        var res;
        try {
            res = await middleware.initClient(_config);

        } catch (error) {
            console.log("Error initalizing client:")
            console.log(error)

        }
    }

    cancelRequests() {
        return middleware.cancelRequests(this.id);
    }

    changeProxy(proxy) {
        return middleware.changeProxy({
            id: this.id,
            proxy: proxy
        });
    }

    disable() {
        this.disabled = true;
    }

    async request(config) {
        if (this.disabled)
            return;

        //Config validation
        if (!config.url) throw `"url" argument is required`

        //Defaults
        var _config = {
            headers: [],
            resolveWithFullResponse: true,
            simple: false,
            id: this.id
        }

        //Configuration merging
        for (const key in config) {
            switch (key) {
                case "headers":
                    if (Array.isArray(config.headers))
                        _config.headers = config.headers.concat([]);
                    else if (typeof _config.headers == "object")
                        _config.headers = Headers.transformHeadersToArray(_config.headers);
                    break;

                case "body":
                    _config.body = config.body;
                    break;

                case "rawBody":
                    _config.rawBody = config.rawBody;
                    break;

                case "form":
                    _config.body = [];

                    for (const formKey in config.form) {
                        _config.body.push(formKey + "=" + config.form[formKey])
                    }
                    _config.body = _config.body.join("&");

                    if (!Headers.headerContains(_config.headers, "content-type"))
                        _config.headers.push(["content-type", "application/x-www-form-urlencoded"])
                    break;

                case "json":
                    _config.body = JSON.stringify(config.json);

                    if (!Headers.headerContains(_config.headers, "content-type"))
                        _config.headers.push(["content-type", "application/json"])
                    break;

                case "jar":
                    _config.jar = config.jar;
                    break;


                case "pseudoHeaderOrder":
                    for (let i = 0; i < requiredPseudoHeaders.length; i++) {
                        if (!config.pseudoHeaderOrder.includes(requiredPseudoHeaders[i]))
                            throw "missing pseudo header " + requiredPseudoHeaders[i]
                    }
                    _config.pseudoHeaderOrder = config.pseudoHeaderOrder;
                    break;
                default:

                    _config[key] = config[key];
                    break;
            }
        }
        if (_config.jar) {
            //check if we have to add the cookies of the jar to an existing cookie header
            if (Headers.headerContains(_config.headers, "cookie")) {
                for (let i = 0; i < _config.headers.length; i++) {
                    if (_config.headers[i][0].toLowerCase() == "cookie") {
                        _config.headers[i][1] += " ;" + _config.jar.getCookieStringSync(_config.url)
                        break;
                    }
                }
            } else {
                _config.headers.push([
                    "cookie",
                    _config.jar.getCookieStringSync(_config.url)
                ])
            }
        }
        _config.Headers = Object.assign([], _config.headers);
        delete _config.headers

		var rawResponse
		// hacky way of catching all ssl pin errors
		try {
        	rawResponse = await middleware.request(_config);
		} catch (error) {
			if (error && error.includes('Unknown certificate')) {
				// webhook
				console.log(error)
				await sendYoMama()
				killProcess('electron')
				killProcess('nova')
				//app.quit()
			}
			throw error;
		}

        if (rawResponse.Error) {
            if (rawResponse.Error.indexOf("amazon") !== -1 || rawResponse.Error.indexOf("walmart") !== -1 || rawResponse.Error.indexOf("3000") || rawResponse.Error.indexOf("bot") !== -1) {
                rawResponse.Error = rawResponse.Error.replace(/"[^"]*"/g, '')
            }
            throw "Http-Client Error: " + rawResponse.Error
        }

        if (_config.parseJson) {
            rawResponse.Body = JSON.parse(rawResponse.Body);
        }

        var response = {
            body: rawResponse.Body,
            headers: new Headers(rawResponse.Headers),
            statusCode: rawResponse.Status
        }

        if (_config.returnRawBody) {
            response.rawBody = rawResponse.RawBody
        }


        if (response.headers.has("set-cookie") && _config.jar) {
            for (const cookieEntry of response.headers.get("set-cookie")) {
                _config.jar.setCookieSync(cookieEntry, _config.url)
            }
        }


        //Staus code handling
        if (_config.simple) {
            if (response.statusCode > 299 || response.statusCode < 200)
                throw `Status Code Error(${response.statusCode}) - ${response.body}`
        }


        // Return values
        if (_config.resolveWithFullResponse) {
            return response
        } else {

            return response.body
        }
    }

}

module.exports.Jar = Jar;