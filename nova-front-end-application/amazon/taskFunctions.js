const bytenode = require('bytenode');
const v8 = require('v8');
module.exports = {
    convertProxy,
    getTaskCookies
}
const timer = function(ms){return new Promise(function(res){setTimeout(res, ms);})}

function convertProxy(proxy) {
    if(proxy && proxy != 'local' && proxy != ''){
        let ch = ':'; // Character to split by
        let proxy_found = proxy.split(ch).length - 1; // Counts the instances of ":" in the string
        if (proxy_found === 1) { // If there's only 1 ":" then nothingn has to be done
            // Heres the proxy format for the cluster
            return ('http://' + proxy)
        } else if (proxy_found === 3) { // If there's 3 ":" then it's a user:pass proxy and we need to reformat it
            split_proxy_ip = proxy.split(":") // Split the string by ":" and we then index this new array to reformat the proxy
            proxy_ip = split_proxy_ip[0]
            proxy_port = split_proxy_ip[1]
            proxy_user = split_proxy_ip[2]
            proxy_pass = split_proxy_ip[3]
            // Heres the proxy format for the cluster
            //console.log('Convert Proxy Returned: ' + 'http://' + proxy_user + ':' + proxy_pass + '@' + proxy_ip + ':' + proxy_port)
            return ('http://' + proxy_user + ':' + proxy_pass + '@' + proxy_ip + ':' + proxy_port)
        }else{
            return proxy;
        }
    }else{
        return proxy;
    }
}

async function getTaskCookies(page, task) {
    cookiesArr = task.cookiesObject; // parses the cookie object
    if (cookiesArr.length !== 0) {
        for (let cookie of cookiesArr) {
            await page.setCookie(cookie) // assigns the cookie to the page
        }
        console.log('Task Cookies Used')
        task.cookies_used_successfully = true
        return {
            status: 'success'
        }
    } else {
        console.log('Taks Cookies Failed')
        task.cookies_used_successfully = false
        return {
            status: 'failed'
        }
    }
}