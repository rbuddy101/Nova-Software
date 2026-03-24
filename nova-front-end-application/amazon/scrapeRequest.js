//process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0"; 
const bytenode = require('bytenode');
const v8 = require('v8');

const cheerio = require('cheerio');
var HTMLParser = require('fast-html-parser');
const UserAgent = require('user-agents');
const {
    timer,
    getNewHeaders,
    getHtmlValue,
    clearCart,
    bt,
    getApi,
    createClient,
    randUserAgent
} = require('../functions/functions');

const {
    sendAmazonCartedWebhook
} = require('../webhooks');
const {
    storeCarted
} = require('../analytics');

function updateTaskStatus(task, status) {
    process.send({
        type: 'updateTaskStatus',
        task: task,
        status: status
    })
}

function exception(err) {
    var data = JSON.stringify(err, Object.getOwnPropertyNames(err))
    // console.log(yo)
    process.send({
        type: 'exception',
        exception: data
    })
}

function front_logger(text, status) {
    process.send({
        type: 'front_logger',
        text: text,
        status: status
    })
}

module.exports = {
    turboCheckout,
    clearPrime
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

async function fetchCheckoutSubmit(task) {
    try {
        task.reg_subdomain = 'www';
        if (task.reg_smile) {
            task.reg_subdomain = 'smile';
        }
        var checkout_attempts = 0;
        if (typeof task.shippingmethod !== 'undefined') {
            // task.submitData = `isfirsttimecustomer=0&submitFromSPC=1&isTFXEligible=&isFxEnabled=&isFXTncShown=&order0=${task.shippingmethod}&shippingofferingid0.0=${task.shippingid}&guaranteetype0.0=GUARANTEED&issss0.0=0&shipsplitpriority0.0=shipWhenever&isShipWhenCompleteValid0.0=0&isShipWheneverValid0.0=1&previousshippingofferingid0=${task.shippingid}&previousguaranteetype0=GUARANTEED&previousissss0=0&previousshippriority0=${task.shippingid}&lineitemids0=${task.lineitemids0}&currentshippingspeed=${task.shippingmethod}&previousShippingSpeed0=${task.shippingmethod}&fasttrackExpiration=${task.fasttrackExpiration}&countdownThreshold=${task.countdownThreshold}&showSimplifiedCountdown=0&countdownId=countdownId-0&quantity=${task.item_quantity}&dupOrderCheckArgs=${task.dupOrderCheckArgs}&currentshipsplitpreference=shipWhenever&shippriority.0.shipWhenever=shipWhenever&groupcount=1&snsUpsellTotalCount=&vasClaimBasedModel=0&shiptrialprefix=${task.shiptrialprefix}&primeMembershipTestData=NULL&csrfToken=${task.reg_csrfToken}&fromAnywhere=1&redirectOnSuccess=0&purchaseTotal=${task.purchaseTotal}&purchaseTotalCurrency=USD&purchaseID=${task.reg_pid}&purchaseCustomerId=${task.purchaseCustomerId}&useCtb=1&scopeId=${task.shiptrialprefix}&isQuantityInvariant=&promiseTime-0=${task.promiseTime0}&promiseAsin-0=${task.sku}&selectedPaymentPaystationId=${task.selectedPaymentPaystationId}&hasWorkingJavascript=1&placeYourOrder1=${task.placeYourOrder1}`;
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
                // 'shippingofferingid0.1': task.shippingid,
                // 'guaranteetype0.1': 'GUARANTEED',
                // 'issss0.1': '0',
                // 'shipsplitpriority0.1': 'shipWhenever',
                // 'isShipWhenCompleteValid0.1': '0',
                // 'isShipWheneverValid0.1': '1',
                // 'shippingofferingid0.2': task.shippingid,
                // 'guaranteetype0.2': 'GUARANTEED',
                // 'issss0.2': '0',
                // 'shipsplitpriority0.2': 'shipWhenComplete',
                // 'isShipWhenCompleteValid0.2': '1',
                // 'isShipWheneverValid0.2': '0',
                previousshippingofferingid0: task.shippingid,
                previousguaranteetype0: task.guarantee,
                previousissss0: '0',
                previousshippriority0: 'shipWhenever',
                lineitemids0: task.lineitemids0,
                currentshippingspeed: task.shippingmethod,
                previousShippingSpeed0: task.shippingmethod,
                // issss0: 0,
                // shipsplitpriority0: 'shipWhenever',
                // isShipWhenCompleteValid0: 0,
                // isShipWheneverValid0: 1,
                // previousshippingofferingid0: task.shippingid,
                // previousguaranteetype0: 'GUARANTEED',
                // previousissss0: 0,
                // previousshippriority0: task.shippingid,
                // lineitemids0: task.lineitemids0,
                // currentshippingspeed: task.shippingmethod,
                // previousShippingSpeed0: task.shippingmethod,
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
                csrfToken: task.reg_csrfToken,
                fromAnywhere: 1,
                redirectOnSuccess: 0,
                purchaseTotal: task.purchaseTotal,
                purchaseTotalCurrency: 'USD',
                purchaseID: task.reg_pid,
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
            // task.submitData[task.SDV1StartDeliveryTimeKey] = task.SDV1StartDeliveryTime;
            // task.submitData[task.SDV1EndDeliveryTimeKey] = task.SDV1EndDeliveryTime;
            // task.submitData[task.SDV1ResIDKey] = task.SDV1ResID;
            // task.submitData[task.SDV1carrierSetKey] = task.SDV1carrierSet;
            // task.submitData[SDV1promiseFulfillmentServiceSubclassKey] = task.SDV1promiseFulfillmentServiceSubclass;
            // task.submitData[SDV1promiseMaxShipmentDateKey] = task.SDV1promiseMaxShipmentDate;
            // task.submitData[SDV1promiseMinShipmentDateKey] = task.SDV1promiseMinShipmentDate;
            // task.submitData[SDV1timezoneKey] = task.SDV1timezone;
            // task.submitData[SDV1priceKey] = task.SDV1price;
            // task.submitData[SDV1isMdwLatencyClawbackEnabledKey] = task.SDV1isMdwLatencyClawbackEnabled;
        } else {
            console.log("No shipping method found");
            task.submitData = `isfirsttimecustomer=0&submitFromSPC=1&isTFXEligible=&isFxEnabled=&isFXTncShown=&guaranteetype0.0=GUARANTEED&issss0.0=0&shipsplitpriority0.0=shipWhenever&isShipWhenCompleteValid0.0=0&isShipWheneverValid0.0=1&previousguaranteetype0=GUARANTEED&previousissss0=0&lineitemids0=${task.lineitemids0}&fasttrackExpiration=${task.fasttrackExpiration}&countdownThreshold=${task.countdownThreshold}&showSimplifiedCountdown=0&countdownId=countdownId-0&quantity=${task.item_quantity}&dupOrderCheckArgs=${task.dupOrderCheckArgs}&currentshipsplitpreference=shipWhenever&shippriority.0.shipWhenever=shipWhenever&groupcount=1&snsUpsellTotalCount=&vasClaimBasedModel=0&shiptrialprefix=${task.shiptrialprefix}&primeMembershipTestData=NULL&csrfToken=${task.reg_csrfToken}&fromAnywhere=1&redirectOnSuccess=0&purchaseTotal=${task.purchaseTotal}&purchaseTotalCurrency=USD&purchaseID=${task.reg_pid}&purchaseCustomerId=${task.purchaseCustomerId}&useCtb=1&scopeId=${task.shiptrialprefix}&isQuantityInvariant=&promiseTime-0=${task.promiseTime0}&promiseAsin-0=${task.sku}&selectedPaymentPaystationId=${task.selectedPaymentPaystationId}&hasWorkingJavascript=1&placeYourOrder1=${task.placeYourOrder1}`;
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
                csrfToken: task.reg_csrfToken,
                fromAnywhere: 1,
                redirectOnSuccess: 0,
                purchaseTotal: task.purchaseTotal,
                purchaseTotalCurrency: 'USD',
                purchaseID: task.reg_pid,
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
            //task.submitData = `fromAnywhere=1&csrfToken=${task.reg_csrfToken}&purchaseID=${task.reg_pid}&needsThirdPartyRedirect=&isCC=&isWeChatPayment=&isAlipayAppPayment=&purchaseTotal=${task.purchaseTotal}&paymentDisplayName=&purchaseTotalCurrency=USD&needsAipsRedirect=&requiresUpfrontCharge=&forcePlaceOrder=Place+this+duplicate+order&hasWorkingJavascript=1`
        }
        while (checkout_attempts < task.max && task.status !== 'stop' && task.checkoutSuccess !== 'success') {
            if (task.checkoutSuccess !== 'success' && task.status !== 'stop') {
                try {
                    task.reg_response = await task.client.request({
                        pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                        url: `https://${task.reg_subdomain}.amazon.${task.domain}/gp/buy/spc/handlers/static-submit-decoupled.html?ie=UTF8&groupcount=1`,
                        headers: getNewHeaders(task.reg_headers),
                        form: task.submitData,
                        method: "POST"
                    });
                    task.reg_body = task.reg_response.body;
                    //fs.writeFile('testcheckout' +checkout_attempts +'.html',task.reg_body, function(){})    
                } catch (err) {
                    //console.log(err.message);
                }

                checkout_attempts++;
                //confirm order\
                if (task.checkoutSuccess !== 'success') {
                    getNewConfirmation(task, task.reg_response, 'normal');
                    if (task.billing_profile.user_agent.type.toLowerCase() == 'mobile') {
                        getNewUA(task.reg_headers, 'mobile');
                    } else {
                        getNewUA(task.reg_headers, 'desktop');
                    }
                    await timer(parseInt(task.attempts_delay))
                } else {
                    return 'success'
                }
            }
        }
        checkout_attempts = task.max;
        if (task.billing_profile.type.toLowerCase().indexOf('business') !== -1) {
            task.businessaccdone = true;
        }
    } catch (err) {
        if (task.billing_profile.type.toLowerCase().indexOf('business') !== -1) {
            task.businessaccdone = true;
        }
        checkout_attempts++;
        console.log(err)
    }
}

async function fetchBuyBox(task) {
    try {
        task.reg_subdomain = 'www';
        task.reg_cart_attempts = 0;

        if (task.reg_smile) {
            task.reg_subdomain = 'smile';
        }

        while (task.reg_cart_attempts < task.max && (typeof task.reg_pid === 'undefined' || typeof task.reg_pid === '') && task.status !== 'stop' && task.checkoutSuccess != 'success') {
            // console.log('Getting Buybox ')
            if (task.proxy_list.name !== 'Local IP' && task.proxy_list.items.length != 0) {
                await task.client.changeProxy(task.proxy_list.items[Math.floor(Math.random() * task.proxy_list.items.length)].axiosObj);
            }
            try {
                task.reg_response = await task.client.request({
                    pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                    url: `https://${task.reg_subdomain}.amazon.${task.domain}/gp/product/handle-buy-box/ref=dp_start-bbf_1_glance`,
                    headers: getNewHeaders(task.reg_headers),
                    body: "CSRF=&offerListingID=" + task.offerID + "&session-id=" + task.billing_profile.sid + "&ASIN=" + task.sku + "&isMerchantExclusive=0&merchantID=ATVPDKIKX0DER&isAddon=0&nodeID=&sellingCustomerID=&qid=&sr=&storeID=&tagActionCode=&viewID=glance&rebateId=&ctaDeviceType=desktop&ctaPageType=detail&usePrimeHandler=0&rsid=" + task.billing_profile.sid + "&sourceCustomerOrgListID=&sourceCustomerOrgListItemID=&wlPopCommand=&quantity=" + task.item_quantity + "&submit.buy-now=Submit&dropdown-selection=&dropdown-selection-ubb=",
                    method: "POST"
                });

                task.reg_body = task.reg_response.body;
                task.reg_csrfToken = encodeURIComponent(getHtmlValue(task.reg_body, 'csrfToken'));
                task.reg_pid = getHtmlValue(task.reg_body, 'purchaseID');
                task.purchaseTotal = getHtmlValue(task.reg_body, 'purchaseTotal');
                task.shiptrialprefix = getHtmlValue(task.reg_body, 'scopeId');
                task.promiseTime0 = getHtmlValue(task.reg_body, 'promiseTime-0');
                task.selectedPaymentPaystationId = getHtmlValue(task.reg_body, 'selectedPaymentPaystationId');
                task.purchaseCustomerId = getHtmlValue(task.reg_body, 'purchaseCustomerId');
                task.guarantee = getHtmlValue(task.reg_body, 'guaranteetype0.0');
                task.shipsplitpriority0 = getHtmlValue(task.reg_body, 'shipsplitpriority0.0');

                task.reg_root = HTMLParser.parse(task.reg_body);
                // task.SDV1StartDeliveryTime = getHtmlValue(task.reg_body, 'SDV1-startDeliveryTime-0-[0-9]+');
                // task.SDV1EndDeliveryTime = getHtmlValue(task.reg_body, 'SDV1-endDeliveryTime-0-[0-9]+');
                // task.SDV1ResID = getHtmlValue(task.reg_body, 'SDV1-ResID-0-[0-9]+');
                // task.SDV1carrierSet = getHtmlValue(task.reg_body, 'SDV1-carrierSet-0-[0-9]+');
                // task.SDV1promiseFulfillmentServiceSubclass = getHtmlValue(task.reg_body, 'SDV1-promiseFulfillmentServiceSubclass-0-[0-9]+');
                // task.SDV1promiseMaxShipmentDate = getHtmlValue(task.reg_body, 'SDV1-promiseMaxShipmentDate-0-[0-9]+');
                // task.SDV1promiseMinShipmentDate = getHtmlValue(task.reg_body, 'SDV1-promiseMinShipmentDate-0-[0-9]+');
                // task.SDV1timezone = getHtmlValue(task.reg_body, 'SDV1-timezone-0-[0-9]+');
                // task.SDV1price = getHtmlValue(task.reg_body, 'SDV1-price-0-[0-9]+');
                // task.SDV1isMdwLatencyClawbackEnabled = getHtmlValue(task.reg_body, 'SDV1-isMdwLatencyClawbackEnabled-0-[0-9]+');
                // task.SDV1StartDeliveryTimeKey = task.reg_body.match(/SDV1-startDeliveryTime-0-[0-9]+/g)[0];
                // task.SDV1EndDeliveryTimeKey = task.reg_body.match(/SDV1-endDeliveryTime-0-[0-9]+/g)[0];
                // task.SDV1ResIDKey = task.reg_body.match(/SDV1-ResID-0-[0-9]+/g)[0];
                // task.SDV1carrierSetKey = task.reg_body.match(/SDV1-carrierSet-0-[0-9]+/g)[0];
                // task.SDV1promiseFulfillmentServiceSubclassKey = task.reg_body.match(/SDV1-promiseFulfillmentServiceSubclass-0-[0-9]+/g)[0];
                // task.SDV1promiseMaxShipmentDateKey = task.reg_body.match(/SDV1-promiseMaxShipmentDate-0-[0-9]+/g)[0];
                // task.SDV1promiseMinShipmentDateKey = task.reg_body.match(/SDV1-promiseMinShipmentDate-0-[0-9]+/g)[0];
                // task.SDV1timezoneKey = task.reg_body.match(/SDV1-timezone-0-[0-9]+/g)[0];
                // task.SDV1priceKey = task.reg_body.match(/SDV1-price-0-[0-9]+/g)[0];
                // task.SDV1isMdwLatencyClawbackEnabledKey = task.reg_body.match(/SDV1-isMdwLatencyClawbackEnabled-0-[0-9]+/g)[0];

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
                task.placeYourOrder1 = encodeURIComponent(getHtmlValue(task.reg_body, 'placeYourOrder1'));
                task.dupOrderCheckArgs = encodeURIComponent(getHtmlValue(task.reg_body, 'dupOrderCheckArgs'));
                task.lineitemids0 = encodeURIComponent(getHtmlValue(task.reg_body, 'lineitemids0'));
                task.fasttrackExpiration = getHtmlValue(task.reg_body, 'fasttrackExpiration');
                task.countdownThreshold = getHtmlValue(task.reg_body, 'countdownThreshold');

                // try {
                //     var headers = [
                //         [
                //             "accept", "text/plain, /; q=0.01"
                //         ],
                //         [
                //             "accept-encoding", "gzip, deflate, br"
                //         ],
                //         [
                //             "accept-language", "en-US,en;q=0.9"
                //         ],
                //         [
                //             "content-type", "application/x-www-form-urlencoded"
                //         ],
                //         [
                //             "sec-fetch-dest", "empty"
                //         ],
                //         [
                //             "sec-fetch-mode", "cors"
                //         ],
                //         [
                //             "sec-fetch-site", "same-origin"
                //         ],
                //         [
                //             "x-amz-checkout-page", "spc"
                //         ],
                //         [
                //             "x-requested-with", "XMLHttpRequest"
                //         ],
                //         [
                //             'user-agent', task.billing_profile.user_agent.string
                //         ],
                //         [
                //             "cookie", task.billing_profile.cookieString
                //         ],
                //         [
                //             "referer", `https://${task.reg_subdomain}.amazon.${task.domain}/gp/buy/spc/handlers/display.html?hasWorkingJavascript=1`
                //         ]
                //     ];
                //     task.client.request({
                //         method: "POST",
                //         url: `https://${task.reg_subdomain}.amazon.${task.domain}/gp/buy/spc/handlers/set-delivery-options.html/ref=ox_spc_set_ship_option`,
                //         pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                //         headers: getNewHeaders(headers),
                //         body: `returnpipedata=0&returnFullHTML=1&cachebuster=${Date.now()}&hasWorkingJavascript=1&groupsadded=0&oldoption=undefined.shipWhenComplete&option=undefined.shipWhenComplete&lineitemids0=${task.lineitemids0}&shippingspeed0=undefined&shippingofferingid0=${task.shippingid}&guaranteetype0=GUARANTEED&issss0=1&forceshipsplitpreference0=undefined&shippriority0=shipWhenComplete&preferredSSP0=shipWhenComplete&currentSSP0=shipWhenComplete&isShipWheneverValid0=0&isShipWhenCompleteValid0=1&groupcount=1&isClientTimeBased=1&trialkey=${task.shiptrialprefix}:order0:${task.shippingmethod}`
                //     });
                // } catch (error) {
                //     console.log('Failed to update shipping: ' + error.message)
                // }
                if ((typeof task.reg_pid !== 'undefined' && task.reg_pid !== "") && task.checkoutSuccess != 'success') {
                    if (task.private) {
                        try {
                            var total = parseFloat(task.purchaseTotal)
                            if ((total <= task.watch_price || task.watch_price == 0) && task.status !== 'stop') {
                                task.checkout_type = 'normal';
                                storeCarted(task);
                                if (task.settings.secondary_webhooks !== false) {
                                    sendAmazonCartedWebhook(task.settings.discord_webhook, task)
                                }
                                updateTaskStatus(task.id, "Placing Order");
                                front_logger((task.id + ' | ' + task.sku + ' | Placing Order'), "warning");
                                console.log(task.id + ' | ' + task.sku + ' | Carted');
                                task.carttime = Date.now();
                                task.atc = 'success';
                                await fetchCheckoutSubmit(task);
                                return 'success';
                            } else {
                                console.log("didn't checkout due to price too high")
                            }
                        } catch (error) {
                            console.log(error)
                        }
                    } else {
                        task.checkout_type = 'normal';
                        storeCarted(task);
                        if (task.settings.secondary_webhooks !== false) {
                            sendAmazonCartedWebhook(task.settings.discord_webhook, task)
                        }
                        updateTaskStatus(task.id, "Placing Order");
                        front_logger((task.id + ' | ' + task.sku + ' | Placing Order'), "warning");
                        console.log(task.id + ' | ' + task.sku + ' | Carted');
                        task.carttime = Date.now();
                        task.atc = 'success';
                        await fetchCheckoutSubmit(task);
                        return 'success';
                    }
                }
            } catch (err) {
                console.log(err)
                if (task.billing_profile.user_agent.type.toLowerCase() == 'mobile') {
                    getNewUA(task.reg_headers, 'mobile');
                } else {
                    getNewUA(task.reg_headers, 'desktop');
                }
                //console.log(err.message)
            }
            await timer(parseInt(task.attempts_delay))

            task.reg_cart_attempts++;
        }
        task.reg_cart_attempts = task.max;
    } catch (errOR) {
        console.log('Buybox errored out')
        task.reg_cart_attempts++;
        if (task.billing_profile.type.toLowerCase().indexOf('business') !== -1) {
            task.businessaccdone = true;
        }
        console.log(errOR)
    }

}

async function checkoutPrefetch(task) {
    try {
        console.log('p1')
        await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: `https://www.amazon.com/gp/checkoutprefetch/checkout-prefetch.html?ie=UTF8&checkAuthentication=1&checkDefaults=1&cartInitiateId=${Date.now()}&partialCheckoutCart=1`,
            "headers": getNewHeaders([
                ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                ["accept-language", "en-US,en;q=0.9"],
                ["user-agent", task.billing_profile.user_agent.string],
                ["sec-ch-ua-mobile", "?0"],
                ["sec-fetch-dest", "document"],
                ["sec-fetch-mode", "navigate"],
                ["sec-fetch-site", "none"],
                ["sec-fetch-user", "?1"],
                ["upgrade-insecure-requests", "1"],
                ["referer", "https://www.amazon." + task.domain + "/gp/cart/view.html?ref_=nav_cart"],
                ["cookie", task.billing_profile.cookieString]
            ]),
            "body": null,
            "method": "GET"
        });
        console.log("p2")
    } catch (error) {
        console.log(error);
    }
}

async function startApi(task) {
    try {
        checkoutPrefetch(task);
        task.apicartres = await apiCart(task);
        if (task.apicartres.success) {
            updateTaskStatus(task.id, "Placing Order");
            front_logger((task.id + ' | ' + task.sku + ' | Placing Order'), "warning")

            console.log(task.id + ' | ' + task.sku + ' | Carted');
            task.carttime = Date.now();
            task.atc = 'success';
            task.checkout_type = "apicart";
            task.cart_type = "apicart";
            if (task.settings.secondary_webhooks !== false) {
                sendAmazonCartedWebhook(task.settings.discord_webhook, task)
            }
            try {
                storeCarted(task)
                //updateTaskStatus(task.id, 'Placing Order')
                if (task.status !== 'stop') {
                    task.api_attempts = 0;
                    while (task.status !== 'stop' && task.api_attempts < parseInt(task.max_checkout_attempts) && task.checkoutSuccess != "success") {
                        try {
                            await placeOrderOneClick(task);
                            if (task.checkoutSuccess !== 'success') {
                                getNewConfirmation(task, task.placeorder_response, "placeorder");
                            } else {
                                return 'success'
                            }
                            return 'success'
                        } catch (error) {
                            console.log(error)
                        }
                        task.api_attempts++;
                        await timer(parseInt(task.attempts_delay))
                    }

                }
            } catch (error) {
                await timer(parseInt(task.attempts_delay))

                console.log(error)
            }
        } else if (task.apicartres.getNew) {
            console.log(task.id + ' | ' + task.sku + ' | ATC Failed - Item OOS')
            task.billing_profile.amazonApiCsrfToken = (await getApi(task)).amazonApiCsrfToken;
            if (typeof task.attempts_delay !== 'undefined' && task.attempts_delay !== '') {
                await timer(parseInt(task.attempts_delay))
                if (task.billing_profile.user_agent.type.toLowerCase() == 'mobile') {
                    getNewUA(task.headers0, 'mobile');
                    getNewUA(task.headers1, 'mobile');
                    getNewUA(task.headers2, 'mobile');
                } else {
                    getNewUA(task.headers0, 'desktop');
                    getNewUA(task.headers1, 'desktop');
                    getNewUA(task.headers2, 'desktop');
                }
            }
            // task.checkoutSuccess = 'failed-oos';
        } else {
            console.log(task.id + ' | ' + task.sku + ' | ATC Failed - Item OOS')
            if (typeof task.attempts_delay !== 'undefined' && task.attempts_delay !== '') {
                await timer(parseInt(task.attempts_delay))
                if (task.billing_profile.user_agent.type.toLowerCase() == 'mobile') {
                    getNewUA(task.headers0, 'mobile');
                    getNewUA(task.headers1, 'mobile');
                    getNewUA(task.headers2, 'mobile');
                } else {
                    getNewUA(task.headers0, 'desktop');
                    getNewUA(task.headers1, 'desktop');
                    getNewUA(task.headers2, 'desktop');
                }
            }
            // task.checkoutSuccess = 'failed-oos';
        }
    } catch (error) {
        console.log(error);
    }
}

async function turboCheckoutWhileLoop(task) {
    try {
        console.log(task.id + ' | ' + task.sku + ' | Starting Checkout Loop')
        console.log(task.id + ' | ' + task.sku + ' | Adding Item to Cart')
        task.cart_attempts = -1;
        while (task.cart_attempts < task.max && (typeof task.pid === 'undefined' || task.pid === "") && task.status !== 'stop' && task.checkoutSuccess != 'success') {
            try {
                if (task.proxy_list.name !== 'Local IP' && task.proxy_list.items.length != 0) {
                    await task.client.changeProxy(task.proxy_list.items[Math.floor(Math.random() * task.proxy_list.items.length)].axiosObj);
                }
                if (!task.inf) {
                    task.cart_attempts++;
                }
                var ep = 1;
                switch (ep) {
                    case 2:
                        task.checkout_type = 'turbo-new';
                        task.response = await task.client.request({
                            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                            url: `https://www.amazon.${task.domain}/checkout/initiate?referrer=spc&pipelineType=turbo&clientId=retailsite&temporaryAddToCart=1&isAsync=1&addressID=${task.billing_profile.addressID}&offerListing.1=${task.offerID}&quantity.1=${task.item_quantity}`,
                            headers: getNewHeaders(task.headers0),
                            method: "GET"
                        });
                        task.body = task.response.body;
                        break;
                    case 1:
                        task.checkout_type = 'turbo';
                        task.atcEndpoints = [
                            `https://${task.subdomain}.amazon.${task.domain}/checkout/turbo-initiate?ref_=dp_start-bbf_1_glance_buyNow_2-1&referrer=detail&pipelineType=turbo&clientId=retailwebsite&weblab=RCX_CHECKOUT_TURBO_DESKTOP_PRIME_87783&temporaryAddToCart=1&asin.1=${task.sku}`,
                            `https://${task.subdomain}.amazon.${task.domain}/checkout/turbo-initiate?ref_=pd_bap_m_rp_bn_2_buyNow_3-1&referrer=buyagain&pipelineType=turbo&clientId=retailwebsite&devicestring-override=Browser-SmartPhone&pageSessionId=${task.billing_profile.sid}&temporaryAddToCart=1`,
                            `https://${task.subdomain}.amazon.${task.domain}/checkout/turbo-initiate?ref_=pd_bap_d_rp_bn_1_buyNow_7-3&referrer=buyagain&pipelineType=turbo&clientId=retailwebsite&pageSessionId=${task.billing_profile.sid}&temporaryAddToCart=1`,
                            `https://${task.subdomain}.amazon.${task.domain}/checkout/turbo-initiate?ref_=pd_bap_m_rp_bn_1_buyNow_6-3&referrer=buyagain&pipelineType=turbo&clientId=retailwebsite&devicestring-override=App-SmartPhone&pageSessionId=${task.billing_profile.sid}&temporaryAddToCart=1&discoveredAsins.0=${task.sku}`
                        ]
                        task.atcEndpoint = task.atcEndpoints[Math.floor(Math.random() * task.atcEndpoints.length)]
                        task.response = await task.client.request({
                            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                            url: task.atcEndpoint,
                            headers: getNewHeaders(task.headers1),
                            body: `isAsync=1&addressID=${task.billing_profile.addressID}&asin.1=${task.sku}&offerListing.1=${task.offerID}&quantity.1=${task.item_quantity}`,
                            method: "POST"
                        });
                        task.body = task.response.body;
                        break;
                }
                try {
                    if (task.body.indexOf('characters you see') != -1) {
                        //updateTaskStatus(task.id, 'Captcha')
                        console.log(task.id + ' | ' + task.sku + ' | Checkout Failed - Captcha');
                        // task.checkoutSuccess = 'failed-ratelimited'
                        if (typeof task.attempts_delay !== 'undefined' && task.attempts_delay !== '') {
                            await timer(parseInt(task.attempts_delay))
                            if (task.billing_profile.user_agent.type.toLowerCase() == 'mobile') {
                                getNewUA(task.headers0, 'mobile');
                                getNewUA(task.headers1, 'mobile');
                                getNewUA(task.headers2, 'mobile');
                            } else {
                                getNewUA(task.headers0, 'desktop');
                                getNewUA(task.headers1, 'desktop');
                                getNewUA(task.headers2, 'desktop');
                            }
                            await timer(parseInt(task.attempts_delay))

                        }
                    } else if (task.body.indexOf('turbo-checkout') != -1 && task.body.indexOf('ou cannot buy this item') == -1) {
                        if (typeof task.antiCsrf === 'undefined') {
                            task.root = HTMLParser.parse(task.body);
                            task.csrf_array = (task.root.childNodes[0].childNodes[0].childNodes)
                            task.antiCsrf = (task.csrf_array[task.csrf_array.length - 1].rawAttributes.value)
                            task.placeOrderLink = task.root.querySelector('#place-order-form').rawAttributes.action.replace(/&amp;/g, '&');
                        }
                        if (typeof task.antiCsrf !== 'undefined' && typeof task.placeOrderLink !== 'undefined') {
                            updateTaskStatus(task.id, "Placing Order");
                            front_logger((task.id + ' | ' + task.sku + ' | Placing Order'), "warning")
                            task.carttime = Date.now();
                            task.atc = 'success';
                            if (typeof task.pid === 'undefined' || task.pid === "") {
                                try {
                                    task.pid = task.placeOrderLink.substr(task.placeOrderLink.indexOf('pid=') + 4, 19)
                                    //console.log(task.root.querySelector('.a-color-price').childNodes[0].rawText.trim().substr(1))
                                    task.purchaseTotal = task.root.querySelector('.a-color-price').childNodes[0].rawText.trim().substr(1)
                                    //task.OrderHeaders["anti-csrftoken-a2z"] = task.antiCsrf;
                                    for (let i in task.OrderHeaders) {
                                        if (task.OrderHeaders[i][0] == 'anti-csrftoken-a2z') {
                                            task.OrderHeaders[i][1] = task.antiCsrf;
                                            break;
                                        }
                                    }
                                    if (task.settings.secondary_webhooks) {
                                        sendAmazonCartedWebhook(task.settings.discord_webhook, task)
                                    }
                                } catch (error) {
                                    //console.log(error)
                                }
                                try {
                                    storeCarted(task)
                                    console.log(task.id + ' | ' + task.sku + ' | Carted');
                                    //updateTaskStatus(task.id, 'Placing Order')
                                    if (task.private) {
                                        try {
                                            var total = parseFloat(task.purchaseTotal)
                                            if ((total <= task.watch_price || task.watch_price == 0) && task.status !== 'stop') {
                                                await turboPlaceOrder(task)
                                                return 'success';
                                            }  else {
                                                console.log("didn't checkout due to price too high")
                                            }
                                        } catch (error) {
                                            console.log(error)
                                        }
                                    } else if (task.status !== 'stop') {
                                        await turboPlaceOrder(task)
                                        return 'success';
                                    }
                                } catch (error) {
                                    console.log(error)
                                }
                            }
                        } else {
                            //updateTaskStatus(task.id, 'Item OOS')
                            console.log(task.id + ' | ' + task.sku + ' | ATC Failed - Item OOS.')
                            // task.checkoutSuccess = 'failed-oos'

                            //fs.writeFile('test.html', body, function(){})
                            if (typeof task.attempts_delay !== 'undefined' && task.attempts_delay !== '') {
                                await timer(parseInt(task.attempts_delay))
                            }
                        }
                    } else {
                        //updateTaskStatus(task.id, 'Item OOS')
                        console.log(task.id + ' | ' + task.sku + ' | ATC Failed - Item OOS')
                        if (typeof task.attempts_delay !== 'undefined' && task.attempts_delay !== '') {
                            await timer(parseInt(task.attempts_delay))
                            if (task.billing_profile.user_agent.type.toLowerCase() == 'mobile') {
                                getNewUA(task.headers0, 'mobile');
                                getNewUA(task.headers1, 'mobile');
                                getNewUA(task.headers2, 'mobile');
                            } else {
                                getNewUA(task.headers0, 'desktop');
                                getNewUA(task.headers1, 'desktop');
                                getNewUA(task.headers2, 'desktop');
                            }
                            await timer(parseInt(task.attempts_delay))

                        }
                        // task.checkoutSuccess = 'failed-oos';
                    }
                } catch (error) {
                    console.log(error)
                    await timer(parseInt(task.attempts_delay))

                    try {
                        if (typeof error.message !== 'undefined') {
                            console.log(task.id + ' | ' + task.sku + ' | ATC Failed - Item OOS.')
                        } else {
                            console.log(error)
                        }
                        if (typeof task.attempts_delay !== 'undefined' && task.attempts_delay !== '') {
                            await timer(parseInt(task.attempts_delay))
                            if (task.billing_profile.user_agent.type.toLowerCase() == 'mobile') {
                                getNewUA(task.headers0, 'mobile');
                                getNewUA(task.headers1, 'mobile');
                                getNewUA(task.headers2, 'mobile');
                            } else {
                                getNewUA(task.headers0, 'desktop');
                                getNewUA(task.headers1, 'desktop');
                                getNewUA(task.headers2, 'desktop');
                            }
                        }

                    } catch (err) {
                        console.log(err)
                        await timer(parseInt(task.attempts_delay))

                    }
                }
                task.cart_attempts++;
            } catch (err) {
                console.log('Task ERR: ' + err)
                console.log(err);
                console.log(task.id + ' | ' + task.sku + ' | ATC Failed - Item OOS.')
                await timer(parseInt(task.attempts_delay))
                task.cart_attempts++;
            }
        }
        task.cart_attempts = task.max;
    } catch (error) {
        //exception(error)
        await timer(parseInt(task.attempts_delay))

        try {
            if (typeof error.message !== 'undefined') {
                console.log(task.id + ' | ' + task.sku + ' | ATC Failed - Item OOS.')
            } else {
                console.log(error)
            }
        } catch (err) {
            console.log(err)
        }
    }
}

async function turboCheckout(task) {
    //console.log('Time when Turbo Checkout starts = ' + getFormattedTime())
    try {
        task.businessaccdone = false;
        if (task.smile == true) {
            task.subdomain = 'smile';
        } else {
            task.subdomain = 'www';
        }
        if (task.max_cart_attempts == 0) {
            task.inf = true;
            task.max = 1;
        } else {
            task.max = task.max_cart_attempts
            task.inf = false;
        }

        if ((typeof task.pid === 'undefined' || task.pid === "") && (typeof task.reg_pid === 'undefined' || task.reg_pid === "")) {
            front_logger((task.id + ' | ' + task.sku + ' | Adding to Cart'), 'warning')
            updateTaskStatus(task.id, 'Attempting ATC');
            if (task.billing_profile.type.toLowerCase().indexOf('business') == -1) {
                // startApi(task);
                // await timer(100)
                if (task.sku == "B08FC5L3RG" || task.sku == "B08FC6MR62" || task.sku == "B09DFCB66S" || task.sku == "B09DFHJTF5") {
                    fetchBuyBox(task)
                    await timer(3000)
                    turboCheckoutWhileLoop(task);

                } else {
                    turboCheckoutWhileLoop(task);
                    await timer(100)
                    fetchBuyBox(task)
                }

            } else {
                fetchBuyBox(task)
            }
        } else {
            updateTaskStatus(task.id, "Placing Order");
            front_logger((task.id + ' | ' + task.sku + ' | Placing Order'), "warning")
            if (typeof task.pid !== 'undefined' && task.pid !== '' && !task.private)
                await turboPlaceOrder(task)
            else
                if (!task.private) {
                await fetchCheckoutSubmit(task);
                }
        }
        task.waiting = 0
        while (((task.cart_attempts < parseInt(task.max_cart_attempts) || task.reg_cart_attempts < parseInt(task.max_cart_attempts)) || ((typeof task.pid !== "undefined" && task.pid !== "") || (typeof task.reg_pid !== "undefined" && task.reg_pid !== ""))) &&
            (task.checkout_attempts < parseInt(task.max_checkout_attempts) || task.CheckingOrder == true) &&
            (task.checkoutSuccess != 'success' || task.CheckingOrder == true)) {
            await timer(100);
            task.waiting++
            if (task.waiting > 600) {
                task.attempts++;
                task.checkoutSuccess = 'failed'
                console.log(task.id + ' Task ended')
                return 'failed';
            }
        }
        return 'success';
    } catch (err) {
        task.attempts++;
        console.log(err)
        console.log(task.id + ' Error at checkout')
        task.checkoutSuccess = 'failed'
        return 'failed';
    }
}

async function placeOrderOneClick(task) {
    try {
        task.placeorder_response = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: "https://www.amazon.com/gp/buy/spc/handlers/place-your-decoupled-order.html",
            "headers": getNewHeaders([
                ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                ["accept-language", "en-US,en;q=0.9"],
                ["user-agent", task.billing_profile.user_agent.string],
                ["sec-ch-ua-mobile", "?0"],
                ["sec-fetch-dest", "document"],
                ["sec-fetch-mode", "navigate"],
                ["sec-fetch-site", "none"],
                ["sec-fetch-user", "?1"],
                ["upgrade-insecure-requests", "1"],
                ["referer", "https://www.amazon." + task.domain + "/gp/cart/view.html?ref_=nav_cart"],
                ["cookie", task.billing_profile.cookieString]
            ]),
            "body": null,
            "method": "GET"
        });
    } catch (error) {
        console.log(error);
    }
}

async function turboPlaceOrderLoop(task) {
    //console.log('Time when Turbop Place Order Starts = ' + getFormattedTime())
    try {
        console.log(task.id + ' | ' + task.sku + ' | Starting Place Order Loop')
        task.OrderHeaders = task.OrderHeaders;
        task.checkout_attempts = -1;
        while (task.checkout_attempts < task.max && task.status !== 'stop' && task.checkoutSuccess !== 'success' && typeof task.placeOrderLink !== 'undefined') {
            try {
                if (task.proxy_list.name !== 'Local IP' && task.proxy_list.items.length != 0) {
                    await task.client.changeProxy(task.proxy_list.items[Math.floor(Math.random() * task.proxy_list.items.length)].axiosObj);
                }
                if (!task.inf) {
                    task.checkout_attempts++;
                }
                console.log(task.id + ' | ' + task.sku + ' | Placing Order')
                //updateTaskStatus(task.id, 'Placing Order');
                let ep = 0;
                switch (ep) {
                    case 0:
                        try {
                            //console.log('Time when Turbop Place Order Request Is Sent = ' + getFormattedTime())
                            task.response = await task.client.request({
                                pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                                url: `https://${task.subdomain}.amazon.${task.domain}${task.placeOrderLink}`,
                                headers: task.OrderHeaders,
                                // body: `x-amz-checkout-csrf-token=${task.billing_profile.sid}&ref_=chk_spc_placeOrder&referrer=spc&pid=${task.pid}&pipelineType=turbo&clientId=retailwebsite&temporaryAddToCart=1&hostPage=detail&weblab=RCX_CHECKOUT_TURBO_DESKTOP_NONPRIME_87784&isClientTimeBased=1`,
                                method: "POST"
                            });
                        } catch (error) {
                            try {
                                if (typeof error.message !== 'undefined') {
                                    console.log(task.id + ' | ' + task.sku + ' | ATC Failed - Item OOS.')
                                } else {
                                    console.log(error)
                                }
                            } catch (err) {
                                console.log(error)
                            }
                            await timer(parseInt(task.attempts_delay))

                        }
                        if (task.checkoutSuccess !== 'success') {
                            getNewConfirmation(task, task.response, 'turbo');
                        } else {
                            return 'success'
                        }
                        break;
                }
                if (typeof task.attempts_delay !== 'undefined' && task.attempts_delay !== '') {
                    await timer(parseInt(task.attempts_delay))
                    if (task.billing_profile.user_agent.type.toLowerCase() == 'mobile') {
                        getNewUA(task.OrderHeaders, 'mobile');
                    } else {
                        getNewUA(task.OrderHeaders, 'desktop');
                    }
                }
                await timer(parseInt(task.attempts_delay))

            } catch (error) {
                await timer(parseInt(task.attempts_delay))

            }
        }
        task.checkout_attempts = task.max;
    } catch (err) {
        console.log(err)
        //exception(err)
    }
}

async function turboPlaceOrder(task) {
    try {
        if (task.smile == true) {
            task.subdomain = 'smile';
        } else {
            task.subdomain = 'www';
        }
        if (task.max_checkout_attempts == 0) {
            task.inf = true;
            task.max = 1;
        } else {
            task.max = task.max_checkout_attempts;
            task.inf = false;
        }
        //front_logger((task.id + ' | ' + task.sku + ' | Placing Order'), 'warning')
        // if (typeof task.reg_pid === 'undefined' || task.reg_pid === "") { //if not carted on buybox
        await turboPlaceOrderLoop(task);
        // }
        return 'success';
    } catch (err) {
        console.log(err)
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
        if (res.headers.headers["location"] == 'undefined') {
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
            if (checkoutType == "placeorder") {
                console.log(res.body)
                task.orderID = res.body.match(/[0-9]{3}-[0-9]{7}-[0-9]{7}/)[0];
                try {
                    task.deliveryEstimate = res.body.match(/\\\"delivery-date\\\">(.*)<\/span>/)[1];
                } catch (error) {

                }
                console.log("Getting purchase total")
                await getPurchaseTotal(task);
            } else {
                console.log(checkoutType)
                task.orderID = await getOrderNum(task);
            }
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

async function clearPrime(task) {
    try {
        if (task.smile == true) {
            task.subdomain = 'smile';
        } else {
            task.subdomain = 'www';
        }
        if (!task.client) {
            task.client = await createClient()
        }
        if (task.proxy_list.name !== 'Local IP' && task.proxy_list.items.length != 0) {
            await task.client.changeProxy(task.proxy_list.items[Math.floor(Math.random() * task.proxy_list.items.length)].axiosObj);
        }

        task.userAgent = randUserAgent(task.billing_profile.user_agent.type.toLowerCase() == 'mobile' ? 'mobile' : 'desktop').toString()

        task.PrimeHeaders = [
            ["accept", "*/*"],
            ["accept-encoding", "gzip, deflate, br"],
            ["accept-language", "en-US,en;q=0.9"],
            ["cache-control", "max-age=0"],
            ["upgrade-insecure-requests", "1"],
            ['user-agent', task.userAgent],
            ["cookie", task.billing_profile.cookieString]
        ];
        task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            'url': `https://smile.amazon.${task.domain}/gp/buy/prime/handler.html/ref=prime_pdp_nt_fi?redirectPath=%2Fgp%2Fprime%2Fpip%2Fproceed.html&ie=UTF8&action.checkoutInterstitialDecline.x=120&eventCode=105`,
            headers: getNewHeaders(task.PrimeHeaders),
            body: null,
            method: "GET",
        });

    } catch (error) {
        console.log(error)
    }
}

async function reqApiCart(task) {
    try {
        var res = await task.client.request({
            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
            url: "https://data.amazon." + task.domain + "/api/marketplaces/" + task.marketplaceID + "/cart/carts/retail/items?ref_=aod_dpdsk_new_" + (Math.floor(Math.random() * 50) + 1),
            headers: getNewHeaders([
                ["origin", "https://www.amazon." + task.domain],
                ["accept", `application/vnd.com.amazon.api+json; type="cart.add-items/v1"`],
                ["accept-language", "en-US"],
                ["content-type", `application/vnd.com.amazon.api+json; type="cart.add-items.request/v1"`],
                ["x-api-csrf-token", task.billing_profile.amazonApiCsrfToken],
                ["sec-fetch-mode", "cors"],
                ["sec-fetch-site", "same-site"],
                ["sec-fetch-dest", "empty"],
                ["sec-fetch-user", "?1"],
                ["user-agent", task.billing_profile.user_agent.string],
                ["referer", "https://www.amazon." + task.domain],
                ["cookie", task.billing_profile.cookieString]
            ]),
            body: `{\"items\":[{\"asin\":\"` + task.sku + `\",\"offerListingId\":\"` + task.offerID + `\",\"quantity\":` + task.item_quantity + `}]}`,
            method: "POST"
        })
        return res;
    } catch (error) {
        console.log(error);
    }
}

async function apiCart(task) {
    try {
        var res = await reqApiCart(task);

        //if statusCode == 422 or 503, atc failed, else if statusCode == 200 && res.body.includes("cart.add-items/v1") then carted successfully, else get new api key
        if (res.statusCode == 422 || res.statusCode == 503) {
            return {
                success: false,
                statusCode: res.statusCode
            }
        }
        if (res.statusCode == 200 && res.body.includes("cart.count/v1")) {
            var body = JSON.parse(res.body);
            if (body.entity.count.entity.items > body.entity.items[0].quantity) {
                //call clear cart excluding carted item id then place order
                console.log('rm extra')
                var cartRes = await clearCart(task, body.entity.items[0].id);
                if (cartRes.status === "max") {
                    return {
                        success: false,
                        getNew: true
                    }
                }
            }
            return {
                success: true,
                statusCode: res.statusCode
            }
        }
    } catch (error) {
        console.log(error);
    }
    return {
        success: false,
        getNew: true
    }
}
// async function apiGetCart(task){
// 	try {
// 		var cart = await reqApiCartSummary(task);
// 		console.log(cart)
// 		console.log(cart.body)
// 	} catch (error) {
// 		console.log(error)
// 	}
// }
// async function reqApiCartSummary(task){
// 	var res = await task.client.request({
// 		pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
// 		url: "https://data.amazon." + task.domain + "/api/marketplaces/" + task.marketplaceID + "/cart/summary",
// 		headers: getNewHeaders([
// 			["origin", "https://www.amazon." + task.domain],
// 			["accept", `application/vnd.com.amazon.api+json; type="cart.summary/v1"`], //;expand="cart(cart.summary/v1)"
// 			["accept-language", "en-US"],
// 			["content-type", `application/vnd.com.amazon.api+json; type="cart.summary/v1"`],
// 			["x-api-csrf-token", task.billing_profile.amazonApiCsrfToken],
// 			['x-requested-with', 'com.amazon.mShop.android.shopping'],
// 			["sec-fetch-mode", "cors"],
// 			["sec-fetch-site", "same-site"],
// 			["sec-fetch-dest", "empty"],
// 			["user-agent", 'Amazon.com/16.21.0.100 (Android/7.1.2/SM-G988N)'],//task.billing_profile.user_agent.string],
// 			["referer", "https://www.amazon." + task.domain],
// 			["cookie", task.billing_profile.cookieString]
// 		]),
// 		// body: null,
// 		method: "GET"
// 	})
// 	return res;
// }