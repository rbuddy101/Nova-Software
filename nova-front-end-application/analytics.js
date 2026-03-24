const bytenode = require('bytenode');
const v8 = require('v8');
const fetch = require('node-fetch');
let authinfo;
const ANALYTICS_BASE_URL = process.env.ANALYTICS_BASE_URL || "http://127.0.0.1:3000";


async function retrieveAuth(authinfopassed) {
    authinfo = authinfopassed;
}

async function storeAnalytics(task) {
    try {
        if(task.site == 'freebie'){
            analyticbody = `site=${task.site}&email=${task.settings.authinfo.email}&key=${task.settings.authinfo.key}&name=${task.item_name}&itemprice=${task.itemPrice}&sku=${task.sku}&quantity=${task.item_quantity}&img=${task.item_image}&acc=${task.billing_profile.email}&order=${task.orderID}&purchaseTotal=${task.finalPrice}&time=${Date.now()}&cloud=false&checkout_type=${task.checkout_type}&version=${task.settings.version}`
        }else{
            analyticbody = `site=${task.site}&email=${task.settings.authinfo.email}&key=${task.settings.authinfo.key}&name=${task.item_name}&itemprice=${task.current_price}&sku=${task.sku}&quantity=${task.item_quantity}&img=${task.item_image}&acc=${task.billing_profile.email}&order=${task.orderID}&purchaseTotal=${task.purchaseTotal}&time=${Date.now()}&cloud=false&checkout_type=${task.checkout_type}&version=${task.settings.version}`
        }
        fetch(`${ANALYTICS_BASE_URL}/api/postcheckout`, {
            "headers": {
                "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
                "accept-language": "en-US,en;q=0.9,la;q=0.8",
                "cache-control": "max-age=0",
                "content-type": "application/x-www-form-urlencoded",
                "sec-ch-ua": "\" Not A;Brand\";v=\"99\", \"Chromium\";v=\"90\", \"Google Chrome\";v=\"90\"",
                "sec-ch-ua-mobile": "?0",
                "sec-fetch-dest": "document",
                "sec-fetch-mode": "navigate",
                "sec-fetch-site": "same-origin",
                "sec-fetch-user": "?1",
                "upgrade-insecure-requests": "1"
            },
            "referrer": `${ANALYTICS_BASE_URL}/test`,
            "referrerPolicy": "strict-origin-when-cross-origin",
            "body": analyticbody,
            "method": "POST",
            "mode": "cors",
            "credentials": "omit"
        });
    } catch (err) {
        console.log('Error storing to analytics page.')
    }
}

async function storeCarted(task) {
    try {
        if(task.site == 'freebie'){
            analyticbody = `site=${task.site}&email=${task.settings.authinfo.email}&key=${task.settings.authinfo.key}&name=${task.item_name}&sku=${task.sku}&quantity=${task.item_quantity}&img=${task.item_image}&acc=${task.billing_profile.email}&pid=${task.pid}&csrf=${task.csrfToken}&sid=${task.billing_profile.sid}&time=${Date.now()}&checkout_type=${task.checkout_type}&version=${task.settings.version}`;
        }else if(task.checkout_type === 'turbo' || task.checkout_type === 'turbo-new'){
            analyticbody = `site=${task.site}&email=${task.settings.authinfo.email}&key=${task.settings.authinfo.key}&name=${task.item_name}&sku=${task.sku}&quantity=${task.item_quantity}&img=${task.item_image}&acc=${task.billing_profile.email}&pid=${task.pid}&csrf=${task.antiCsrf}&sid=${task.billing_profile.sid}&time=${Date.now()}&checkout_type=${task.checkout_type}&version=${task.settings.version}`;
        }else{
            analyticbody = `site=${task.site}&email=${task.settings.authinfo.email}&key=${task.settings.authinfo.key}&name=${task.item_name}&sku=${task.sku}&quantity=${task.item_quantity}&img=${task.item_image}&acc=${task.billing_profile.email}&pid=${task.reg_pid}&csrf=${task.reg_csrfToken}&sid=${task.billing_profile.sid}&time=${Date.now()}&checkout_type=${task.checkout_type}&version=${task.settings.version}`
        }
        res = await fetch(`${ANALYTICS_BASE_URL}/api/postcarted`, {
            "headers": {
                "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
                "accept-language": "en-US,en;q=0.9,la;q=0.8",
                "cache-control": "max-age=0",
                "content-type": "application/x-www-form-urlencoded",
                "sec-ch-ua": "\" Not A;Brand\";v=\"99\", \"Chromium\";v=\"90\", \"Google Chrome\";v=\"90\"",
                "sec-ch-ua-mobile": "?0",
                "sec-fetch-dest": "document",
                "sec-fetch-mode": "navigate",
                "sec-fetch-site": "same-origin",
                "sec-fetch-user": "?1",
                "upgrade-insecure-requests": "1"
            },
            "referrer": `${ANALYTICS_BASE_URL}/test`,
            "referrerPolicy": "strict-origin-when-cross-origin",
            "body": analyticbody,
            "method": "POST",
            "mode": "cors",
            "credentials": "omit"
        });
    } catch (error) {
        console.log(error)
        console.log('Error storing cart info.')
    }
}

module.exports = {
    storeAnalytics,
    retrieveAuth,
    storeCarted
};
