const bytenode = require('bytenode');
const v8 = require('v8');
var tough = require("tough-cookie")

module.exports = class CookieJar {
    constructor (){
        this.cookies = {}
    }

    setCookieSync(cookieString){
        var cookie = tough.parse(cookieString);

        this.cookies[cookie.key] = cookie;
    }

    updateCookies(){
        for (const cookieName in this.cookies) {
            var cookie = this.cookies[cookieName];
            var expired = false;

            if(cookie.expires != "Infinity")
                expired = cookie.expired.getTime() < Date.now();

        }
    }

    getCookieStringSync(){
        var cookieString = "";

        for (const cookieName in this.cookies) {
			if (this.cookies[cookieName].value != "" && this.cookies[cookieName].value != `""`) {
				cookieString += `${cookieName}=${this.cookies[cookieName].value}; `
			}
            // cookieString += `${cookieName}=${this.cookies[cookieName].value}; `
        }
        return cookieString.trim()
    }

    setCookieValue(key, value){
        if(this.cookies[key]){
            this.cookies[key].value = value;
        } else {
            this.setCookieSync(`${key}=${value}`);
        }
    }

    getCookie(key){
        return this.cookies[key]
    }

    hasCookie(key){
        return this.cookies[key] != null
    }

    getCookieValue(key){
        if(!this.cookies[key])
            return null;
        return this.cookies[key].value
    }

    getCookiesObject(){
        var cookiesObj = [];
        for (const cookieName in this.cookies) {
			if (this.cookies[cookieName].value != "" && this.cookies[cookieName].value != `""`) {
                cookiesObj.push({
                    name: cookieName,
                    value: this.cookies[cookieName].value
                })
			}
        }
        return cookiesObj;
        var cookiesArr = profile.cookieString.split(";")
        //console.log(cookiesArr)
        if (cookiesArr.length == 0) {
            console.log('No login cookies found')
            profile.cookies_used_successfully = 'Logged Out'
            return {
                status: 'failed'
            }
        }
        for (let cookie of cookiesArr) {
            if (cookie == "")
                continue

            try {
                var obj = cookie.split(/[;] */).reduce(function (result, pairStr) {
                    var arr = pairStr.split('=');
                    if (arr.length === 2) {
                        result = {
                            'name': arr[0],
                            'value': arr[1]
                        }

                    } else if (arr.length === 3) {
                        result = {
                            'name': arr[0],
                            'value': (arr[1] + "=" + arr[2])
                        }
                    } else if (arr.length === 3) {
                        result = {
                            'name': arr[0],
                            'value': (arr[1] + "=" + arr[2] + "=" + arr[3])
                        }
                    } else if (arr.length === 4) {
                        result = {
                            'name': arr[0],
                            'value': (arr[1] + "=" + arr[2] + "=" + arr[3] + "=" + arr[4])
                        }
                    }
                    try {
                        result['value'] = JSON.parse(result['value'])
                    } catch (error) {}
                    return result;
                }, {});

            } catch (error) {

            }
        }
        return {
            status: 'success',
            cookiesObject: obj
        }
    }
}