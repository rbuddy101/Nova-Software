const bytenode = require('bytenode');
const v8 = require('v8');
const cheerio = require('cheerio');
// Array of currently running tasks
let activeTasks = [];
var global_settings = {}
let privateSkus = [];
let privateSkusCodes = [];

process.on('uncaughtException', function (error) {
    // sentry.ex(err)
    console.error('uncaughtException');
    console.error(error);
    console.log("Node NOT Exiting...");
});
process.on('error', function (error) {
    // sentry.ex(err)
    console.error(error);
    console.log("Node NOT Exiting...");
});

const public_hook = process.env.PUBLIC_DISCORD_WEBHOOK || '';
const {
    sendAmazonSuccessWebhook,
    sendWalmartSuccessWebhook
} = require('./webhooks');

const {
    turboCheckout,
    clearPrime
} = require('./amazon/scrapeRequest');

const {
    walmartATC,
    walmartGetCheckoutPage,
    walmartPayment,
    wmInit,
    wmIssueTicket,
    wmValidateTickets,
    clearWMCart,
    buyNowWM
} = require('./Walmart/requests');

const {
    freebieMain
} = require('./freebie/requests');

const {
    storeAnalytics
} = require('./analytics');

const {
    timer,
    getNewHeaders,
    getRandomInt,
    getFormattedTime,
    clearCart,
    bt,
    getApi,
    createClient,
    createWMClient,
    getNewPX3,
    getSecChUa,
    randUserAgent
} = require('./functions/functions');
// const sentryy = require('./sentry')
// var sentry = new sentryy.Logr(false);

var fetchingApiCsrfs = false;

// Start of Task Manager /
function taskManager(task, action) {

    return new Promise((resolve, reject) => {
        try {
            switch (action) {
                case 'start':
                    try {
                        //front_logger(`Started task ${task.id}`)
                        //console.log(task)
                        activeTasks[task.id] = task;
                        activeTasks[task.id].settings = global_settings;
                        activeTasks[task.id].http = 'https'
                        activeTasks[task.id].min_delay = parseInt(activeTasks[task.id].min_delay);
                        activeTasks[task.id].max_delay = parseInt(activeTasks[task.id].max_delay);
                        activeTasks[task.id].waitingToStart = true;
                        activeTasks[task.id].domain = "com";
                        if (typeof activeTasks[task.id].billing_profile.domain !== "undefined") {
                            activeTasks[task.id].domain = activeTasks[task.id].billing_profile.domain;
                        }
                        if (task.watch_price == 0 || task.private) {
                            activeTasks[task.id].private = true
                            if (task.site !== "Walmart" && privateSkusCodes.indexOf(task.sku) == -1) {
                                console.log("Creating private amz monitor for sku: " + task.sku)
                                privateSkusCodes.push(task.sku)
                                privateSkus.push({
                                    sku: task.sku,
                                    site: task.site,
                                    proxy_list: task.proxy_list,
                                    domain: activeTasks[task.id].domain
                                })

                            }
                            try {
                                if (task.watch_price !== 0) {
                                    task.watch_price = parseFloat(task.watch_price)
                                }
                            } catch (error) {

                            }
                        } else {
                            activeTasks[task.id].private = false
                        }
                        switch (activeTasks[task.id].domain) {
                            case 'com':
                                activeTasks[task.id].pageID = `1B968C98-A098-49C1-86EC-C1623C908E2A`;
                                activeTasks[task.id].marketplaceID = `ATVPDKIKX0DER`;
                                break;
                            case 'ca':
                                activeTasks[task.id].pageID = `1B968C98-A098-49C1-86EC-C1623C908E2A`;
                                activeTasks[task.id].marketplaceID = `A2EUQ1WTGCTBG2`;
                                break;
                            case 'co.uk':
                                activeTasks[task.id].pageID = `5D96C4AA-F0F4-415F-90A4-B202C6B03A17`;
                                activeTasks[task.id].marketplaceID = `A1F83G8C2ARO7P`;
                                break;
                            case 'co.jp':
                                activeTasks[task.id].pageID = `DA8DB903-A335-4CF5-AA32-77513A17D9F8`;
                                activeTasks[task.id].marketplaceID = `A1VC38T7YXB528`;
                                break;
                            case 'it':
                                activeTasks[task.id].pageID = `178882AF-AABF-439E-8C0B-8D9EEC2776F1`;
                                activeTasks[task.id].marketplaceID = `APJ6JRA9NG5V4`;
                                break;
                        }
                        switch (task.site) {
                            case 'amazonca':
                            case 'amazonjp':
                            case 'amazonuk':
                            case 'amazonit':
                            case 'Amazon':
                                if (activeTasks[task.id].smile == true) {
                                    activeTasks[task.id].subdomain = 'smile';
                                } else {
                                    activeTasks[task.id].subdomain = 'www';
                                }
                                activeTasks[task.id].reg_headers = [
                                    ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                                    ["accept-encoding", "gzip, deflate, br"],
                                    ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                                    ["cache-control", "no-cache"],
                                    ["content-type", "application/x-www-form-urlencoded"],
                                    ["pragma", "no-cache"],
                                    ['user-agent', activeTasks[task.id].billing_profile.user_agent.string],
                                    ["cookie", activeTasks[task.id].billing_profile.cookieString],
                                    ["referer", `https://${activeTasks[task.id].subdomain}.amazon.${activeTasks[task.id].domain}/gp/product/${activeTasks[task.id].sku}`]
                                ];
                                activeTasks[task.id].headers0 = [
                                    ["accept", "*/*"],
                                    ["accept-encoding", "gzip, deflate, br"],
                                    ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                                    ["user-agent", activeTasks[task.id].billing_profile.user_agent.string],
                                    ["cookie", activeTasks[task.id].billing_profile.cookieString],
                                ]
                                activeTasks[task.id].headers1 = [
                                    ["accept", "*/*"],
                                    ["accept-encoding", "gzip, deflate, br"],
                                    ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                                    ["cache-control", "no-cache"],
                                    ["content-type", "application/x-www-form-urlencoded"],
                                    ["pragma", "no-cache"],
                                    ["x-amz-checkout-entry-referer-url", `https://${activeTasks[task.id].subdomain}.amazon.${activeTasks[task.id].domain}/gp/buyagain?ref_=navm_em_mobile_menu_buy_again_0_1_1_4`],
                                    ["x-amz-support-custom-signin", "1"],
                                    ["x-amz-turbo-checkout-dp-url", `https://${activeTasks[task.id].subdomain}.amazon.${activeTasks[task.id].domain}/gp/buyagain?ref_=navm_em_mobile_menu_buy_again_0_1_1_4`],
                                    ["x-requested-with", "XMLHttpRequest"],
                                    ["x-amz-checkout-csrf-token", activeTasks[task.id].billing_profile.sid],
                                    ["user-agent", activeTasks[task.id].billing_profile.user_agent.string],
                                    ["cookie", activeTasks[task.id].billing_profile.cookieString],
                                ]
                                activeTasks[task.id].headers2 = [
                                    ["host", `${activeTasks[task.id].subdomain}.amazon.${activeTasks[task.id].domain}`],
                                    ["upgrade-insecure-requests", "1"],
                                    ["origin", `https://${activeTasks[task.id].subdomain}.amazon.${activeTasks[task.id].domain}`],
                                    ["content-type", "application/x-www-form-urlencoded"],
                                    ["user-agent", activeTasks[task.id].billing_profile.user_agent.string],
                                    ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                                    ["referer", `https://${activeTasks[task.id].subdomain}.amazon.${activeTasks[task.id].domain}/`],
                                    ["accept-encoding", "gzip, deflate, br"],
                                    ["accept-language", "en-US,en;q=0.9"],
                                    ["x-amz-checkout-csrf-token", activeTasks[task.id].billing_profile.sid],
                                    ["cookie", activeTasks[task.id].billing_profile.cookieString],
                                ]
                                activeTasks[task.id].OrderHeaders = [
                                    ["accept-encoding", "gzip, deflate, br"],
                                    ["x-amz-checkout-entry-referer-url", `https://${activeTasks[task.id].subdomain}.amazon.${activeTasks[task.id].domain}/gp/product/${activeTasks[task.id].sku}/ref=crt_ewc_title_oth_1?ie=UTF8&psc=1&smid=ATVPDKIKX0DER`],
                                    ['anti-csrftoken-a2z', ''],
                                    ["content-type", "application/x-www-form-urlencoded"],
                                    ["accept", "*/*"],
                                    ["x-requested-with", "XMLHttpRequest"],
                                    ["x-amz-checkout-csrf-token", activeTasks[task.id].billing_profile.sid],
                                    ["dnt", "1"],
                                    ["user-agent", activeTasks[task.id].billing_profile.user_agent.string],
                                    ["cookie", activeTasks[task.id].billing_profile.cookieString]
                                ]
                                activeTasks[task.id].reg_headers = getNewHeaders(activeTasks[task.id].reg_headers);
                                activeTasks[task.id].headers0 = getNewHeaders(activeTasks[task.id].headers0);
                                activeTasks[task.id].headers1 = getNewHeaders(activeTasks[task.id].headers1);
                                activeTasks[task.id].headers2 = getNewHeaders(activeTasks[task.id].headers2);
                                activeTasks[task.id].OrderHeaders = getNewHeaders(activeTasks[task.id].OrderHeaders);
                                activeTasks[task.id].shouldWait = false;
                                break;
                            case 'Walmart':
                                task.secchua = getSecChUa();
                                // console.log("taskcurr: " + task.secchua);
                                if (activeTasks[task.id].sku == '468270684') {
                                    startWalmartCloudTask({ //FOR TESTING, REMOVE
                                        offerid: '7A4B26AB74B249788C5038F6E54D8456', //FOR TESTING, REMOVE
                                        sku: '468270684', //FOR TESTING, REMOVE
                                        name: 'Anker PowerLine Select + USB-C to Nylon Braided Lightning', //FOR TESTING, REMOVE
                                        img: 'https://i5.walmartimages.com/asr/144ec7d5-393f-4fae-b605-712482279924.8660f19d74f9de0dff5bfc02e0d70f7c.jpeg?odnWidth=undefined&odnHeight=undefined&odnBg=ffffff', //FOR TESTING, REMOVE
                                        lineItemId: `7DMJCWFPCTQD`,
                                        site: `Walmart`
                                    }) //FOR TESTING, REMOVE
                                }
                                break;
                            case 'freebie':
                                if (activeTasks[task.id].smile == true) {
                                    activeTasks[task.id].subdomain = 'smile';
                                } else {
                                    activeTasks[task.id].subdomain = 'www';
                                }
                        }
                        resolve(true, 'task added to queue');
                    } catch (error) {
                        console.log(error);
                        reject(false, error);
                    }
                    break;
                case 'stop':
                    try {
                        activeTasks.splice(activeTasks.indexOf(activeTasks[task.id]), 1);
                        resolve(true, 'task successfully removed from queue')
                    } catch (error) {
                        console.log(error);
                        reject(false, error);
                    }
                    break;
            }
        } catch (error) {
            console.log(error);
        }
    })
}

function stopTask(task) {
    try {
        //console.log('stopping task with id ' + task.id)
        if (activeTasks[task.id]) //prevent undefined error
            activeTasks[task.id].status = "stop";
    } catch (err) {
        console.log(err)
    }
}

try {
    setInterval(async function () {
        try {
            getProfiles()

        } catch (err) {
            //console.log(err)
        }
    }, 6000000)
} catch (err) {
    //console.log(err)
}

async function updateProfiles(profiles) {
    try {
        profiles.forEach(async function (profile) {
            try {
                if (typeof profile.cookieString !== 'undefined' && profile.cookieString.length > 1 && profile.module == 'Amazon') {
                    if (profile.proxy === 'local' || profile.proxy == 'Local Ip' || profile.proxy == 'Local IP') {
                        profile.axiosObj = "";
                    } else {
                        profile.proxy = profile
                            .proxy
                            .substr(profile.proxy.indexOf('://') + 3);
                        if (profile.proxy.indexOf('@') == -1) {
                            profile.axiosObj = `http://${profile.proxy.split(':')[0]}:${profile.proxy.split(':')[1]}`
                            return;
                        } else {
                            try {
                                profile.axiosObj = `http://${profile.proxy.split('@')[0].split(':')[0]}:${profile.proxy.split('@')[0].split(':')[1]}@${profile.proxy.split('@')[1].split(':')[0]}:${profile.proxy.split('@')[1].split(':')[1]}`

                            } catch (err) {}
                        }
                    }
                    //todo: keep 1 per profile and dont re-create @hirshey
                    var client = await createClient(profile.axiosObj);
                    const res = await client.request({
                        pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                        url: "https://www.amazon.com/",
                        method: 'GET',
                        headers: [
                            ["accept", "*/*"],
                            ["accept-encoding", "gzip, deflate, br"],
                            ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                            ["cache-control", "no-cache"],
                            ["content-type", "application/x-www-form-urlencoded"],
                            ["pragma", "no-cache"],
                            ["rtt", "50"],
                            ["sec-ch-ua", "\" Not;A Brand\";v=\"99\", \"Google Chrome\";v=\"91\", \"Chromium\";v=\"91\""],
                            ["sec-ch-ua-mobile", "?0"],
                            ["sec-fetch-dest", "empty"],
                            ["sec-fetch-mode", "cors"],
                            ["sec-fetch-site", "same-origin"],
                            ["user-agent", profile.user_agent.string],
                            ["cookie", profile.cookieString],
                        ],
                        body: null
                    });
                }
            } catch (err) {
                console.log(err)
            }
            try {
                var response = await client.request({
                    pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                    "url": `https://www.amazon.${profile.domain}/gp/cart/view.html?ref_=nav_cart`,
                    "headers": [
                        ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                        ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                        ["downlink", "5.75"],
                        ["ect", "4g"],
                        ["rtt", "50"],
                        ["user-agent", profile.user_agent.string],
                        ["sec-ch-ua-mobile", "?0"],
                        ["sec-fetch-dest", "document"],
                        ["sec-fetch-mode", "navigate"],
                        ["sec-fetch-site", "none"],
                        ["sec-fetch-user", "?1"],
                        ["upgrade-insecure-requests", "1"],
                        ["cookie", profile.cookieString],
                    ],
                    "body": null,
                    "method": "GET"
                });

                var body = response.data;
                $ = cheerio.load(body);
                var requestID = encodeURIComponent($('#activeCartViewForm > input[name="requestID"]').attr('value'));
                var timeStamp = encodeURIComponent($('#activeCartViewForm > input[name="timeStamp"]').attr('value'));
                var token = encodeURIComponent($('#activeCartViewForm > input[name="token"]').attr('value'));
                var itemIdArr = [];
                $('#activeCartViewForm input[data-action="delete"]').map(function (i, el) {
                    itemIdArr.push(encodeURIComponent($(this).attr('name').substring(14)));
                })
                if (itemIdArr.length != 0) {
                    console.log("Items found in cart. Removing...")
                    for (i = 0; i < itemIdArr.length; i++) {
                        await client.request({
                            pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                            "url": `https://www.amazon.${profile.domain}/cart/ref=ox_sc_cart_actions_1`,
                            "headers": [
                                ["accept", "application/json, text/javascript, */*; q=0.01"],
                                ["accept-language", "en-US,en;q=0.9,la;q=0.8"],
                                ["content-type", "application/x-www-form-urlencoded; charset=UTF-8;"],
                                ["downlink", "5.8"],
                                ["ect", "4g"],
                                ["rtt", "50"],
                                ["user-agent", profile.user_agent.string],
                                ["sec-ch-ua-mobile", "?0"],
                                ["sec-fetch-dest", "empty"],
                                ["sec-fetch-mode", "cors"],
                                ["sec-fetch-site", "same-origin"],
                                ["x-aui-view", "Desktop"],
                                ["x-requested-with", "XMLHttpRequest"],
                                ["cookie", profile.cookieString],
                                ["referer", "https://smile.amazon.com/gp/cart/view.html?ref_=nav_cart"],

                            ],
                            "body": `hasMoreItems=true&timeStamp=${timeStamp}&token=${token}&requestID=${requestID}&closeAddonUpsell=1&submit.cart-actions=1&pageAction=cart-actions&actionPayload=%5B%7B%22type%22%3A%22DELETE_START%22%2C%22payload%22%3A%7B%22itemId%22%3A%22${itemIdArr[i]}%22%2C%22list%22%3A%22activeItems%22%2C%22relatedItemIds%22%3A%5B%5D%2C%22isPrimeAsin%22%3Afalse%7D%7D%5D&displayedSavedItemNum=0`,
                            "method": "POST"
                        });
                    }
                }
            } catch (error) {}
            //CLOSE CLIENT HERE
        })
    } catch (err) {
        console.log(err)
    }
}

try {
    //periodically testes accounts
    setInterval(async function () {
        try {
            if (accountsMonitoring.length > 0) {
                process.send({
                    type: 'profiles-test',
                    profiles: hiveMonitors
                })
            } else {
                console.log('No Active tasks need profiles tested')
            }
        } catch (err) {}
        //sends every 12 hours
    }, 43200000)
} catch (error) {
    console.log(error)
}

var items = []

async function callGetApi(task, attempt) {
    try {
        if (!attempt) {
            attempt = 0;
        } else if (attempt > 5) {
            return;
        }
        var apiRes = await getApi(task);
        try {
            if (apiRes.amazonApiCsrfToken == "") {
                return;
            }
        } catch (error) {
            console.log("Retrying csrf token")
            apiRes = await getApi(task);

            if (apiRes.amazonApiCsrfToken == "") {
                return;
            }
        }
        for (let atask in activeTasks) {
            try {
                if (activeTasks[atask].billing_profile.id == apiRes.profileid) {
                    activeTasks[atask].billing_profile.amazonApiCsrfToken = apiRes.amazonApiCsrfToken;
                }
            } catch (error) {
                //console.log(error)
            }
        }
        clearCart(task);
    } catch (error) {
        console.log(error);
        await timer(1000);
        callGetApi(task, attempt++);
    }
}

// async function getApiCsrfs(init) {
//     try {
//         if (fetchingApiCsrfs) {
//             return;
//         }
//         let apiProfilesArr = [];
//         fetchingApiCsrfs = true;
//         await timer(5000)
//         for (let task in activeTasks) {
//             try {
//                 if (activeTasks[task].site.toLowerCase().includes('amazon') && activeTasks[task].waitingToStart &&
//                     !apiProfilesArr.includes(activeTasks[task].billing_profile.id) && (!init || !activeTasks[task].billing_profile.amazonApiCsrfToken)) {
//                     callGetApi(activeTasks[task]);
//                     apiProfilesArr.push(activeTasks[task].billing_profile.id);
//                     await timer(30);
//                 }
//             } catch (error) {
//                 console.log(error)
//             }
//         }
//         fetchingApiCsrfs = false;
//     } catch (err) {
//         //console.log(err)
//     }
// }

// async function apiInterval() {
//     try {
//         while (true) {
//             await timer(Math.round(Math.random() * 240000) + 550000);
//             getApiCsrfs();
//         }
//     } catch (error) {
//         console.log(error)
//     }
// }
// apiInterval();

try {
    setInterval(async function () {
        try {
            let accountsCleared = [];
            for (let task in activeTasks) {
                try {
                    if (activeTasks[task].site.toLowerCase() == 'amazon' && activeTasks[task].waitingToStart == true) {
                        if (!accountsCleared.includes(activeTasks[task].billing_profile.email)) {
                            clearPrime(activeTasks[task]);
                            accountsCleared.push(activeTasks[task].billing_profile.email);
                        }
                    }
                } catch (error) {
                    //console.log(error)
                }
            }
        } catch (err) {
            //console.log(err)
        }
    }, 5400000) //clears prime for running accounts every 1.5 hours
} catch (error) {
    //console.log(error)
}

try {
    setInterval(async function () {
        try {
            for (task in activeTasks) {
                try {
                    if (activeTasks[task].site.toLowerCase() == 'amazon' && activeTasks[task].status === 'Running' && typeof activeTasks[task].carttime !== 'undefined' && (parseInt(Date.now()) - parseInt(activeTasks[task].carttime) > 43200000)) {
                        activeTasks[task].carttime = undefined;
                        activeTasks[task].reg_pid = undefined;
                        activeTasks[task].reg_csrfToken = undefined;
                        activeTasks[task].pid = undefined;
                        activeTasks[task].placeOrderLink = undefined;
                        activeTasks[task].antiCsrf = undefined;
                        activeTasks[task].lineitemids0 = undefined;
                        activeTasks[task].shippingid = undefined;
                        activeTasks[task].shippingmethod = undefined;
                        activeTasks[task].shiptrialprefix = undefined;
                        activeTasks[task].businessaccountdone = undefined;
                        activeTasks[task].checkout_type = undefined;
                        activeTasks[task].cart_type = undefined;
                        activeTasks[task].waitingToStart = true;
                        front_logger(
                            (activeTasks[task].id + ' | ' + activeTasks[task].sku + ' | Cart removed after 1' +
                                '2 hours, monitoring cloud'),
                            "warning"
                        );
                        updateTaskStatus(activeTasks[task].id, "Monitoring Cloud");
                    }
                } catch (error) {
                    //console.log(error)
                }
            }
        } catch (err) {
            //console.log(err)
        }
    }, 600000) //clears carts that are longer than 12 hours
} catch (error) {
    //console.log(error)
}
// Private monitoring
try {
    setInterval(async function () {
        try {
            for (let s = 0; s <= privateSkus.length; s++) {
                try {
                    await privateScrape(privateSkus[s])
                    await timer(10000)
                } catch (error) {
                    console.log(error)
                }
            }
        } catch (err) {
            console.log(err)
        }
    }, 60000)
} catch (error) {
    //console.log(error)
}

async function privateScrape(skuObj) {
    try {
        //get client at count index (mod% length of array to loop through all clients)
        if (!skuObj.client) {
            skuObj.client = await createClient()
        }

        if (skuObj.proxy_list.name !== 'Local IP' && skuObj.proxy_list.items.length != 0) {
            await skuObj.client.changeProxy(skuObj.proxy_list.items[Math.floor(Math.random() * skuObj.proxy_list.items.length)].axiosObj);
        } else {
            console.log("Scraping with no proxy, this isn't reccomended")
            await skuObj.client.changeProxy(null)
        }

        var options = {
            method: 'GET',
            url: `https://www.amazon.${skuObj.domain}/dp/` + skuObj.sku,
            timeout: 10000,
            headers: getNewHeaders([
                ['upgrade-insecure-requests', '1'],
                ['user-agent', randUserAgent("desktop")],
                ["accept", 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9'],
                ['sec-fetch-site', 'none'],
                ['sec-fetch-mode', 'navigate'],
                ['sec-fetch-user', '?1'],
                ['sec-fetch-dest', 'document'],
                // ['sec-ch-ua', '"Chromium";v="106", "Google Chrome";v="106", "Not;A=Brand";v="99"'],
                ['sec-ch-ua-mobile', '?1'],
                ['sec-ch-ua-platform', '"Windows"'],
                ['accept-encoding', 'gzip, deflate, br'],
                ['accept-language', 'en-US,en;q=0.9']
            ])
        };
        try {
            response = await skuObj.client.request(options)

            if (response.statusCode != 200) {
                console.log("Private scrape returned" + response.statusCode);
                return;
            }
            let $ = cheerio.load(response.body);
            // console.log('Checking SKU: '+line)

            var flagged = $('body > div > div.a-row.a-spacing-double-large > div.a-box.a-alert.a-alert-info.a-spacing-base > div > p').text();
            var dogged = $('head > title').text();
            var sold_By = $('#tabular-buybox > div.tabular-buybox-container > div:nth-child(4) > div > span').text();
            if (flagged.includes('Sorry,')) {
                //  console.log('IP Flagged or No Item Exists at this time')

            } else if (dogged.includes("Amazon.com Page Not Found")) {
                // console.log('Dogged. Wrong IP? Flagged?');

            } else if (sold_By.includes("Amazon")) {

                var merchantID = $("#merchantID").attr("value");
                //console.log("Merchant ID: " + merchantID);

                if (merchantID = 'ATVPDKIKX0DER') {

                    var thisOID = $("#offerListingID").attr('value');
                    console.log("Confirmed Amazon Seller OfferID: " + thisOID);
                    var itemName = $("#productTitle").text();
                    try {
                        startAmazonCloudTask({
                            sku: skuObj.sku,
                            offerid: thisOID,
                            site: skuObj.site,
                            name: itemName
                        })
                        // foundOID(line, thisOID, itemName, itemPic, url, price);
                    } catch (err) {
                        console.error(err)
                    }

                } else {
                    //  console.log('Amazon is the seller, wrong Merch ID');
                    try {
                        //wrongMerchID(line, thisOID, itemName, itemPic, url, merchantID);
                    } catch (err) {
                        console.error(err)
                    }
                };

            } else {
                // console.log("Sold By: " + sold_By);
                //  console.log("This item is not being sold by Amazon." + "\n")
            };



        } catch (error) {
            console.log(error);
            if (error.response == 404) {
                //  console.log("Wrong SKU");
            } else if (error.response == 503) {
                //  console.log("IP Flagged");
                //   console.log(ip + "\n")
            } else if (error.response == 502) {
                //  console.log("Bad Proxy");
                //  console.log(ip + "\n")
            } else {
                console.log(error.message);
            }
        };

    } catch (error) {

    }
}


async function startWalmartCloudTask(item) {
    try {
        if (item.sku) {
            for (task in activeTasks) {
                if (activeTasks[task].site.toLowerCase() == 'walmart' && activeTasks[task].mode == 'Cloud' && activeTasks[task].sku == item.sku && activeTasks[task].status != 'stop' && activeTasks[task].status != 'success') {
                    if (activeTasks[task].waitingToStart == true && (typeof activeTasks[task].laststarttime === 'undefined' || ((Date.now() - parseInt(activeTasks[task].laststarttime)) > 30000))) {
                        activeTasks[task].cart_attempts = 0;
                        activeTasks[task].status = 'Running';
                        activeTasks[task].checkout_attempts = 0;
                        walmartCloudTask(activeTasks[task], item);
                        activeTasks[task].waitingToStart = false;
                        activeTasks[task].laststarttime = Date.now();
                    }
                }
            }
            for (task in activeTasks) {
                if (activeTasks[task].sku == item.sku) {
                    front_logger((item.sku + ' Restock ' + getFormattedTime()), 'good')
                    break;
                }
            }
        } else {
            console.log('Task was unable to start from discord monitor due to unusual formatting.')
        }
    } catch (error) {
        console.log(error)
    }
}

async function walmartCloudTask(task, item) {
    try {
        task.captchaSolveAttempts = 0;
        if (!task.client) {
            task.client = await createWMClient();
        }
        if (task.status != 'stop') {
            if (!item) {
                item = task.item;
            } else {
                task.item = item
            }
            if (item.offerid) {
                task.offerID = item.offerid;
            } else {
                console.log(task.id + ' | ' + 'MISSING OID')
            }
            if (item.lineItemId) {
                task.lineItemId = item.lineItemId;
            } else {
                console.log(task.id + ' | ' + 'MISSING liid')
            }
            if (item.name) {
                task.item_name = item.name;
            } else {
                task.item_name = '';
            }
            if (item.watchprice) {
                task.current_price = item.watchprice;
            } else {
                task.current_price = 0;
            }
            if (item.img) {
                task.item_image = item.img;
            } else {
                task.item_image = ''
            }
            task.purchaseTotal = item.price;
        }
        // // // // // INIT PX
        // var newPx3 = await getNewPX3(task, task.billing_profile.cookieString, 'init');
        // if(newPx3.success == true){
        //   task.billing_profile.cookieString = newPx3.cookieString;
        //   console.log('px init successful');
        // }else{
        //   console.log('px init failed');
        //   front_logger(`${task.id} | ${task.sku} | PX Init Failed`, "error")

        //   if(newPx3.err == 'no_proxy'){
        //     stopTask(task);
        //     return;
        //   }
        // }
        if (task.item_name.toLowerCase().includes('ps5') ||
            (task.item_name.toLowerCase().includes('xbox') && task.item_name.toLowerCase().includes('series x')) ||
            (task.item_name.toLowerCase().includes('playstation') && task.item_name.toLowerCase().includes('5'))) {
            //if console task, check for queue
            task.wmtype = await wmInit(task);
        } else if (task.sku == '468270684') {
            // denote test item so we just atc and dont spam order/waste proxy
            task.wmtype = "test";
        } else {
            //do normal checkout if not a console task
            task.wmtype = "normal";
        }
        console.log(`${task.id} | ${task.sku} | Checkout Type: ${task.wmtype}`);
        if (task.wmtype === 'queue') {

            task.queueres = await wmIssueTicket(task);

            var refreshTimer = task.queueres.nextRefreshUnixTimestamp - Date.now();
            var timeLeft = Math.floor((task.queueres.expectedTurnTimeUnixTimestamp - Date.now()) / 1000);

            task.offerID = task.queueres.offerId;
            task.cid = task.queueres.cid;

            updateTaskStatus(task.id, `Queue Time: ${new Date(task.queueres.expectedTurnTimeUnixTimestamp).toLocaleTimeString('en-US')}`);
            await timer(refreshTimer);

            while (task.queueres.state !== 'valid' && task.status !== 'stop' && task.status !== 'success') {

                task.queueres = await wmValidateTickets(task);
                task.queueres = task.queueres.filter(function (x) {
                    return x.itemId == task.sku;
                })[0];
                //estimated time queue ends @ task.queueres.expectedTurnTimeUnixTimestamp
                timeLeft = Math.floor((task.queueres.expectedTurnTimeUnixTimestamp - Date.now()) / 1000);
                updateTaskStatus(task.id, `Queue Time: ${new Date(task.queueres.expectedTurnTimeUnixTimestamp).toLocaleTimeString('en-US')}`);
                if (task.queueres.state === 'valid') {
                    //if valid then the queue should be over and item added to cart
                    updateTaskStatus(task.id, `Queue Passed`);
                } else {
                    //wait in queue and refresh validTicket @ task.queueres.nextRefreshUnixTimestamp
                    refreshTimer = task.queueres.nextRefreshUnixTimestamp - Date.now();
                    await timer(refreshTimer);
                }
            }
        } else if (task.wmtype == 'failed') {
            await timer(1500);
            updateTaskStatus(task.id, "Monitoring Cloud");
            task.waitingToStart = true;
            return;
        }
        updateTaskStatus(task.id, "Attempting ATC");
        while ((typeof task.atc === 'undefined' || task.atc.status !== 'success') && task.cart_attempts < parseInt(task.max_cart_attempts) && task.status !== 'stop') {
            if (task.wmtype == "normal" && task.cart_attempts % 2 === 0) {
                //every other attempt (if not queue) try buy now request
                task.atc = await buyNowWM(task);
            } else {
                //regular atc
                task.atc = await walmartATC(task);
            }
            if (task.atc.status !== 'success') {
                task.cart_attempts++;
                await timer(parseInt(task.attempts_delay));
            }
            if (task.atc.status === 'captcha') {
                task.cart_attempts = parseInt(task.max_cart_attempts);
            }
        }
        if (task.atc.status === 'success') {
            updateTaskStatus(task.id, "Carted");
            console.log(`${task.id} | ${task.sku} | Carted`);
            process.send({
                type: 'carted',
                sku: task.sku,
                site: task.site.toLowerCase(),
                module: task.billing_profile.module,
                profileid: task.billing_profile.id
            }) //add +1 carted to stats
            if (task.wmtype == "test") return; //dont attempt checkout on test
            if (task.checkout_type != "buynow") {
                task.checkoutPageRes = await walmartGetCheckoutPage(task);
                if (task.checkoutPageRes === 'failed') {
                    task.atc.status = 'failed';
                    updateTaskStatus(task.id, "Monitoring Cloud");
                    task.waitingToStart = true;
                    return;
                }
            }
            updateTaskStatus(task.id, "Placing Order");
            console.log(`${task.id} | ${task.sku} | Placing Order`);
            front_logger(`${task.id} | ${task.sku} | Placing Order`, "warning")

            while (task.checkoutSuccess !== 'success' && task.checkout_attempts < parseInt(task.max_checkout_attempts) && task.status !== 'stop') {
                task.checkoutSuccess = await walmartPayment(task);
                task.checkout_attempts++;
                await timer(parseInt(task.attempts_delay));
            }
            if (task.checkoutSuccess === 'success') {
                updateTaskStatus(task.id, "Checkout Success");
                console.log(`${task.id} | ${task.sku} | Checkout Success`);
                front_logger(`${task.id} | ${task.sku} | Checkout Success`, "good")
                sendWalmartSuccessWebhook({
                    item_name: task.item_name,
                    sku: task.sku,
                    item_quantity: task.item_quantity,
                    current_price: task.purchaseTotal,
                    billing_profile: {
                        email: task.billing_profile.email,
                        user_agent: {
                            type: task.billing_profile.user_agent.type
                        },
                        id: task.billing_profile.id
                    },
                    orderID: task.orderID,
                    max_cart_attempts: task.max_cart_attempts,
                    max_checkout_attempts: task.max_checkout_attempts,
                    attempts_delay: task.attempts_delay,
                    mode: task.mode,
                    item_image: task.item_image,
                    privateHook: task.settings.private_webhooks
                }, task.settings.discord_webhook)
                playCheckoutSound()
                var task_emit = {
                    item_name: task.item_name,
                    sku: task.sku,
                    current_price: task.current_price,
                    item_image: task.item_image,
                    purchase_total: task.purchaseTotal,
                    checkout_type: task.checkout_type,
                    acc_type: task.billing_profile.type,
                    site: task.site,
                    module: task.billing_profile.module,
                    profileid: task.billing_profile.id,
                    private: task.private
                }
                sendEmit('hook', task_emit);
                storeAnalytics(task);
            } else if (task.checkoutSuccess === 'There are insufficient funds on this card or the limit has been exceeded. Please use a different card or payment option.') {
                updateTaskStatus(task.id, "Payment Decline");
                console.log(`${task.id} | ${task.sku} | Order Failed (Payment Decline)`);
                front_logger(`${task.id} | ${task.sku} | Order Failed (Payment Decline)`, "error")
            } else {
                task.atc.status = 'failed';
                updateTaskStatus(task.id, "Monitoring Cloud");
                console.log(`${task.id} | ${task.sku} | Order Failed - ${task.checkoutSuccess}`);
                front_logger(`${task.id} | ${task.sku} | Order Failed`, "error")

                task.waitingToStart = true;
            }
        } else if (task.atc.status === 'captcha') {
            updateTaskStatus(task.id, "Solving Captcha");
            console.log(`${task.id} | ${task.sku} | ATC Failed - Captcha - Attempting to solve`);

            //solve captcha
            let capsolved = await wmCaptchaBrowser(task.billing_profile, task.atc.err.redirectUrl);
            switch (capsolved) {
                case 'solved':
                    //retrigger task
                    updateTaskStatus(task.id, "Solved");
                    task.cart_attempts = 0;
                    task.status = 'Running';
                    task.checkout_attempts = 0;
                    task.waitingToStart = false;
                    task.laststarttime = Date.now();
                    if (typeof task.captchaSolveAttempts === 'undefined') {
                        task.captchaSolveAttempts = 0;
                    } else {
                        task.captchaSolveAttempts++;
                    }
                    if (task.captchaSolveAttempts > 9) {
                        updateTaskStatus(task.id, "Monitoring Cloud");
                        console.log(`${task.id} | ${task.sku} | ATC Failed - Solved 10+ captchas`);
                        front_logger(`${task.id} | ${task.sku} | ATC Failed - Solved 10+ captchas`, "error")

                        task.waitingToStart = true;
                    }
                    walmartCloudTask(task, task.item);
                    break;
                case 'timed-out':
                    //monitoring cloud
                    updateTaskStatus(task.id, "Monitoring Cloud");
                    console.log(`${task.id} | ${task.sku} | ATC Failed`);
                    front_logger(`${task.id} | ${task.sku} | Checkout Failed`, "error")

                    task.waitingToStart = true;
                    break;
            }

        } else {
            updateTaskStatus(task.id, "Monitoring Cloud");
            console.log(`${task.id} | ${task.sku} | ATC Failed`);
            front_logger(`${task.id} | ${task.sku} | Checkout Failed`, "error")

            task.waitingToStart = true;
        }
        try {
            if (task.wmtype != "queue") {
                console.log("Clearing WM cart for: " + task.billing_profile.email)
                clearWMCart(task)
            }
        } catch (error) {
            console.log("ERROR Clearing WM cart for: " + task.billing_profile.email)
            console.log(error)
        }
    } catch (err) {
        console.log(err)
    }

}

// Task manager for cloud tasks
function startAmazonCloudTask(item) {
    try {
        if (typeof items[item.sku] !== 'undefined') {
            hiveReady = false;
            items[item.sku].inStock = true;
            items[item.sku].restockTime = Date.now().toString();

        }
    } catch (error) {

    }
    try {
        if (item.sku) {
            for (task in activeTasks) {
                if (activeTasks[task].site.toLowerCase() == item.site.toLowerCase() && activeTasks[task].sku == item.sku && activeTasks[task].status != 'stop' && activeTasks[task].status != 'success') {
                    if (typeof activeTasks[task].laststarttime === 'undefined' || ((Date.now() - parseInt(activeTasks[task].laststarttime)) > 25000)) {
                        activeTasks[task].laststarttime = Date.now();
                        activeTasks[task].cart_attempts = 0;
                        activeTasks[task].status = 'Running';
                        activeTasks[task].checkout_attempts = 0;
                        amazonCloudTask(activeTasks[task], item);
                    }
                }
            }
            for (task in activeTasks) {
                if (activeTasks[task].sku == item.sku) {
                    front_logger((item.sku + ' Restock ' + getFormattedTime()), 'good')
                    break;
                }
            }
        } else {
            console.log(
                'Task was unable to start from discord monitor due to unusual formatting.'
            )
        }
    } catch (error) {
        console.log(error)
    }
}
// cloud task checkout flow
async function amazonCloudTask(task, item) {
    try {
        if (task.status != 'stop') {
            //init client
            if (!task.client) {
                task.client = await createClient();
            }
            if (!item) {
                item = task.item;
            } else {
                task.item = item
            }
            if (item.offerid) {
                task.offerID = item.offerid;
            } else {
                console.log(task.id + ' | MISSING OID')
            }
            if (item.name) {
                task.item_name = item.name;
            } else {
                task.item_name = '';
            }
            if (item.watchprice) {
                task.current_price = item.watchprice;
            } else {
                task.current_price = 0;
            }
            if (item.img) {
                task.item_image = item.img;
            } else {
                task.item_image = ''
            }
            if (item.sku) {
                task.sku = item.sku;
            }
            //task.atc = await turboCheckout(task);
            task.checkoutSuccess = 'failed'
            try {
                task.atc = await turboCheckout(task)
            } catch (error) {
                console.log(error)
                task.checkoutSuccess = 'failed-oos'
            }
            if (task.checkoutSuccess == 'success' && !task.sent) {
                task.sent = true;
                front_logger((task.id + ' | ' + task.sku + ' | Checkout Success'), "good")
                console.log(
                    task.id + ' | ' + task.sku + ' | Checkout Success'
                )
                activeTasks[task.id].waitingToStart = false;
                updateTaskStatus(task.id, "Checkout Success");
                try {
                    activeTasks[task.id].status = 'success'
                    playCheckoutSound()
                    var task_emit = {
                        item_name: task.item_name,
                        sku: task.sku,
                        current_price: task.current_price,
                        item_image: task.item_image,
                        purchase_total: task.purchaseTotal,
                        checkout_type: task.checkout_type,
                        acc_type: task.billing_profile.type,
                        site: task.site,
                        module: task.billing_profile.module,
                        profileid: task.billing_profile.id,
                        private: task.private
                    }
                    if (task.sku != 'B07BDWD8B7') { // don't log/emit test items
                        sendEmit('hook', task_emit)
                        storeAnalytics(task);
                        if (!task.settings.discord_webhook) {
                            task.settings.discord_webhook = process.env.DEFAULT_DISCORD_WEBHOOK || ''
                        }
                        await sendAmazonSuccessWebhook({
                            item_name: task.item_name,
                            sku: task.sku,
                            item_quantity: task.item_quantity,
                            current_price: task.purchaseTotal,
                            billing_profile: {
                                email: task.billing_profile.email,
                                user_agent: {
                                    type: task.billing_profile.user_agent.type
                                },
                                id: task.billing_profile.id
                            },
                            orderID: task.orderID,
                            max_cart_attempts: task.max_cart_attempts,
                            max_checkout_attempts: task.max_checkout_attempts,
                            attempts_delay: task.attempts_delay,
                            mode: task.mode,
                            item_image: task.item_image,
                            deliveryEstimate: task.deliveryEstimate,
                            privateHook: task.settings.private_webhooks
                        }, task.settings.discord_webhook)
                    }
                    if (task.endless) {
                        task.antiCsrf = undefined;
                        task.pid = undefined;
                        task.placeOrderLink = undefined;
                        task.reg_csrfToken = undefined;
                        task.reg_pid = undefined;
                        task.lineitemids0 = undefined;
                        task.shippingid = undefined;
                        task.shippingmethod = undefined;
                        task.shiptrialprefix = undefined;
                        task.businessaccountdone = undefined;
                        task.checkout_type = undefined;
                        amazonCloudTask(task);
                        updateTaskStatus(task.id, "Monitoring Cloud");
                    }
                } catch (error) {
                    console.log(error)
                }
            } else if (task.checkoutSuccess == 'failed' && (typeof task.antiCsrf === 'undefined' || task.antiCsrf == '' || typeof task.placeOrderLink === 'undefined' || task.placeOrderLink === '') && (typeof task.reg_csrfToken === 'undefined' || task.reg_csrfToken == '' || typeof task.reg_pid === 'undefined' || task.reg_pid === '')) {
                updateTaskStatus(task.id, 'Checkout Failed');
                front_logger(
                    (task.id + ' | ' + task.sku + ' | Checkout Failed - OOS'),
                    "error"
                )
                console.log(
                    task.id + ' | ' + task.sku + ' | Checkout Failed - OOS'
                );
                await timer(500)
                updateTaskStatus(task.id, "Monitoring Cloud");
                activeTasks[task.id].waitingToStart = true;
            } else if ((typeof task.antiCsrf !== 'undefined' && task.antiCsrf != '' && typeof task.placeOrderLink !== 'undefined' && task.placeOrderLink != '') || (typeof task.reg_csrfToken !== 'undefined' && task.reg_csrfToken !== '' && typeof task.reg_pid !== 'undefined' && task.reg_pid !== '')) {
                updateTaskStatus(task.id, 'Checkout Failed');
                front_logger(
                    (task.id + ' | ' + task.sku + ' | Checkout Failed - Carted 🛒 - Waiting for restock'),
                    'warning'
                )
                console.log(
                    task.id + ' | ' + task.sku +
                    ' | Checkout Failed - Carted - Waiting for restock'
                );
                //await timer(500)
                updateTaskStatus(task.id, "Monitoring Cloud 🛒");
                activeTasks[task.id].waitingToStart = true;
                // try {     sendAmazonCartedWebhook(task.settings.discord_webhook, task) }
                // catch (error) {console.log(error)}
            } else if (task.checkoutSuccess === 'failed-ratelimited') {
                front_logger(
                    (task.id + ' | ' + task.sku + ' | Checkout Failed - Captcha/Dogs'),
                    "error"
                )
                updateTaskStatus(task.id, "Dogs/ Captcha");
                await timer(5000)
                console.log(
                    task.id + ' | ' + task.sku + ' | Checkout Failed - Captcha/Dogs'
                );
                updateTaskStatus(task.id, "Monitoring Cloud");
                activeTasks[task.id].waitingToStart = true;
            } else if (task.checkoutSuccess == 'failed-oos') {
                front_logger(
                    (task.id + ' | ' + task.sku + ' | Checkout Failed - OOS'),
                    "error"
                )
                updateTaskStatus(task.id, "Item OOS");
                console.log(
                    task.id + ' | ' + task.sku + ' | Checkout Failed - OOS'
                );
                await timer(5000)
                updateTaskStatus(task.id, "Monitoring Cloud");
                activeTasks[task.id].waitingToStart = true;
            } else {
                updateTaskStatus(task.id, "Checkout Failed");
                front_logger(
                    (task.id + ' | ' + task.sku + ' | Checkout Failed - OOS'),
                    "error"
                )
                console.log(
                    task.id + ' | ' + task.sku + ' | Checkout Failed - OOS'
                );
                await timer(5000)
                updateTaskStatus(task.id, "Monitoring Cloud");
                activeTasks[task.id].waitingToStart = true;
            }
        }
    } catch (error) {
        console.log(error)
        updateTaskStatus(task.id, "Task Error");
        activeTasks[task.id].waitingToStart = true;
    }
    try {
        clearCart(task)
    } catch (error) {
        console.log(error)
    }
}


async function startFreebie(item) {
    try {
        if (item.sku) {
            for (task in activeTasks) {
                if (activeTasks[task].site == 'freebie')
                    // console.log(activeTasks[task].freebie.min_discount <= item.discount, activeTasks[task].freebie.max_price >= item.newprice, activeTasks[task].freebie.max_price, item.newprice, activeTasks[task].status != 'stop', activeTasks[task].status != 'success')
                    if (activeTasks[task].site == 'freebie' && activeTasks[task].freebie.min_discount <= item.discount && activeTasks[task].freebie.max_price >= item.newprice && activeTasks[task].status != 'stop' && activeTasks[task].status != 'success') {
                        activeTasks[task].cart_attempts = 0;
                        activeTasks[task].status = 'Running';
                        activeTasks[task].checkout_attempts = 0;
                        freebieTask(activeTasks[task], item);
                    }
            }
            for (task in activeTasks) {
                if (activeTasks[task].sku == item.sku) {
                    front_logger((item.sku + ' Restock ' + getFormattedTime()), 'good')
                    break;
                }
            }
        } else {
            console.log('Task was unable to start from discord monitor due to unusual formatting.')
        }
    } catch (error) {
        console.log(error)
    }
}

async function freebieTask(task, item) {
    try {
        if (task.status != 'stop') {
            //init client
            if (!task.client) {
                task.client = await createClient();
            }
            if (!item) {
                item = task.item;
            } else {
                task.item = item
            }
            if (item.offerid) {
                task.offerID = item.offerid;
            } else {
                console.log(task.id + ' | MISSING OID')
            }
            if (item.name) {
                task.item_name = item.name;
            } else {
                task.item_name = '';
            }
            if (item.watchprice) {
                task.current_price = item.watchprice;
            } else {
                task.current_price = 0;
            }
            if (item.img) {
                task.item_image = item.img;
            } else {
                task.item_image = ''
            }
            if (item.sku) {
                task.sku = item.sku;
            }
            let tempTask = {
                ...task
            }

            let antiCsrf = await freebieMain(tempTask);
            //re-use old csrf
            if(typeof antiCsrf != "undefined" && antiCsrf != ""){
                task.antiCsrf = antiCsrf;
            }

            if (tempTask.checkoutSuccess == 'success') {
                playCheckoutSound()
                var task_emit = {
                    item_name: tempTask.item_name,
                    sku: tempTask.sku,
                    item_image: tempTask.item_image,
                    discount: tempTask.discount,
                    purchase_total: tempTask.finalPrice,
                    checkout_type: tempTask.checkout_type,
                    acc_type: tempTask.billing_profile.type,
                    site: tempTask.site,
                    module: tempTask.billing_profile.module,
                    profileid: tempTask.billing_profile.id,
                    private: tempTask.private
                }
                sendEmit('hook', task_emit);
            }
            activeTasks[task.id].waitingToStart = true;
            //reset and start again
            // task.checkoutSuccess = undefined
            // task.itemPrice = undefined
            // task.pid = undefined
            // task.finalPrice = undefined
            updateTaskStatus(task.id, "Monitoring Cloud");
        }
    } catch (error) {
        console.log(error)
    }
}

console.log('Task Engine Loaded Node Version: ' + process.version)

process.on('message', async (msg) => {
    switch (msg.type) {
        case 'start-task':
            var task = JSON.parse(msg.task);
            setTimeout(function () {
                taskManager(task, 'start')
            }, 0);
            // getApiCsrfs(true); //true == initial
            if (task.sku == "B07BDWD8B7") {
                await timer(1500) //FOR TESTING, REMOVE
                startAmazonCloudTask({ //FOR TESTING, REMOVE
                    offerid: 'L3awzeRqXmF3JZ3dLJdEWiX6GV3hIZVelZtwHheO8iBRkh267wMV4hcHjpsJe%2BdDJPE8zqOSA%2BIMkD8skUVCc9fT01mHJAQ0eLgYU77lw%2Fjb7DlPIksQIh0YsDuEVar%2FA1TStZXSpKKFvpT9pmGSWA%3D%3D', //FOR TESTING, REMOVE
                    sku: 'B07BDWD8B7', //FOR TESTING, REMOVE
                    name: 'pen test', //FOR TESTING, REMOVE
                    img: 'https://images-na.ssl-images-amazon.com/images/P/B07BDWD8B7.__.jpg', //FOR TESTING, REMOVE
                    site: `Amazon`
                })
            }
            // await timer(1500)
            // let ping = {
            //     title: 'BOYA Lavalier Lapel Tiny Phone Microphone for iPhone 7/8/X/11/12 Omnidirectional Condenser Mini Mic Clip On Microphones for Interview Recording Video Vlogging YouTube with Lightning Connector BY-M2D',
            //     url: 'https://www.amazon.com/dp/B09VPW2H8X',
            //     asin: 'B09QJMT93D',
            //     image: 'https://m.media-amazon.com/images/I/61lf4ENRUyL._AC_SY450_.jpg',
            //     origprice: '$62.50',
            //     pingType: 'telegram_gonzalesFreebieKing',
            //     couponamount: '$15',
            //     couponids: [ 'A2B3F0AXO7Z2CM' ],
            //     isLightning: false,
            //     isClipCoupon: true,
            //     offerId: '7kIgvK4u1maK%2BeWCS4FzjjB5BRAZat3iVmH1j2dCpB3yY3xmySyuUCTi3FdICWMPdo1n%2B%2FevwJ%2FHDzEwJaWy0vPHsYBi3zS%2BHhTmPcwEJwOpola3e2fwuArvEPKuLvy7qKVZOeFUgdpE99ORGhGBIvJFyCy1A%2FzQtVG0TTQjjPhAlAbNchpqCXBArwWCu4bY',
            //     merchant: 'A750V5W4WS907',
            //     percentage: 100,
            //     isFree: false,
            //     quantity: 1,
            //     codes: [ 'PFE6AR8B' ],
            //     encryptedcodes: [],
            //     newprice: 0,
            //     likelyFalsePositive: false
            //   }
            // console.log({ //FOR TESTING, REMOVE
            //     sku: ping.asin, //FOR TESTING, REMOVE
            //     name: 'freebie test', //FOR TESTING, REMOVE
            //     img: 'https://images-na.ssl-images-amazon.com/images/P/B07XJ8C8F5.__.jpg', //FOR TESTING, REMOVE
            //     discount: 100, //FOR TESTING, REMOVE
            //     newprice: ping.newprice, //FOR TESTING, REMOVE
            //     offerid: ping.offerId,
            //     codes: ping.codes,
            //     encryptedcodes: ping.encryptedcodes,
            //     isClip: ping.isClipCoupon,
            //     clipCodes: ping.couponids,
            // })
            // startFreebie({ //FOR TESTING, REMOVE
            //     sku: ping.asin, //FOR TESTING, REMOVE
            //     name: 'freebie test', //FOR TESTING, REMOVE
            //     img: 'https://images-na.ssl-images-amazon.com/images/P/B07XJ8C8F5.__.jpg', //FOR TESTING, REMOVE
            //     discount: 100, //FOR TESTING, REMOVE
            //     newprice: ping.newprice, //FOR TESTING, REMOVE
            //     offerid: ping.offerId,
            //     codes: ping.codes,
            //     encryptedcodes: ping.encryptedcodes,
            //     isClip: ping.isClipCoupon,
            //     clipCodes: ping.couponids,
            // })
            break;
        case 'start-task-revive':
            console.log("Got task to revive" + msg.task.id)
            setTimeout(function () {
                taskManager(msg.task, 'start')
            }, 0);
            // getApiCsrfs(true); //true == initial
            // await timer(8000) //FOR TESTING, REMOVE

            break;
        case 'start-all-tasks':
            try {
                setTimeout(function () {
                    taskQueue = JSON.parse(msg.tasks)
                    console.log('Task Engine starting ' + taskQueue.length + ' Tasks from Queue')
                    front_logger(('Starting ' + taskQueue.length + ' Tasks from Queue'), 'good')

                    taskQueue.forEach(function (task) {
                        taskManager(task, 'start')
                    })

                }, 0);
            } catch (error) {
                console.log('Failed start all chunk')
                console.log(error)
            }
            //console.log('Starting task' + msg.task.id)
            break;

        case 'started-all-tasks':
            // getApiCsrfs(true); //true == initial
            break;
        case 'stop-task':
            setTimeout(function () {
                stopTask(msg.task)
            }, 0);

            //console.log('Stopping task' + msg.task.id)
            break;
        case 'delete-all-tasks':
            console.log('Deleting All Tasks')
            activeTasks = []
            front_logger('All Tasks deleted from back-end', 'warning')
            break;
        case 'playCheckoutSound':
            playCheckoutSound()
            break;
        case 'settings-update':
            global_settings = msg.settings
            //console.log(global_settings)
            break;
        case 'restock':
            startAmazonCloudTask(msg.item)
            break;
        case 'walmart-restock':
            startWalmartCloudTask(msg.item);
            break;
        case 'recieveProfiles':
            updateProfiles(msg.profiles)
            break;
        case 'freebie-restock':
            startFreebie(msg.item)
            break;
    }
});

async function getProfiles() {
    try {
        process.send({
            type: 'getProfiles'
        })
    } catch (error) {
        console.log(error)
    }
}

function updateTaskStatus(task, status) {
    try {
        process.send({
            type: 'updateTaskStatus',
            task: task,
            status: status
        })
    } catch (error) {
        console.log(error)
    }
}

function front_logger(text, status) {
    try {
        process.send({
            type: 'front_logger',
            text: text,
            status: status
        })
    } catch (error) {
        console.log(error)
    }
}

function sendEmit(hook, task) {
    try {
        process.send({
            type: 'emit',
            emit: hook,
            task: task
        })
    } catch (error) {
        console.log(error)
    }
}

function sendRestock(item) {
    process.send({
        type: 'restock-emit',
        item: item
    })
}

function playCheckoutSound() {
    process.send({
        type: 'playCheckoutSound'
    })
}

function backupTasks() {
    // console.log("Starting task backup function")
    var tasks = []
    for (let t = 0; t < activeTasks.length; t++) {
        try {
            if (activeTasks[t].id) {
                tasks.push(activeTasks[t].id)
            }
        } catch (error) {

        }
    }
    //console.log(`Sending ${tasks.length} tasks to be backed up`)
    process.send({
        type: 'task-backup',
        tasks: tasks
    })
    //console.log("backed up");
}

setInterval(function () {
    // console.log("Backing up tasks")
    //console.log(activeTasks.length)
    if (activeTasks.length > 0) {
        backupTasks()
    }
}, 30000);

process.on('SIGINT', function () {
    process.exit(0);
})
