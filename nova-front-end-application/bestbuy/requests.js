const bytenode = require('bytenode');
const v8 = require('v8');
const fetch = require('node-fetch');
const cheerio = require('cheerio');
const fs = require('fs');
const {
    convertProxy
} = require('./taskFunctions');
module.exports = {
    bestbuyATC
}
const httpsProxyAgent = require("https-proxy-agent");
const {
    updateTaskStatus
} = require('../main');
const { cookie } = require('request');
const timer = function(ms){return new Promise(function(res){setTimeout(res, ms);})};

async function bestbuyATC(task){
    try{
    res = await fetch("https://www.bestbuy.com/cart/api/v1/addToCart", {
        "headers": {
            "accept": "application/json",
            "accept-language": "en-US,en;q=0.9,la;q=0.8",
            "cache-control": "no-cache",
            "content-type": "application/json; charset=UTF-8",
            "pragma": "no-cache",
            "sec-ch-ua-mobile": "?1",
            "sec-fetch-dest": "empty",
            "sec-fetch-mode": "cors",
            "sec-fetch-site": "same-origin",
            "user-agent": task.billing_profile.user_agent.string,
            "cookie": task.billing_profile.cookieString
        },
        "referrer": `https://www.bestbuy.com/site/~/${task.sku}.p?skuId=${task.sku}`,
        "referrerPolicy": "strict-origin-when-cross-origin",
        "body": {"items":[{"skuId":`${task.sku}`}]},
        "method": "POST",
        "mode": "cors"
        });
    console.log('test')
    body = await res.text();
    fs.appendFile('temp.html',body,function(){})
    }catch(err){console.log(err)}
}