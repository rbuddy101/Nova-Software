//process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"; 
const bytenode = require('bytenode');
const v8 = require('v8');

const cheerio = require('cheerio');
var HTMLParser = require('fast-html-parser');
const UserAgent = require('user-agents');
const fs = require('fs');
const {
    timer,
    getNewHeaders,
    getHtmlValue,
    clearCart,
    bt,
    createClient,
    randUserAgent
} = require('../functions/functions');

const {
    sendFreebieCartedWebhook,
    sendFreebieSuccessWebhook
} = require('../webhooks');
const {
    storeCarted,
    storeAnalytics
} = require('../analytics');

const CODE_ATTEMPTS = 4;

function updateTaskStatus(task, status) {
    process.send({
        type: 'updateTaskStatus',
        task: task,
        status: status
    })
}

function front_logger(text, status) {
    process.send({
        type: 'front_logger',
        text: text,
        status: status
    })
}

async function getNewUA(headers, type) {
    for (let i in headers) {
        if (headers[i][0] == 'user-agent') {
            headers[i][1] = new UserAgent({
                deviceCategory: type
            }).toString();
            break;
        }
    }
}

module.exports = {
    freebieMain
}

async function turboCart(task) {
    //init vars
    let successful = false
    let attempts = 0
    let response
    let max_attempts = parseInt(task.max_cart_attempts)
    let delay = parseInt(task.attempts_delay)

    updateTaskStatus(task.id, 'Attempting ATC');

    while (!successful && attempts < max_attempts) {

        if (attempts > 0) {
            await timer(delay);
        }

        response = await turboReq(task);
        //if carted, apply promos
        if (response.statusCode == 200 && response.body.includes('turbo-checkout') && !response.body.includes('ou cannot buy this item') && !response.body.includes('characters you see')) {
            successful = true;
            break;
        }

        attempts++
    }
    return {
        success: successful,
        response: response
    };
}

async function buyBoxCart(task) {

    //init vars
    let successful = false
    let attempts = 0
    let response
    let max_attempts = parseInt(task.max_cart_attempts)
    let delay = parseInt(task.attempts_delay)

    updateTaskStatus(task.id, 'Attempting ATC');

    while (!successful && attempts < max_attempts) {
        if (attempts > 0) {
            await timer(delay);
        }
        response = await buyboxReq(task);
        //if carted, apply promos
        if (response && (typeof task.pid !== 'undefined' && task.pid !== "") && task.checkoutSuccess != 'success' && response.body.includes(task.sku)) {
            successful = true;
            break;
        } else if (response && (typeof task.pid !== 'undefined' && task.pid !== "") && !response.body.includes(task.sku)) {
            break;
        }

        attempts++;
    }
    return {
        success: successful,
        response: response
    };
}

async function freebieMain(task) {
    if (task.proxy_list.name !== 'Local IP' && task.proxy_list.items.length != 0) {
        await task.client.changeProxy(task.proxy_list.items[Math.floor(Math.random() * task.proxy_list.items.length)].axiosObj);
    }

    if (task.item.isClip) {
        // old way of doing it
        // task.couponSuccessfullyApplied = (await clipCoupon(task)).success;
        // roaches way
        task.couponSuccessfullyApplied = (await clipCouponRoach(task)).success;
        if (!task.couponSuccessfullyApplied) {
            task.waitingToStart = true;
            clearCart(task);
            return task.antiCsrf;
        }
    }
    // old way
    let normalPromos = await applyNormalPromo(task);
    // roaches way 
    // let normalPromos = await applyNormalPromoRoach(task);
    if (task.item.isLightning) {
        await clearCart(task);

        let pageData = await getItemPage(task);
        if (!pageData.success || pageData.aapiCsrfToken == "") {
            return
        }

        updateTaskStatus(task.id, 'Attempting ATC');
        let lCart = await lightningCart(task, pageData.aapiCsrfToken);

        if (lCart.success) {
            await goToNormalCheckout(task);
            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Initial checkout price: $${task.purchaseTotal}`);
            task.checkout_type = 'lightning';
            await buyboxCarted(task, normalPromos, lCart.response);
        }

    } else {
        if (!task.billing_profile.type.includes("usiness") && !task.item.isBackup) {
            let tCarted = await turboCart(task);
            if (tCarted.success) {
                //checkout if carted on turbo
                await turboCarted(task, normalPromos, tCarted.response);
            } else {
                //end task
                console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Failed ATC (a)`);

            }
        }
        //if turbo fails or teen acc, try buybox
        if (task.checkoutSuccess != "success") {
            updateTaskStatus(task.id, 'Attempting ATC');
            let bCarted = await buyBoxCart(task);
            if (bCarted.success) {
                //checkout if carted on buybox
                console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Initial checkout price: $${task.purchaseTotal}`);
                task.checkout_type = 'normal';
                await buyboxCarted(task, normalPromos, bCarted.response);
            } else {
                //end task
                console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Failed ATC (b)`);
                front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Failed ATC (b)`, 'error');

            }
        }
    }
    clearCart(task);
    return task.antiCsrf;
}

async function getItemPortalPage(task) {
    let response = await task.client.request({
        pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
        url: "https://www.amazon.com/portal-migration/aod?asin=" + task.sku,
        headers: getNewHeaders([
            ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
            ["accept-encoding", "gzip, deflate, br"],
            ["accept-language", "en-US,en;q=0.9"],
            ["cache-control", "no-cache"],
            ["content-type", "application/x-www-form-urlencoded"],
            ["pragma", "no-cache"],
            ["user-agent", task.billing_profile.user_agent.string],
            ["cookie", task.billing_profile.cookieString],
        ]),
        method: "GET"
    });
    if (response.statusCode == 200) {
        return {
            success: true,
            response: response,
            params: bt(response.body, `params:'`, `'`),
        }
    } else {
        return {
            success: false
        }
    }
}

async function applyFastClip(task, code) {
    //init vars
    let successful = false
    let attempts = 0
    let response

    //while code not applied, try to apply {CODE_ATTEMPTS} times
    while (!successful && attempts < CODE_ATTEMPTS) {
        response = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: `https://${task.subdomain}.amazon.${task.domain}/promotion/psp/${code}`,
            headers: getNewHeaders([
                ["accept", "*/*"],
                ["accept-encoding", "gzip, deflate, br"],
                ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                ["cache-control", "no-cache"],
                ["content-type", "application/x-www-form-urlencoded"],
                ["pragma", "no-cache"],
                ["referer", `https://${task.subdomain}.amazon.${task.domain}/dp/${task.sku}?th=1`],
                ["user-agent", task.billing_profile.user_agent.string],
                ["cookie", task.billing_profile.cookieString],
            ]),
            method: "GET",
        });
        successful = response.body.includes("will be included at checkout") || response.body.includes("will be applied at checkout")
        if (successful && task.item.origPrice == null) {
            try {
                task.itemPrice = Number(response.body.split(`<span name="productPriceToPay" aria-label="$`)[1].split(`"`)[0])
                break;
            } catch (error) {

            }
        }
        attempts++
    }

    return {
        success: successful,
        response: response
    };
}

async function applyClip(task, params) {
    try {
        //init vars
        let successful = false
        let attempts = 0
        let response

        //while code not applied, try to apply {CODE_ATTEMPTS} times
        while (!successful && attempts < CODE_ATTEMPTS) {
            response = await task.client.request({
                pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                url: `https://${task.subdomain}.amazon.${task.domain}/promotion/redeem/?${params}&source=COUPON_SHOVELER`,
                headers: getNewHeaders([
                    ["accept", "*/*"],
                    ["accept-encoding", "gzip, deflate, br"],
                    ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                    ["cache-control", "no-cache"],
                    ["content-type", "application/x-www-form-urlencoded"],
                    ["pragma", "no-cache"],
                    ["referer", `https://${task.subdomain}.amazon.${task.domain}/dp/${task.sku}?th=1`],
                    ["x-requested-with", "XMLHttpRequest"],
                    ["user-agent", task.billing_profile.user_agent.string],
                    ["cookie", task.billing_profile.cookieString],
                ]),
                method: "GET",
            });

            successful = response.body == "\"SUCCESS\""
            attempts++
        }

        return successful;
    } catch (error) {
        console.log(error);
        return false;
    }
}
async function applyFastPromo(task, encryptedCode, code) {
    try {
        //init vars
        let successful = false
        let attempts = 0
        let response

        //while code not applied, try to apply {CODE_ATTEMPTS} times
        while (!successful && attempts < CODE_ATTEMPTS) {
            response = await task.client.request({
                pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                url: `https://${task.subdomain}.amazon.${task.domain}/promocode/${encryptedCode}`,
                headers: getNewHeaders([
                    ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                    ["accept-encoding", "gzip, deflate, br"],
                    ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                    ["cache-control", "no-cache"],
                    ["content-type", "application/x-www-form-urlencoded"],
                    ["pragma", "no-cache"],
                    ["user-agent", task.billing_profile.user_agent.string],
                    ["cookie", task.billing_profile.cookieString],
                ]),
                method: "GET",
            })
            if (response.statusCode == 200 && response.body.includes(code)) {
                successful = true
                if (task.itemPrice == null && task.item.origPrice == null) {
                    try {
                        task.itemPrice = Number(data.split(`"a-offscreen">$`)[1].split("<")[0])
                    } catch (error) {

                    }
                }
                break;
            } else {
                successful = false
            }
            attempts++
        }

        try {
            if (successful) {
                task.fastPromoPercentage = parseInt(bt(response.body, `>Save `, `%`).trim());
                task.itemFastPrice = parseFloat(bt(response.body, `<span class="a-offscreen">$`, `<`).trim());
                if (!task.item.offerid || task.item.offerid == "") {
                    task.offerID = getHtmlValue(response.body, `items[0.base][offerListingId]`);
                }
            }
        } catch (error) {
            console.log(error);
        }

        return {
            success: successful
        }

    } catch (error) {
        console.log(error);
        return {
            success: false
        }
    }
}
async function applyFiona(task, code) {
    let successful = false
    let attempts = 0
    let response
    try {
        while (!successful && attempts < CODE_ATTEMPTS) {
            console.log("Applying Fiona Code");
            response = await task.client.request({
                pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                url: `https://www.amazon.com/gp/digital/fiona/detail/digital-promo/ajax/redeem`,
                headers: getNewHeaders([
                    ["accept", "text/html,*/*"],
                    ["accept-encoding", "gzip, deflate, br"],
                    ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                    ["cache-control", "no-cache"],
                    ["content-type", "application/x-www-form-urlencoded"],
                    ["sec-fetch-dest", "empty"],
                    ["sec-fetch-mode", "cors"],
                    ["sec-fetch-site", "same-origin"],
                    ["sec-gpc", "1"],
                    // ["x-amz-checkout-transition", "ajax"],
                    ["user-agent", task.billing_profile.user_agent.string],
                    ["cookie", task.billing_profile.cookieString],
                ]),
                method: "POST",
                body: `sid=${task.billing_profile.sid}&checkForEligibility=1&code=${code}`
            })
            console.log("Fiona attempt body: " + response.body);
            successful = !response.body.includes(`invalid`) && !response.body.includes(`expired`) && response.body.includes(`applied`) && response.statusCode == 200
            attempts++;

        }
        return {
            success: successful
        }
    } catch (error) {
        console.log(error);
        return {
            success: false
        }
    }
}

async function applyPromo(task, code) {
    //init vars
    let successful = false
    let attempts = 0
    let response

    //while code not applied, try to apply {CODE_ATTEMPTS} times
    while (!successful && attempts < CODE_ATTEMPTS) {
        response = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: `https://${task.subdomain}.amazon.${task.domain}/checkout/pay/add-gc-promo?ref_=chk_pay_addGcPromo&referrer=pay&temporaryAddToCart=1&hostPage=detail&weblab=RCX_CHECKOUT_TURBO_DESKTOP_PRIME_87783&_srcRID=${task.srcRID}&clientId=retailwebsite&pipelineType=turbo&cachebuster=${Date.now()}&pid=${task.pid}`,
            headers: getNewHeaders([
                ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                ["accept-encoding", "gzip, deflate, br"],
                ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                ["cache-control", "no-cache"],
                ["content-type", "application/x-www-form-urlencoded"],
                ["pragma", "no-cache"],
                ["x-amz-checkout-entry-referer-url", `https://${task.subdomain}.amazon.${task.domain}/dp/${task.sku}`],
                ["anti-csrftoken-a2z", task.csrfToken],
                ["x-requested-with", "XMLHttpRequest"],
                // ["x-amz-checkout-transition", "ajax"],
                ["user-agent", task.billing_profile.user_agent.string],
                ["cookie", task.billing_profile.cookieString],
            ]),
            method: "POST",
            body: `claimcode=${code}&isClientTimeBased=1`
        })
        successful = !response.body.includes(`PROMO_BAD_CODE"`) && !response.body.includes(`PROMO_EXPIRED_CODE"`) && !response.body.includes(`PROMO_INVALID_FOR_PURCHASE"`) && response.statusCode == 200
        attempts++;
    }
    return {
        success: successful,
        response: response,
        err: response.body.includes(`PROMO_BAD_CODE"`) ? "PROMO_BAD_CODE" : response.body.includes(`PROMO_EXPIRED_CODE"`) ? "PROMO_EXPIRED_CODE" : response.body.includes(`PROMO_INVALID_FOR_PURCHASE"`) ? "PROMO_INVALID_FOR_PURCHASE" : "Status Code: " + response.statusCode,
        body: response.body
    };
}

async function turboReq(task) {
    let atcEndpoints = [
        `https://${task.subdomain}.amazon.${task.domain}/checkout/turbo-initiate?ref_=dp_start-bbf_1_glance_buyNow_2-1&referrer=detail&pipelineType=turbo&clientId=retailwebsite&weblab=RCX_CHECKOUT_TURBO_DESKTOP_PRIME_87783&temporaryAddToCart=1&asin.1=${task.sku}`,
        `https://${task.subdomain}.amazon.${task.domain}/checkout/turbo-initiate?ref_=pd_bap_m_rp_bn_2_buyNow_3-1&referrer=buyagain&pipelineType=turbo&clientId=retailwebsite&devicestring-override=Browser-SmartPhone&pageSessionId=${task.billing_profile.sid}&temporaryAddToCart=1`,
        `https://${task.subdomain}.amazon.${task.domain}/checkout/turbo-initiate?ref_=pd_bap_d_rp_bn_1_buyNow_7-3&referrer=buyagain&pipelineType=turbo&clientId=retailwebsite&pageSessionId=${task.billing_profile.sid}&temporaryAddToCart=1`,
        `https://${task.subdomain}.amazon.${task.domain}/checkout/turbo-initiate?ref_=pd_bap_m_rp_bn_1_buyNow_6-3&referrer=buyagain&pipelineType=turbo&clientId=retailwebsite&devicestring-override=App-SmartPhone&pageSessionId=${task.billing_profile.sid}&temporaryAddToCart=1&discoveredAsins.0=${task.sku}`
    ]
    let atcEndpoint = atcEndpoints[Math.floor(Math.random() * atcEndpoints.length)]
    let response = await task.client.request({
        pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
        url: atcEndpoint,
        headers: getNewHeaders([
            ["accept", "*/*"],
            ["accept-encoding", "gzip, deflate, br"],
            ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
            ["cache-control", "no-cache"],
            ["content-type", "application/x-www-form-urlencoded"],
            ["pragma", "no-cache"],
            ["x-amz-checkout-entry-referer-url", `https://${task.subdomain}.amazon.${task.domain}/gp/buyagain?ref_=navm_em_mobile_menu_buy_again_0_1_1_4`],
            ["x-amz-support-custom-signin", "1"],
            ["x-amz-turbo-checkout-dp-url", `https://${task.subdomain}.amazon.${task.domain}/gp/buyagain?ref_=navm_em_mobile_menu_buy_again_0_1_1_4`],
            ["x-requested-with", "XMLHttpRequest"],
            ["x-amz-checkout-csrf-token", task.billing_profile.sid],
            ["user-agent", task.billing_profile.user_agent.string],
            ["cookie", task.billing_profile.cookieString],
        ]),
        body: `isAsync=1&addressID=${task.billing_profile.addressID}&asin.1=${task.sku}&offerListing.1=${task.offerID}&quantity.1=${task.item_quantity}`,
        method: "POST"
    });
    return response;
}

async function turboCheckout(task) {
    if (task.status == 'stop') {
        return;
    }

    //init vars
    let successful = false
    let attempts = 0
    let response
    let max_attempts = parseInt(task.max_checkout_attempts)
    let delay = parseInt(task.attempts_delay)

    console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Placing Order (1)`);
    front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Placing Order (1)`, `good`);

    //while unsuccessful, try to apply {max_attempts} times
    while (!successful && attempts < max_attempts && task.status !== 'stop') {
        if (attempts > 0) {
            await timer(delay);
        }
        response = await turboCheckoutReq(task);

        //
        if (response.body.includes("cannot buy this item")) {
            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Item OOS at checkout page`);
            front_logger(task.id, `${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} |Item OOS at checkout page`, `error`);
            updateTaskStatus(task.id, "Item OOS");
        }
        if (!(typeof response !== 'undefined' && (response.body.indexOf('thankyou') != -1 || (typeof response.headers.headers['location'] !== 'undefined' && response.headers.headers['location'][0].indexOf('thankyou') != -1) || (typeof response.headers.headers['x-amz-turbo-checkout-page-type'] !== 'undefined' && response.headers.headers['x-amz-turbo-checkout-page-type'][0].indexOf('thankyou') != -1)))) {
            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Checkout Failed`);
            front_logger(task.id, `${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Checkout Failed`, `error`);
            updateTaskStatus(task.id, "Checkout Failed");
        }
        //

        if (task.checkoutSuccess !== 'success') {
            await getNewConfirmation(task, response, 'turbo');
            successful = task.checkoutSuccess == 'success'
        } else {
            return 'success'
        }

        attempts++;
    }
    return successful ? 'success' : 'failed';
}

async function turboCheckoutReq(task) {
    try {
        var response = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: `https://${task.subdomain}.amazon.${task.domain}${task.placeOrderLink}`,
            headers: getNewHeaders([
                ["accept-encoding", "gzip, deflate, br"],
                ["x-amz-checkout-entry-referer-url", `https://${task.subdomain}.amazon.${task.domain}/gp/product/${task.sku}/ref=crt_ewc_title_oth_1?ie=UTF8&psc=1&smid=ATVPDKIKX0DER`],
                ['anti-csrftoken-a2z', task.csrfToken],
                ["content-type", "application/x-www-form-urlencoded"],
                ["accept", "*/*"],
                ["x-requested-with", "XMLHttpRequest"],
                ["x-amz-checkout-csrf-token", task.billing_profile.sid],
                ["dnt", "1"],
                ["user-agent", task.billing_profile.user_agent.string],
                ["cookie", task.billing_profile.cookieString]
            ]),
            // body: `x-amz-checkout-csrf-token=${task.billing_profile.sid}&ref_=chk_spc_placeOrder&referrer=spc&pid=${task.pid}&pipelineType=turbo&clientId=retailwebsite&temporaryAddToCart=1&hostPage=detail&weblab=RCX_CHECKOUT_TURBO_DESKTOP_NONPRIME_87784&isClientTimeBased=1`,
            method: "POST"
        });
        return response;
    } catch (error) {
        console.log(error)
    }
}


async function getNewConfirmation(task, res, checkoutType) {
    try {
        let isSuccessful = false;
        if (checkoutType === 'normal') {
            isSuccessful = (typeof res !== 'undefined' && (res.body.indexOf('thankyou') != -1));
        } else if (checkoutType === "placeorder") {
            isSuccessful = (typeof res !== 'undefined' && res.body.includes("deliveryestimates"));
        } else {
            isSuccessful = (typeof res !== 'undefined' && (res.body.indexOf('thankyou') != -1 || (typeof res.headers.headers['location'] !== 'undefined' && res.headers.headers['location'][0].indexOf('thankyou') != -1) || (typeof res.headers.headers['x-amz-turbo-checkout-page-type'] !== 'undefined' && res.headers.headers['x-amz-turbo-checkout-page-type'][0].indexOf('thankyou') != -1)))
        }
        if (isSuccessful == true && task.checkoutSuccess != 'success') {
            task.orderID = 'N/A';
            task.CheckingOrder = true;
            task.checkoutSuccess = 'success';
            task.checkout_type = checkoutType;
            console.log(checkoutType)
            task.orderID = await getOrderNum(task);
            task.CheckingOrder = false;
            return "success";
        } else {
            return "failed";
        }
    } catch (err) {
        console.log(err)
        return "failed";
    }
}

async function getOrderNum(task) {
    try {
        task.ordernumheaders = [
            ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
            ["accept-language", "en-US,en;q=0.9"],
            ["cookie", task.billing_profile.cookieString],
            ["sec-ch-ua-mobile", "?1"],
            ["sec-fetch-dest", "document"],
            ["sec-fetch-mode", "navigate"],
            ["sec-fetch-site", "none"],
            ["sec-fetch-user", "?1"],
            ["upgrade-insecure-requests", "1"],
            ["user-agent", task.billing_profile.user_agent.string],
        ];

        await timer(10000);
        var res = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: `https://www.amazon.${task.domain}/gp/your-account/order-history?ref_=nav_cart`,
            headers: getNewHeaders(task.ordernumheaders),
            method: "GET"
        })

        var $ = cheerio.load(res.body);
        var orderURL = $('.active-delivery a').first().attr('href');
        if (orderURL == undefined) {
            return 'N/A';
        }
        res = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: `https://www.amazon.${task.domain}${orderURL}`,
            headers: getNewHeaders(task.ordernumheaders),
            method: "GET"
        })
        if (typeof res.headers.headers["location"] == 'undefined') {
            return 'N/A';
        }
        res = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: res.headers.headers["location"][0],
            headers: getNewHeaders(task.ordernumheaders),
            method: "GET"
        })
        if (!res.body.includes(task.sku)) {
            return 'N/A';
        }
        var orderID = orderURL.match(/\d{3}-\d{7}-\d{7}/)[0];
        try {
            //get order price
            res = await task.client.request({
                pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                url: `https://www.amazon.${task.domain}/gp/aw/ya?oid=${orderID}&ref=ppx_pt2_mob_b_change_detail`,
                headers: task.ordernumheaders,
                method: "GET"
            })
            $ = cheerio.load(res.body);
            if (typeof task.purchaseTotal === 'undefined') {
                task.purchaseTotal = $('#od-formatted-total').text().replace(/,/g, '').match(/\d+\.\d+/)[0];
            }
        } catch (err) {
            console.log(err);
        }
        return orderURL.match(/\d{3}-\d{7}-\d{7}/)[0];
    } catch (err) {
        console.log(err);
        //	exception(err);
        return 'N/A';
    }
}

async function getPurchaseTotal(task) {
    try {
        var res = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: `https://www.amazon.${task.domain}/gp/aw/ya?oid=${task.orderID}&ref=ppx_pt2_mob_b_change_detail`,
            headers: getNewHeaders([
                ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                ["accept-language", "en-US,en;q=0.9"],
                ["cookie", task.billing_profile.cookieString],
                ["sec-ch-ua-mobile", "?1"],
                ["sec-fetch-dest", "document"],
                ["sec-fetch-mode", "navigate"],
                ["sec-fetch-site", "none"],
                ["sec-fetch-user", "?1"],
                ["upgrade-insecure-requests", "1"],
                ["user-agent", task.billing_profile.user_agent.string],
            ]),
            method: "GET"
        })
        $ = cheerio.load(res.body);
        if (task.purchaseTotal == undefined) {
            task.purchaseTotal = $('#od-formatted-total').text().replace(/,/g, '').match(/\d+\.\d+/)[0];
        } else {
            task.purchaseTotal = "N/A";
        }
    } catch (err) {
        console.log(err);
        //	exception(err);
    }
}

async function clipCoupon(task) {
    try {
        updateTaskStatus(task.id, `Clipping Coupon`)
        let clipCodeLength = task.item.clipCodes.length;
        let clipApplied;
        if (clipCodeLength > 0 && task.item.clipCodes[0] != "") {
            //do fast clip
            for (let i = 0; i < clipCodeLength; i++) {
                clipApplied = await applyFastClip(task, task.item.clipCodes[i]);
                if (clipApplied.success) {
                    //page loaded now need to use csrf and redeem
                    let body = clipApplied.response.body;
                    let antiCsrf = bt(body, `'anti-csrftoken-a2z': '`, `'`);
                    let params = `&promotionId=${task.item.clipCodes[i]}&asin=${task.sku}&offerListingId=${encodeURIComponent(task.offerID)}&anti-csrftoken-a2z=${encodeURIComponent(antiCsrf)}`;
                    // console.log(params)
                    //if clip, clip
                    clipApplied = await applyClip(task, params);
                    if (!clipApplied) {
                        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (4)`);
                        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (4)`, `warning`);
                        return {
                            success: false
                        }
                    }
                    break;
                } else {
                    console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (3)`);
                    front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (3)`, `warning`);
                    let itemPage = await getItemPortalPage(task);
                    let tempPrice = bt(itemPage.response.body, `>$`, `<`).trim()
                    if (tempPrice != "") {
                        //if the price is found
                        tempPrice = Number(tempPrice)
                        if (!isNaN(tempPrice)) {
                            //if the price is a number
                            task.itemPrice = tempPrice
                        }
                    }
                    if (itemPage.success) {
                        let params = itemPage.params;
                        // console.log(params)
                        //if clip, clip
                        clipApplied = await applyClip(task, params);
                        if (!clipApplied) {
                            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (2)`);
                            front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (2)`, `warning`);
                            return {
                                success: false
                            }
                        }
                    } else {
                        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (1)`);
                        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (1)`, `warning`);
                        return {
                            success: false
                        }
                    }
                }
            }
        } else {
            let itemPage = await getItemPortalPage(task);
            let tempPrice = bt(itemPage.response.body, `>$`, `<`).trim();
            if (tempPrice != "") {
                //if the price is found
                tempPrice = Number(tempPrice)
                if (!isNaN(tempPrice)) {
                    //if the price is a number
                    task.itemPrice = tempPrice
                }
            }
            if (itemPage.success) {
                let params = itemPage.params;
                // console.log(params)
                //if clip, clip
                clipApplied = await applyClip(task, params);
                if (!clipApplied) {
                    console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (2b)`);
                    front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (2b)`, `warning`);
                    return {
                        success: false
                    }
                }
            } else {
                console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (1b)`);
                front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (1b)`, `warning`);
                return {
                    success: false
                }
            }
        }

        //if no err, return true
        return {
            success: true
        }
    } catch (error) {
        console.log(error)
    }
}

async function clipCouponRoach(task) {
    try {
        updateTaskStatus(task.id, `Clipping Coupon`)
        let clipCodeLength = task.item.clipCodes.length;
        let clipApplied;
        if (clipCodeLength > 0 && task.item.clipCodes[0] != "") {
            //do fast clip
            for (let i = 0; i < clipCodeLength; i++) {
                console.log("csrf: " + task.antiCsrf, typeof task.antiCsrf == "undefined")
                if (typeof task.antiCsrf == "undefined") {
                    console.log("getting new csrf")
                    clipApplied = await applyFastClip(task, task.item.clipCodes[i]);
                    let body = clipApplied.response.body;
                    antiCsrf = bt(body, `'anti-csrftoken-a2z': '`, `'`);
                    if (antiCsrf != "") {
                        task.antiCsrf = antiCsrf;
                    }
                    console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | CSRF A: ${task.antiCsrf}`);
                }
                if (clipApplied || typeof task.antiCsrf != "undefined") {
                    //page loaded now need to use csrf and redeem
                    let params = `&promotionId=${task.item.clipCodes[i]}&asin=${task.sku}&offerListingId=${encodeURIComponent(task.offerID)}&anti-csrftoken-a2z=${encodeURIComponent(task.antiCsrf)}`;

                    clipApplied = await applyClip(task, params);
                    if (!clipApplied) {
                        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (4)`);
                        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (4)`, `warning`);
                        return {
                            success: false
                        }
                    }
                    break;
                } else {
                    console.log("Clip applied success: " + clipApplied.success + " | antiCsrf: " + task.antiCsrf)
                    console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (3)`);
                    front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (3)`, `warning`);
                    let itemPage = await getItemPortalPage(task);
                    let tempPrice = bt(itemPage.response.body, `>$`, `<`).trim()
                    if (tempPrice != "") {
                        //if the price is found
                        tempPrice = Number(tempPrice)
                        if (!isNaN(tempPrice)) {
                            //if the price is a number
                            task.itemPrice = tempPrice
                        }
                    }
                    if (itemPage.success) {
                        let params = itemPage.params;
                        // console.log(params)
                        //if clip, clip
                        clipApplied = await applyClip(task, params);
                        if (!clipApplied) {
                            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (2)`);
                            front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (2)`, `warning`);
                            return {
                                success: false
                            }
                        }
                    } else {
                        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (1)`);
                        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (1)`, `warning`);
                        return {
                            success: false
                        }
                    }
                }
            }
        } else {
            let itemPage = await getItemPortalPage(task);
            let tempPrice = bt(itemPage.response.body, `>$`, `<`).trim();
            if (tempPrice != "") {
                //if the price is found
                tempPrice = Number(tempPrice)
                if (!isNaN(tempPrice)) {
                    //if the price is a number
                    task.itemPrice = tempPrice
                }
            }
            if (itemPage.success) {
                let params = itemPage.params;
                // console.log(params)
                //if clip, clip
                clipApplied = await applyClip(task, params);
                if (!clipApplied) {
                    console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (2b)`);
                    front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (2b)`, `warning`);
                    return {
                        success: false
                    }
                }
            } else {
                console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (1b)`);
                front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply clip coupon (1b)`, `warning`);
                return {
                    success: false
                }
            }
        }

        //if no err, return true
        return {
            success: true
        }
    } catch (error) {
        console.log(error)
    }
}

async function applyNormalPromo(task) {
    let length = task.item.codes.length;
    let normalPromos = [];
    for (let codeI = 0; codeI < length; codeI++) {
        if (task.item.codes[codeI] == "") {
            continue;
        }
        if (task.item.encryptedcodes[codeI]) {
            //if encrypted code, use fast promo
            let fastPromo = await applyFastPromo(task, task.item.encryptedcodes[codeI], task.item.codes[codeI]);
            if (fastPromo.success) {
                task.promoSuccessfullyApplied = true;
                continue;
            }
        } else {
            //else use normal promo
            normalPromos.push(task.item.codes[codeI]);
        }
    }
    return normalPromos;
}
async function applyNormalPromoRoach(task) {
    console.log("Applying normal promo roach, length: " + task.item.codes.length)
    let length = task.item.codes.length;
    let normalPromos = [];
    for (let codeI = 0; codeI < length; codeI++) {
        if (task.item.codes[codeI] == "") {
            continue;
        }
        if (task.item.encryptedcodes[codeI]) {
            //if encrypted code, use fast promo
            let fastPromo = await applyFiona(task, task.item.encryptedcodes[codeI]);
            if (fastPromo.success) {
                task.promoSuccessfullyApplied = true;
                continue;
            }
        } else {
            //else use normal promo
            let fastPromo = await applyFiona(task, task.item.codes[codeI]);
            if (fastPromo.success) {
                task.promoSuccessfullyApplied = true;
                continue;
            }

            //if fast doesnt work, try normal
            normalPromos.push(task.item.codes[codeI]);
        }
    }
    return normalPromos;
}

async function turboCarted(task, normalPromos, turboResponse) {
    console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Carted (a)`);
    front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Carted (a)`, `good`);
    if (task.settings.secondary_webhooks !== false) {
        sendFreebieCartedWebhook(task, task.settings.discord_webhook)
    }
    storeCarted(task)
    updateTaskStatus(task.id, "Carted")


    task.csrfToken = getHtmlValue(turboResponse.body, 'anti-csrftoken-a2z');
    task.pid = bt(turboResponse.body, 'pid=', '&');
    task.cartedPromoValue = bt(turboResponse.body, 'class="a-color-tertiary">$', '<');
    task.purchaseTotal = bt(turboResponse.body, 'a-color-price">', '<').replace(/\$|\,/g, '').trim();
    task.placeOrderLink = '/checkout/spc/place-order' + bt(turboResponse.body, '/checkout/spc/place-order', '"').replace(/&amp;/g, '&');
    task.srcRID = bt(turboResponse.body, `ue_id = '`, `'`);

    var promoApplied;
    for (let codeI = 0; codeI < normalPromos.length && task.purchaseTotal != "0.00"; codeI++) {
        promoApplied = await applyPromo(task, normalPromos[codeI]);
        // console.log("promoApplied", codeI, promoApplied.body)
    }

    task.promoValue = "";
    if (normalPromos.length > 0 && task.purchaseTotal != "0.00") {
        //this checks if the error message does not have hidden class after the ones below
        task.promoSuccessfullyApplied = promoApplied.success

        if (!task.promoSuccessfullyApplied) {
            let errMessage = promoApplied.err
            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply promo code (${errMessage})`);
            return;
        }

        task.promoValue = bt(promoApplied.body, `>$`, `promo`).trim();
    }
    //if no promovalue after applying promo, finalPrice = total of turbo carted
    //if promovalue, if got item price, finalPrice is item price minus promo value else finalPrice = total of turbo carted - promovalue + promo applied before cart
    // let finalPrice = promoValue == "" ? parseFloat(task.purchaseTotal) : task.itemPrice != null ? task.itemPrice - parseFloat(promoValue) : parseFloat(task.purchaseTotal) - parseFloat(promoValue) + Number(task.cartedPromoValue);
    let finalPrice = Number(task.purchaseTotal);
    if (task.promoValue != "") {
        finalPrice = finalPrice / 1.09 - Number(task.promoValue) + Number(task.cartedPromoValue)
    }
    finalPrice = finalPrice.toFixed(2);
    task.finalPrice = finalPrice;

    if (!task.itemPrice) {
        if (!isNaN(task.item.origPrice)) {
            //if item price is not set, set it to item orig price if it's a number
            task.itemPrice = task.item.origPrice
        } else {
            //original price is not a number
            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Item price not found (${task.item.origPrice})`);
        }
    }

    let discount = (task.itemPrice - Number(finalPrice)) / task.itemPrice * 100;
    task.discount = parseInt(discount);
    console.log("itemPrice:", task.itemPrice, "purchasetotal:", task.purchaseTotal, "discount:", discount)
    if ((parseFloat(task.purchaseTotal) <= task.freebie.max_price || finalPrice <= task.freebie.max_price) && discount + 8 >= task.freebie.min_discount) {
        if (parseFloat(task.purchaseTotal) <= task.freebie.max_price) {
            task.purchaseTotal = finalPrice;
        }
        //checkout
        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Checking out at ${finalPrice}`);
        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Checking out at ${finalPrice}`, `good`);
        updateTaskStatus(task.id, "Placing Order");
        let turboCheckoutResponse = await turboCheckout(task);
        if (task.checkoutSuccess == "success") {
            //checkout success


            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Checkout success`);
            front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Checkout success`, `good`);
            updateTaskStatus(task.id, "Checkout Success");
            sendFreebieSuccessWebhook(task, task.settings.discord_webhook)
            storeAnalytics(task)
        }
    } else if (discount + 8 < task.freebie.min_discount) {
        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Final discount is too low (${discount + 8}%)`);
        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Final discount is too low (${discount + 8}%)`, `warning`);
        updateTaskStatus(task.id, "Checkout Failed");
    } else {
        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Final price is too high (${finalPrice})`);
        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Final price is too high (${finalPrice})`, `warning`);
        updateTaskStatus(task.id, "Checkout Failed");
    }
    task.waitingToStart = true;
}

async function buyboxReq(task) {
    try {
        task.reg_headers = [
            ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
            ["accept-encoding", "gzip, deflate, br"],
            ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
            ["cache-control", "no-cache"],
            ["content-type", "application/x-www-form-urlencoded"],
            ["pragma", "no-cache"],
            ['user-agent', task.billing_profile.user_agent.string],
            ["cookie", task.billing_profile.cookieString],
            ["referer", `https://${task.subdomain}.amazon.${task.domain}/gp/product/${task.sku}`]
        ]
        response = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: `https://${task.subdomain}.amazon.${task.domain}/gp/product/handle-buy-box/ref=dp_start-bbf_1_glance`,
            headers: getNewHeaders(task.reg_headers),
            body: "CSRF=&offerListingID=" + task.offerID + "&session-id=" + task.billing_profile.sid + "&ASIN=" + task.sku + "&isMerchantExclusive=0&merchantID=ATVPDKIKX0DER&isAddon=0&nodeID=&sellingCustomerID=&qid=&sr=&storeID=&tagActionCode=&viewID=glance&rebateId=&ctaDeviceType=desktop&ctaPageType=detail&usePrimeHandler=0&rsid=" + task.billing_profile.sid + "&sourceCustomerOrgListID=&sourceCustomerOrgListItemID=&wlPopCommand=&quantity=" + task.item_quantity + "&submit.buy-now=Submit&dropdown-selection=&dropdown-selection-ubb=",
            method: "POST"
        });
        if (response.statusCode != 200) {
            return null
        }

        let body = response.body;
        task.csrfToken = encodeURIComponent(getHtmlValue(body, 'csrfToken'));
        task.pid = getHtmlValue(body, 'purchaseID');
        task.purchaseTotal = Number(getHtmlValue(body, 'purchaseTotal'));
        task.shiptrialprefix = getHtmlValue(body, 'scopeId');
        task.promiseTime0 = getHtmlValue(body, 'promiseTime-0');
        task.selectedPaymentPaystationId = getHtmlValue(body, 'selectedPaymentPaystationId');
        task.purchaseCustomerId = getHtmlValue(body, 'purchaseCustomerId');
        task.guarantee = getHtmlValue(body, 'guaranteetype0.0');
        task.shipsplitpriority0 = getHtmlValue(body, 'shipsplitpriority0.0');
        let tempPrice = bt(bt(body, "Items:", "</tr>"), "$", "<")
        if (tempPrice != "") {
            //if the price is found
            tempPrice = Number(tempPrice)
            if (!isNaN(tempPrice)) {
                //if the price is a number
                task.itemPrice = tempPrice
            }
        }
        task.totalBeforeTax = Number(bt(bt(body, "Total before tax:", "</tr>"), "$", "<"));

        task.reg_root = HTMLParser.parse(body);

        await task.reg_root.querySelectorAll('.ship-option').forEach(function (element) {
            try {
                if (element.text.indexOf('FREE') != -1 && typeof task.shippingmethod === 'undefined') {
                    task.shippingid = element.childNodes[0].childNodes[1].rawAttributes['data-shippingofferingid'];
                    task.shippingmethod = element.childNodes[0].childNodes[1].childNodes[0].childNodes[0].rawAttributes.value;
                }
            } catch (error) { //errors if .ship-option doesnt exist
                //console.log(error)
            }
        });
        task.placeYourOrder1 = encodeURIComponent(getHtmlValue(body, 'placeYourOrder1'));
        task.dupOrderCheckArgs = encodeURIComponent(getHtmlValue(body, 'dupOrderCheckArgs'));
        task.lineitemids0 = encodeURIComponent(getHtmlValue(body, 'lineitemids0'));
        task.fasttrackExpiration = getHtmlValue(body, 'fasttrackExpiration');
        task.countdownThreshold = getHtmlValue(body, 'countdownThreshold');

        return response;
    } catch (err) {
        console.log(err)
        if (task.billing_profile.user_agent.type.toLowerCase() == 'mobile') {
            getNewUA(task.reg_headers, 'mobile');
        } else {
            getNewUA(task.reg_headers, 'desktop');
        }
        //console.log(err.message)
    }
}


async function fetchCheckoutSubmit(task) {
    try {
        if (task.status == 'stop') {
            return;
        }

        //init vars
        let successful = false
        let attempts = 0
        let response
        let max_attempts = parseInt(task.max_checkout_attempts)
        let delay = parseInt(task.attempts_delay)

        if (typeof task.shippingmethod !== 'undefined') {
            task.submitData = {
                isfirsttimecustomer: 0,
                submitFromSPC: 1,
                isTFXEligible: '',
                isFxEnabled: '',
                isFXTncShown: '',
                order0: task.shippingmethod,
                'shippingofferingid0.0': task.shippingid,
                'guaranteetype0.0': task.guarantee,
                'issss0.0': '0',
                'shipsplitpriority0.0': task.shipsplitpriority0,
                'isShipWhenCompleteValid0.0': '0',
                'isShipWheneverValid0.0': '1',
                previousshippingofferingid0: task.shippingid,
                previousguaranteetype0: task.guarantee,
                previousissss0: '0',
                previousshippriority0: 'shipWhenever',
                lineitemids0: task.lineitemids0,
                currentshippingspeed: task.shippingmethod,
                previousShippingSpeed0: task.shippingmethod,
                fasttrackExpiration: task.fasttrackExpiration,
                countdownThreshold: task.countdownThreshold,
                countdownId: '0',
                showSimplifiedCountdown: 0,
                'gift-message-text': '',
                currentshipsplitpreference: 'shipWhenever',
                "shippriority.0.shipWhenever": "shipWhenever",
                quantity: task.item_quantity,
                dupOrderCheckArgs: task.dupOrderCheckArgs,
                groupcount: 1,
                snsUpsellTotalCount: '',
                vasClaimBasedModel: 0,
                shiptrialprefix: task.shiptrialprefix,
                primeMembershipTestData: 'NULL',
                csrfToken: task.csrfToken,
                fromAnywhere: 1,
                redirectOnSuccess: 0,
                purchaseTotal: task.purchaseTotal,
                purchaseTotalCurrency: 'USD',
                purchaseID: task.pid,
                purchaseCustomerId: task.purchaseCustomerId,
                useCtb: 1,
                scopeId: task.shiptrialprefix,
                isQuantityInvariant: '',
                'promiseTime-0': task.promiseTime0,
                'promiseAsin-0': task.sku,
                selectedPaymentPaystationId: task.selectedPaymentPaystationId,
                hasWorkingJavascript: 1,
                placeYourOrder1: task.placeYourOrder1,
                'concealment-item-message': "Ship in Amazon packaging selected"
            }
        } else {
            console.log("No shipping method found");
            task.submitData = `isfirsttimecustomer=0&submitFromSPC=1&isTFXEligible=&isFxEnabled=&isFXTncShown=&guaranteetype0.0=GUARANTEED&issss0.0=0&shipsplitpriority0.0=shipWhenever&isShipWhenCompleteValid0.0=0&isShipWheneverValid0.0=1&previousguaranteetype0=GUARANTEED&previousissss0=0&lineitemids0=${task.lineitemids0}&fasttrackExpiration=${task.fasttrackExpiration}&countdownThreshold=${task.countdownThreshold}&showSimplifiedCountdown=0&countdownId=countdownId-0&quantity=${task.item_quantity}&dupOrderCheckArgs=${task.dupOrderCheckArgs}&currentshipsplitpreference=shipWhenever&shippriority.0.shipWhenever=shipWhenever&groupcount=1&snsUpsellTotalCount=&vasClaimBasedModel=0&shiptrialprefix=${task.shiptrialprefix}&primeMembershipTestData=NULL&csrfToken=${task.csrfToken}&fromAnywhere=1&redirectOnSuccess=0&purchaseTotal=${task.purchaseTotal}&purchaseTotalCurrency=USD&purchaseID=${task.pid}&purchaseCustomerId=${task.purchaseCustomerId}&useCtb=1&scopeId=${task.shiptrialprefix}&isQuantityInvariant=&promiseTime-0=${task.promiseTime0}&promiseAsin-0=${task.sku}&selectedPaymentPaystationId=${task.selectedPaymentPaystationId}&hasWorkingJavascript=1&placeYourOrder1=${task.placeYourOrder1}`;
            task.submitData = {
                isfirsttimecustomer: '0',
                submitFromSPC: '1',
                isTFXEligible: '',
                isFxEnabled: '',
                isFXTncShown: '',
                'guaranteetype0.0': "GUARANTEED",
                'issss0.0': '0',
                'shipsplitpriority0.0': 'shipWhenever',
                'isShipWhenCompleteValid0.0': '0',
                'isShipWheneverValid0.0': '1',
                previousguaranteetype0: "GUARANTEED",
                previousissss0: '0',
                lineitemids0: task.lineitemids0,
                fasttrackExpiration: task.fasttrackExpiration,
                countdownThreshold: task.countdownThreshold,
                showSimplifiedCountdown: 0,
                countdownId: '0',
                quantity: task.item_quantity,
                dupOrderCheckArgs: task.dupOrderCheckArgs,
                currentshipsplitpreference: 'shipWhenever',
                'shippriority.0.shipWhenever': 'shipWhenever',
                groupcount: 1,
                snsUpsellTotalCount: '',
                vasClaimBasedModel: 0,
                shiptrialprefix: task.shiptrialprefix,
                primeMembershipTestData: 'NULL',
                csrfToken: task.csrfToken,
                fromAnywhere: 1,
                redirectOnSuccess: 0,
                purchaseTotal: task.purchaseTotal,
                purchaseTotalCurrency: 'USD',
                purchaseID: task.pid,
                purchaseCustomerId: task.purchaseCustomerId,
                useCtb: 1,
                scopeId: task.shiptrialprefix,
                isQuantityInvariant: '',
                'promiseTime-0': task.promiseTime0,
                'promiseAsin-0': task.sku,
                selectedPaymentPaystationId: task.selectedPaymentPaystationId,
                hasWorkingJavascript: 1,
                placeYourOrder1: task.placeYourOrder1,
                'concealment-item-message': "Ship in Amazon packaging selected"
            }
        }


        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Placing Order (2)`);
        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Placing Order (2)`, `good`);
        //while unsuccessful, try to apply {max_attempts} times
        while (!successful && attempts < max_attempts && task.status !== 'stop') {
            if (attempts > 0) {
                await timer(delay);
            }
            try {
                response = await task.client.request({
                    pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                    url: `https://${task.subdomain}.amazon.${task.domain}/gp/buy/spc/handlers/static-submit-decoupled.html?ie=UTF8&groupcount=1`,
                    headers: getNewHeaders([
                        ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                        ["accept-encoding", "gzip, deflate, br"],
                        ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                        ["cache-control", "no-cache"],
                        ["content-type", "application/x-www-form-urlencoded"],
                        ["pragma", "no-cache"],
                        ['user-agent', task.billing_profile.user_agent.string],
                        ["cookie", task.billing_profile.cookieString],
                        ["referer", `https://${task.subdomain}.amazon.${task.domain}/gp/product/${task.sku}`]
                    ]),
                    form: task.submitData,
                    method: "POST"
                });
            } catch (err) {
                //console.log(err.message);
            }

            //confirm order
            if (task.checkoutSuccess != 'success') {
                getNewConfirmation(task, response, 'normal');
                successful = task.checkoutSuccess == 'success'
            } else {
                return 'success'
            }

            attempts++;
        }
        return successful ? 'success' : 'failed';
    } catch (err) {
        console.log(err)
    }
    return success;
}

async function buyboxCarted(task, normalPromos, buyboxResponse) {

    console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Carted (b)`);
    front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Carted (b)`);
    if (task.settings.secondary_webhooks !== false) {
        sendFreebieCartedWebhook(task, task.settings.discord_webhook)
    }
    storeCarted(task)
    updateTaskStatus(task.id, "Carted")

    task.srcRID = bt(buyboxResponse.body, `ue_id = '`, `'`);

    var promoApplied;
    for (let codeI = 0; codeI < normalPromos.length && task.purchaseTotal != 0; codeI++) {
        //if the code is already applied, the carted page will show it, if not, apply it
        if (!buyboxResponse.body.includes(normalPromos[codeI])) {

            //TODO: MAKE THIS FUNCTION LOOP LIKE applyPromo()
            promoApplied = await applyBuyboxPromo(task, normalPromos[codeI]);
            // console.log("promoApplied", codeI, promoApplied.body)
        }
    }

    if (normalPromos.length > 0 && task.purchaseTotal != 0 && promoApplied) {
        //this checks if the error message does not have hidden class after the ones below
        task.promoSuccessfullyApplied = promoApplied.success;

        if (!task.promoSuccessfullyApplied) {
            let errMessage;
            if (promoApplied.body.includes(`["addPromo_`)) {
                errMessage = promoApplied.body.match(/\[\"(addPromo_[^\"]+)\"\]/)[1];
            } else if (promoApplied.body.includes(`There was a problem with some of the items`) || promoApplied.body.includes(`cannot buy this item because it's out of stock`)) {
                errMessage = "Out of Stock";
            } else {
                errMessage = "Status code: " + promoApplied.statusCode;
            }
            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Couldn't apply promo code (${errMessage})`);
            return;
        }

        let itemPrice;
        let tempPrice = bt(bt(promoApplied.body, "Items:", "</tr>"), "$", "<");
        if (tempPrice != "") {
            //if the price is found
            tempPrice = Number(tempPrice)
            if (!isNaN(tempPrice)) {
                //if the price is a number
                itemPrice = tempPrice
            }
        }
        console.log("Item price:", itemPrice);
        if (itemPrice == 0 || itemPrice == undefined) {
            console.log("2itemPrice", itemPrice);
            front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Item price is 0, please notify developer`, "error");
            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Promo b ERROR result: (${promoApplied.statusCode} | error file: ${task.id}_${task.sku}_promoberror.txt)`);
            fs.writeFileSync(`${task.id}_${task.sku}_promoberror.txt`, promoApplied.body);
            return;
        }
        task.itemPrice = itemPrice;
        let orderTotal = Number(bt(bt(promoApplied.body, "Order total:", "</tr>"), "$", "<"))
        console.log("Order total:", orderTotal);
        task.purchaseTotal = orderTotal;
        let totalBeforeTax = Number(bt(bt(promoApplied.body, "Total before tax:", "</tr>"), "$", "<"))
        console.log("Total before tax:", totalBeforeTax);
        task.totalBeforeTax = totalBeforeTax;

    }

    let finalPrice = task.purchaseTotal

    finalPrice = finalPrice.toFixed(2);
    task.finalPrice = finalPrice;

    if (!task.itemPrice || task.itemPrice == "") {
        task.itemPrice = task.item.origPrice
    }

    //TODO: prevent errors if only coupon and no promocode applied after cart. only need to check purchaseTotal discount & max price
    let discount;
    if (task.totalBeforeTax) {
        discount = (task.itemPrice - task.totalBeforeTax) / task.itemPrice * 100;
    } else {
        discount = (task.itemPrice - task.purchaseTotal) / task.itemPrice * 100 + 8;
    }
    task.discount = parseInt(discount);
    console.log("itemPrice", task.itemPrice, "discount: ", discount)
    if ((Number(task.purchaseTotal) <= task.freebie.max_price || finalPrice <= task.freebie.max_price) && discount >= task.freebie.min_discount) {
        //checkout
        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Checking out at $${finalPrice}`);
        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Checking out at $${finalPrice}`);
        updateTaskStatus(task.id, "Placing Order");
        let buyboxCheckoutResponse = await fetchCheckoutSubmit(task);
        if (task.checkoutSuccess == "success") {
            //checkout success

            console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Checkout success`);
            front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | Checkout success`, `good`);
            updateTaskStatus(task.id, "Checkout Success");
            sendFreebieSuccessWebhook(task, task.settings.discord_webhook)
            storeAnalytics(task)
        }
    } else if (discount < task.freebie.min_discount) {
        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Final discount is too low (${discount}%)`);
        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Final discount is too low (${discount}%)`, `warning`);
        updateTaskStatus(task.id, "Checkout Failed");
    } else {
        console.log(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Final price is too high (${finalPrice})`);
        front_logger(`${task.id} | ${task.sku} | ${task.freebie.min_discount}% - $${task.freebie.max_price} | ERR: Final price is too high (${finalPrice})`, `warning`);
        updateTaskStatus(task.id, "Checkout Failed");
    }
    task.waitingToStart = true;
}

async function applyBuyboxPromo(task, promoCode) {
    //init vars
    let successful = false
    let attempts = 0
    let response

    //while code not applied, try to apply {CODE_ATTEMPTS} times
    while (!successful && attempts < CODE_ATTEMPTS) {
        response = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: `https://${task.subdomain}.amazon.${task.domain}/gp/buy/spc/handlers/add-giftcard-promotion.html/ref=ox_spc_gc_add`,
            headers: getNewHeaders([
                ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                ["accept-encoding", "gzip, deflate, br"],
                ["accept-language", "en-US,en;q=0.9"],
                ["cache-control", "no-cache"],
                ["content-type", "application/x-www-form-urlencoded"],
                ["pragma", "no-cache"],
                ["x-amz-checkout-entry-referer-url", `https://${task.subdomain}.amazon.${task.domain}/dp/${task.sku}`],
                ["anti-csrftoken-a2z", task.csrfToken],
                ["x-amz-checkout-page", "spc"],
                ["x-requested-with", "XMLHttpRequest"],
                ["x-amz-checkout-transition", "ajax"],
                ["user-agent", task.billing_profile.user_agent.string],
                ["cookie", task.billing_profile.cookieString],
            ]),
            method: "POST",
            form: {
                purchaseTotal: task.purchaseTotal,
                claimcode: promoCode,
                disablegc: "",
                returnjson: 1,
                returnFullHTML: 1,
                hasWorkingJavascript: 1,
                fromAnywhere: 1,
                cachebuster: Date.now()
            }
        })
        successful = !response.body.includes(`["addPromo_`) && response.statusCode == 200 && !response.body.includes(`There was a problem with some of the items`) && !response.body.includes(`cannot buy this item because it's out of stock`) && response.body.includes(`Items:`)
        attempts++;
    }
    return {
        success: successful,
        response: response,
        body: response.body
    };
}

async function lightningCart(task, lightningCsrf) {
    let response = await task.client.request({
        pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
        url: `https://data.amazon.com/api/marketplaces/ATVPDKIKX0DER/deals/${task.item.dealId}/claim-and-add-to-cart`,
        headers: getNewHeaders([
            ["Origin", "https://www.amazon.com"],
            ["Accept", `application/vnd.com.amazon.api+json; type="deals.claim.response/v1"`],
            ["Accept-Language", "en-US"],
            ["Cache-Control", "no-cache"],
            ["Content-Type", `application/vnd.com.amazon.api+json; type="deals.claim.request/v1"`],
            ["Pragma", "no-cache"],
            ["sec-ch-ua-mobile", "?0"],
            ["sec-ch-ua-platform", "\"Windows\""],
            ["Sec-Fetch-Dest", "empty"],
            ["Sec-Fetch-Mode", "cors"],
            ["Sec-Fetch-Site", "same-site"],
            ["x-api-csrf-token", lightningCsrf],
            ["User-Agent", task.billing_profile.user_agent.string],
            ["Referer", "https://www.amazon.com/"],
            ["Accept-Encoding", "gzip, deflate, br"],
            ["Cookie", task.billing_profile.cookieString],
        ]),
        "body": `{\"devicePreRegistered\":false,\"asin\":\"${task.sku}\",\"quantity\":${task.item_quantity}}`,
        "method": "POST"
    });
    return {
        success: response.statusCode == 200 && response.body.includes(`claimed":true`),
        response: response,
    }
}


async function getItemPage(task) {
    let response = await task.client.request({
        pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
        url: "https://www.amazon.com/dp/" + task.sku,
        headers: getNewHeaders([
            ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
            ["accept-encoding", "gzip, deflate, br"],
            ["accept-language", "en-US,en;q=0.9"],
            ["cache-control", "no-cache"],
            ["content-type", "application/x-www-form-urlencoded"],
            ["pragma", "no-cache"],
            ["user-agent", task.billing_profile.user_agent.string],
            ["cookie", task.billing_profile.cookieString],
        ]),
        method: "GET"
    });
    if (response.statusCode == 200) {
        return {
            success: true,
            response: response,
            aapiCsrfToken: bt(response.body, `aapiCsrfToken" : "`, `"`),
        }
    } else {
        return {
            success: false
        }
    }
}

async function goToNormalCheckout(task) {
    let response = await task.client.request({
        pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
        url: "https://www.amazon.com/gp/cart/desktop/go-to-checkout.html/ref=crt_ewc_proceed_to_chk_dp?hasWorkingJavascript=1&proceedToCheckout.x=1&proceedToCheckout=Submit&fromEWCGiftWrap=1",
        headers: getNewHeaders([
            ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
            ["accept-encoding", "gzip, deflate, br"],
            ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
            ["cache-control", "no-cache"],
            ["content-type", "application/x-www-form-urlencoded"],
            ["pragma", "no-cache"],
            ["user-agent", task.billing_profile.user_agent.string],
            ["cookie", task.billing_profile.cookieString]
        ]),
        method: "GET"
    });
    if (response.statusCode != 200 || !response.body.includes(task.sku)) {
        return {
            success: false
        }
    }

    let body = response.body;
    task.csrfToken = encodeURIComponent(getHtmlValue(body, 'csrfToken'));
    task.pid = getHtmlValue(body, 'purchaseID');
    task.purchaseTotal = Number(getHtmlValue(body, 'purchaseTotal'));
    task.shiptrialprefix = getHtmlValue(body, 'scopeId');
    task.promiseTime0 = getHtmlValue(body, 'promiseTime-0');
    task.selectedPaymentPaystationId = getHtmlValue(body, 'selectedPaymentPaystationId');
    task.purchaseCustomerId = getHtmlValue(body, 'purchaseCustomerId');
    task.guarantee = getHtmlValue(body, 'guaranteetype0.0');
    task.shipsplitpriority0 = getHtmlValue(body, 'shipsplitpriority0.0');
    let tempPrice = bt(bt(body, "Items:", "</tr>"), "$", "<")
    if (tempPrice != "") {
        //if the price is found
        tempPrice = Number(tempPrice)
        if (!isNaN(tempPrice)) {
            //if the price is a number
            task.itemPrice = tempPrice
        }
    }
    task.totalBeforeTax = Number(bt(bt(body, "Total before tax:", "</tr>"), "$", "<"));

    task.reg_root = HTMLParser.parse(body);

    await task.reg_root.querySelectorAll('.ship-option').forEach(function (element) {
        try {
            if (element.text.indexOf('FREE') != -1 && typeof task.shippingmethod === 'undefined') {
                task.shippingid = element.childNodes[0].childNodes[1].rawAttributes['data-shippingofferingid'];
                task.shippingmethod = element.childNodes[0].childNodes[1].childNodes[0].childNodes[0].rawAttributes.value;
            }
        } catch (error) { //errors if .ship-option doesnt exist
            //console.log(error)
        }
    });
    task.placeYourOrder1 = encodeURIComponent(getHtmlValue(body, 'placeYourOrder1'));
    task.dupOrderCheckArgs = encodeURIComponent(getHtmlValue(body, 'dupOrderCheckArgs'));
    task.lineitemids0 = encodeURIComponent(getHtmlValue(body, 'lineitemids0'));
    task.fasttrackExpiration = getHtmlValue(body, 'fasttrackExpiration');
    task.countdownThreshold = getHtmlValue(body, 'countdownThreshold');

    return {
        success: response && (typeof task.pid !== 'undefined' && task.pid !== ""),
        response: response,
        aapiCsrfToken: bt(response.body, `aapiCsrfToken" : "`, `"`),
    }
}