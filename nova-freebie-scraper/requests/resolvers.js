const {
    getCookieValue,
    replaceCookieValue,
    randUserAgent,
    getHtmlValue,
    createClient,
    timer,
    convertProxy,
    getNewHeaders
} = require('../functions/functions')

const {
    returnRandomClient,
    newProxy,
} = require('../requests/clients')
const CookieJar = require('../tls/jar')
var fs = require('fs')
const {
    off
} = require('process')

var mongoose = require("mongoose");

const DB_URI = process.env.DB_URI || "mongodb://localhost:27017/monitor";
mongoose.connect(DB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

let cloudAccs = []
let workingAccounts = []

async function getcloudAccs() {
    cloudAccs = await Cloudaccounts.find({
        running: true,
        active: true,
        canTurbo: true,
        acc_pass: {
            $nin: ["", null]
        }
    });
}
async function testAccs() {
    for (var i = 0; i < cloudAccs.length; i++) {

        try {
            var proxy = await Cloudips.findOne({
                subscriptionID: cloudAccs[i].subscriptionID
            });
            // console.log(proxy.ip)
            var client = returnRandomClient()
            await client.changeProxy(proxy.ip)
            var jar = new CookieJar()
            // await client.changeProxy(convertProxy("localhost:8000"))
            //console.log(cloudAccs[i].cookieString)
            var response = await client.request({
                pseudoHeaderOrder: ["method", "authority", "scheme", "path"],
                url: `https://www.amazon.com/`,
                headers: getNewHeaders([
                    ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                    ["accept-language", "en-US,en;q=0.9"],
                    ["device-memory", "8"],
                    ["sec-ch-device-memory", "8"],
                    ["sec-ch-dpr", "1"],
                    ["sec-ch-ua", `" Not A;Brand";v="99", "Chromium";v="102", "Google Chrome";v="102"`],
                    ["sec-ch-ua-mobile", "?0"],
                    ["sec-fetch-dest", "document"],
                    ["sec-fetch-mode", "navigate"],
                    ["sec-fetch-site", "none"],
                    ["sec-fetch-user", "?1"],
                    ["upgrade-insecure-requests", "1"],
                    ["user-agent", randUserAgent()],
                    ["viewport-width", "1920"],
                    ["Accept-Encoding", "gzip, deflate, br"],
                    ["cookie", cloudAccs[i].cookieString]

                ]),
                "body": null,
                "method": "GET",
                followRedirects: true,
                jar: jar

            });
            // console.log("Got response")
            try {
                var location = response.headers.headers['location'][0]

                console.log(location)

            } catch (error) {
                //console.log(error)
            }
            var body = response.body;
            if (body.indexOf("/errors/validateCaptcha") !== -1) {
                var body = await solveCapthcha(client, body, cloudAccs[i].cookieString)
            }
            // console.log("Got cap body")

            //

            //console.log(body)
            if (body.indexOf("dogsofamazon") !== -1 || body.indexOf("Fastly error:") !== -1 || body.indexOf("/errors/validateCaptcha") !== -1) {
                //    console.log("login blocked")

            } else if (body.indexOf(`nav-prime-1`) !== -1) {
                // console.log("working")
                workingAccounts.push(cloudAccs[i].cookieString)
            } else {
                //    console.log("non working")
                //   fs.writeFileSync(`test${cloudAccs[i].acc_email}.html`, body)
            }
        } catch (error) {
            console.log(error)
        }
        await timer(1000)
        //  console.log(workingAccounts.length)
        // break;
    }
}
const connection = mongoose.connection;
connection.once("open", () => {
    console.log("MongoDB database connected, STARTING");
    getcloudAccs().then(() => {
        console.log(cloudAccs.length)
        testAccs()

    });
})
connection.on("error", (error) => console.log("Error: " + error));
connection.on("disconnected", () => console.log("Lost connectiong to MongoDB"));
connection.on("reconnected", () => console.log("Reconnected to MongoDB"));
connection.on("connected", () => console.log("Connected to MongoDB"));

var CloudSchema = new mongoose.Schema({
    acc_email: String,
    nova_email: String,
    sid: String,
    cookieString: String,
    subscriptionID: String,
    running: Boolean,
    active: Boolean,
    prime: Boolean,
    canTurbo: Boolean,
    acc_pass: String
}, {
    bufferCommands: false
})


const Cloudaccounts = mongoose.model('Cloudaccs', CloudSchema, 'cloudaccs');

var CloudIps = new mongoose.Schema({
    ip: String,
    subscriptionID: String,
    inuse: Boolean,
}, {
    bufferCommands: false
})
const Cloudips = mongoose.model('Cloudips', CloudIps, 'cloudips');

async function resolveAmzTo(link) {
    console.log("Checking link: " + link)
    var client = returnRandomClient()
    for (var i = 0; i < 10; i++) {
        try {

            // client.changeProxy(convertProxy("localhost:8000"))
            await client.changeProxy(newProxy())
            client.jar = new CookieJar()
            // get rnadom index in workingAccounts

            var response = await client.request({
                "url": link,
                "headers": getNewHeaders([
                    ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                    ["accept-language", "en-US,en;q=0.9"],
                    ["device-memory", "8"],
                    ["sec-ch-device-memory", "8"],
                    ["sec-ch-dpr", "1"],
                    ["sec-ch-ua", `" Not A;Brand";v="99", "Chromium";v="102", "Google Chrome";v="102"`],
                    ["sec-ch-ua-mobile", "?0"],
                    ["sec-fetch-dest", "document"],
                    ["sec-fetch-mode", "navigate"],
                    ["sec-fetch-site", "none"],
                    ["sec-fetch-user", "?1"],
                    ["upgrade-insecure-requests", "1"],
                    ["user-agent", randUserAgent()],
                    ["viewport-width", "1920"],
                    ["Accept-Encoding", "gzip, deflate, br"],
                ]),
                "body": null,
                "method": "GET",
                followRedirects: false,
                jar: client.jar
            });
            //  console.log(client.jar)

            console.log(response.statusCode + " resolveAmzTo")
            var body = response.body;
        } catch (error) {
            console.log(error)
        }
        try {
            if (response.statusCode == 200 || response.statusCode == 301) {
                if (response.statusCode == 301) {
                    client.jar = new CookieJar()
                    break;
                } else {
                    if (body.indexOf("dogsofamazon") == -1 && body.indexOf("Fastly error:") == -1) {
                        client.cookieString = client.jar.getCookieStringSync()
                        break;
                    }
                }

            }
        } catch (error) {}
    }
    // fs create and write to file
    var originalPrice = 'na'
    var sku = 'na'
    var detailedCode = 'na'
    var couponid = 'na'
    var dealDiscount = 0
    var dealDiscountAmount = 0

    // check response header location
    try {
        if (response.statusCode == 301) {
            try {
                var location = response.headers.headers['location'][0]
                if (location.toLowerCase().indexOf('/dp/') !== -1 || location.toLowerCase().indexOf('product') != -1) {
                    var advancedInfo = await resolveProductPage(client, location)
                    if (advancedInfo.retry == true) {
                        for (var i = 0; i < 10; i++) {
                            advancedInfo = await resolveProductPage(client, location)
                            await timer(5000)
                        }
                    }
                } else if (location.toLowerCase().indexOf('/promocode/') != -1) {
                    var advancedInfo = await resolvePromoCode(client, location)
                    if (advancedInfo.retry == true) {
                        for (var i = 0; i < 10; i++) {
                            advancedInfo = await resolvePromoCode(client, location)
                            await timer(5000)
                        }
                    }

                } else if (body.toLowerCase().indexOf(`"promotionid":"`)) {
                    var advancedInfo = await resolvePromoCode(client, false, body)
                }
                try {
                    // get sku from location
                    var sku = location.split('/dp/')[1].split('?')[0]


                } catch (error) {
                    // console.log(error)

                }

            } catch (error) {
                console.log(error)
                console.log(response.headers)
            }
        } else {
            fs.writeFileSync(`failed${link.substring(16,22)+response.statusCode}.html`, body)
            if (body.toLowerCase().indexOf(`"promotionid":"`)) {
                var advancedInfo = await resolvePromoCode(client, false, body)
            } else {
                var advancedInfo = await resolveProductPage(client, false, body)
            }
        }

        //console.log(location)


        try {
            if (sku == 'na' && advancedInfo.sku !== 'na') {
                sku = advancedInfo.sku
            }
        } catch (error) {
            return {
                sku: sku,
                detailedCode: detailedCode,
                offerid: 'error',
                alt_sku: 'error',
                productTitle: 'error',
            }
        }
        if (location) {
            if (location.indexOf("/promotion/psp/") !== -1) {
                couponid = location.split("/promotion/psp/")[1].split("?")[0]
            } else if (location.indexOf("/promocode/") !== -1) {
                detailedCode = location.split("/promocode/")[1].split("?")[0]

            }
        }
        if (advancedInfo.detailedCode !== 'na') {
            detailedCode = advancedInfo.detailedCode
        } else {
            detailedCode = 'na'
        }
        if (advancedInfo.originalPrice != 'na' && typeof (advancedInfo.originalPrice) !== 'undefined') {
            originalPrice = advancedInfo.originalPrice
        }
        if (couponid == 'na' && advancedInfo.couponid != 'na') {
            couponid = advancedInfo.couponid
        }

        if (typeof (advancedInfo.dealDiscount) !== 'undefined' && advancedInfo.dealDiscount != 0) {
            dealDiscount = advancedInfo.dealDiscount
        }
        if (typeof (advancedInfo.dealDiscountAmount) !== 'undefined' && advancedInfo.dealDiscountAmount != 0) {
            dealDiscountAmount = advancedInfo.dealDiscountAmount
        }
        return {
            originalPrice: originalPrice,
            sku: sku,
            detailedCode: detailedCode,
            offerid: advancedInfo.offerid,
            alt_sku: advancedInfo.alt_sku,
            isLightning: advancedInfo.isLightning,
            dealId: advancedInfo.dealId,
            productTitle: advancedInfo.productTitle,
            couponid: couponid,
            dealDiscount: dealDiscount,
            dealDiscountAmount: dealDiscountAmount,
            promoCode: advancedInfo.promoCode,
            image: advancedInfo.image,
            dealTime: advancedInfo.dealTime
        }
        // find "B0" in body
        // var sku = response.headers.headers['location'].match(/B0[0-9]{6}/g)
        // console.log("Found SKU: " + sku)
        // console.log(body)
    } catch (error) {
        console.log(error)
    }
}

async function resolveProductPage(client, link, body) {
    // console.log("Checking Advanced link: " + link)
    if (!body) {
        for (var i = 0; i < 10; i++) {
            try {

                // var client = returnRandomClient()
                // client.changeProxy(convertProxy("localhost:8000"))
                // var proxy = newProxy()
                // client.changeProxy(proxy)
                var response = await client.request({
                    "url": link,
                    "headers": getNewHeaders([
                        ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                        ["accept-language", "en-US,en;q=0.9"],
                        ["device-memory", "8"],
                        ["sec-ch-device-memory", "8"],
                        ["sec-ch-dpr", "1"],
                        ["sec-ch-ua", `" Not A;Brand";v="99", "Chromium";v="102", "Google Chrome";v="102"`],
                        ["sec-ch-ua-mobile", "?0"],
                        ["sec-fetch-dest", "document"],
                        ["sec-fetch-mode", "navigate"],
                        ["sec-fetch-site", "none"],
                        ["sec-fetch-user", "?1"],
                        ["upgrade-insecure-requests", "1"],
                        ["user-agent", randUserAgent()],
                        ["viewport-width", "1920"],
                        ["Accept-Encoding", "gzip, deflate, br"],
                        ["cookie", workingAccounts[Math.floor(Math.random() * workingAccounts.length)]]
                    ]),
                    "referrerPolicy": "strict-origin-when-cross-origin",
                    "body": null,
                    "method": "GET",
                    followRedirects: true,
                    jar: client.jar
                });
                // console.log(client.jar)
                var body = response.body;
                console.log(response.statusCode + ' resolveProductPage')
            } catch (error) {

            }
            try {
                if (response.statusCode == 200) {

                    if (body.indexOf("dogsofamazon") == -1) {
                        client.cookieString = client.jar.getCookieStringSync()
                        break;
                    }
                } else {
                    await client.changeProxy(newProxy())
                }
            } catch (error) {}
        }
    }

    try {
        if (body.indexOf("/errors/validateCaptcha") !== -1) {
            var body = await solveCapthcha(client, body)
        }
    } catch (error) {
        console.log(error)
        return {
            retry: true
        }
    }
    var sku = 'na'
    var detailedCode = 'na'
    var promoCode = 'na'
    var offerid = 'na'
    var alt_sku = 'na'
    var productTitle = 'na'
    var originalPrice = 'na'
    var couponid = 'na'
    var image = 'na'
    var isLightning = false
    var dealId = 'na'
    var dealTime = 0
    if (body.toLowerCase().indexOf("/promotion/details/ ") !== -1) {
        detailedCode = body.split('/promotion/details/ ')[1].split('?')[0]
        //  console.log(detailedCode)
        if (body.toLowerCase().indexOf(detailedCode + "_") !== -1) {
            sku = body.toLowerCase().split(detailedCode + "_")[1].split('"')[0]
            //  console.log(sku)
        }
    }
    if (body.indexOf(`<span class="a-offscreen">`) !== -1) {
        // convert dollar to number
        originalPrice = body.split(`<span class="a-offscreen">`)[1].split('</span>')[0].replace(/\$|\,/g, '')
    } else if (body.indexOf(`<span class="a-price-whole">`) !== -1) {
        originalPrice = body.split(`<span class="a-price-whole">`)[1].split('<span')[0].replace(/\$|\,/g, '')
    }

    if (body.indexOf(`id="landingImage"`) !== -1) {
        // get src of image
        image = "https://" + body.split(`id="landingImage"`)[1].split('&quot;https://')[1].split('&quot;')[0]
    }
    if (body.indexOf(`"dealId" :"`) !== -1) {
        dealId = body.split(`"dealId" :"`)[1].split(`"`)[0]
        isLightning = true
    }


    if (body.toLowerCase().indexOf('asin" value="') !== -1 && sku == 'na') {
        sku = body.toLowerCase().split('asin" value="')[1].split('"')[0].toUpperCase()
    }
    if (body.indexOf('offerListingID" value="') !== -1) {
        offerid = body.split('offerListingID" value="')[1].split('"')[0]
    } else if (body.indexOf('offerListingId=') !== -1) {
        offerid = body.split('offerListingId=')[1].split('&')[0]
    } else if (body.indexOf('name="oid" value="') !== -1) {
        offerid = body.split('name="oid" value="')[1].split('"')[0]
    }
    if (body.toLowerCase().indexOf("&promotionid=") !== -1) {
        couponid = body.toLowerCase().split('&promotionid=')[1].split('&')[0].toUpperCase()
    }
    // if (body.toLowerCase().indexOf('"promotionid":"') !== -1) {
    //     detailedCode = body.toLowerCase().split('"promotionid":"')[1].split('"')[0].toUpperCase()
    // }
    if (body.indexOf("&sku=") !== -1) {
        alt_sku = body.split('&sku=')[1].split('&')[0]
    }
    if (body.indexOf('with promo code ') !== -1) {
        promoCode = body.split('with promo code ')[1].split(' ')[0].match(/[A-Z0-9]+/)[0]
    }
    if (body.toLowerCase().indexOf(`product-title-word-break">`) !== -1) {
        productTitle = body.split(`product-title-word-break">`)[1].split('</span>')[0].trim("")
    } else if (body.toLowerCase().indexOf(`id="title" class="a-size-small">`) !== -1) {
        productTitle = body.split(`id="title" class="a-size-small">`)[1].split('</span>')[0].trim("")
    }
    if (offerid.length < 10) {
        //  fs.writeFileSync(`failed${sku}.html`, body)
    }
    if (detailedCode.length < 10) {
        //   fs.writeFileSync(`failedpromo${sku}.html`, body)
    } else {

    }
    return {
        sku: sku,
        detailedCode: detailedCode, // encrypted 
        offerid: offerid,
        alt_sku: alt_sku,
        productTitle: productTitle,
        originalPrice: originalPrice,
        promoCode: promoCode,
        couponid: couponid,
        image: image,
        dealId: dealId,
        isLightning: isLightning,
        dealTime: dealTime

    }

}
async function resolvePromoCode(client, link, body) {
    try {
        console.log("Resolving promo code for link " + link)
        var cookies = 'na'
        if (!body) {
            for (var i = 0; i < 10; i++) {
                try {
                    // var client = returnRandomClient()
                    // // client.changeProxy(convertProxy("localhost:8000"))
                    // var proxy = newProxy()
                    // client.changeProxy(proxy)
                    cookies = workingAccounts[Math.floor(Math.random() * workingAccounts.length)]
                    var response = await client.request({
                        "url": link,
                        "headers": getNewHeaders([
                            ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
                            ["accept-language", "en-US,en;q=0.9"],
                            ["device-memory", "8"],
                            ["sec-ch-device-memory", "8"],
                            ["sec-ch-dpr", "1"],
                            ["sec-ch-ua", `" Not A;Brand";v="99", "Chromium";v="102", "Google Chrome";v="102"`],
                            ["sec-ch-ua-mobile", "?0"],
                            ["sec-fetch-dest", "document"],
                            ["sec-fetch-user", "?1"],
                            ["upgrade-insecure-requests", "1"],
                            ["user-agent", randUserAgent()],
                            ["viewport-width", "1920"],
                            ["Accept-Encoding", "gzip, deflate, br"],
                            ["cookie", cookies]

                        ]),
                        "referrerPolicy": "strict-origin-when-cross-origin",
                        "body": null,
                        "method": "GET",
                        followRedirects: true,
                        jar: client.jar
                    });
                    var body = response.body;
                    //  console.log(client.jar)

                    console.log(response.statusCode + ' resolvePromoCode')
                } catch (error) {

                }
                try {
                    if (response.statusCode == 200) {
                        if (body.indexOf("dogsofamazon") == -1 && body.indexOf(`sign in</a> to redeem this promotion.</span>`) == -1) {
                            client.cookieString = client.jar.getCookieStringSync()
                            break;
                        }
                    } else {
                        await client.changeProxy(newProxy())
                    }
                } catch (error) {

                }
            }
        }
        try {
            if (body.indexOf("/errors/validateCaptcha") !== -1) {
                var body = await solveCapthcha(client, body)
            }
        } catch (error) {
            console.log(error)
            return {
                retry: true
            }
        }
        var sku = 'na'
        var detailedCode = 'na'
        var offerid = 'na'
        var alt_sku = 'na'
        var promoCode = 'na'
        var couponid = 'na'
        var dealDiscount = 0
        var dealDiscountAmount = 0
        var originalPrice = 'na'
        var name = 'Promotion Code'
        var csrfToken = 'na'
        var promoId = 'na'
        var isPsp = false
        var image = 'na'
        var dealId = 'na'
        var isLightning = 'false'
        var dealTime = 0
        // if (body.toLowerCase().indexOf("/promotion/details/ ") !== -1) {
        //     detailedCode = body.toLowerCase().split('/promotion/details/ ')[1].split('?')[0]
        //     // console.log(detailedCode)
        //     if (body.indexOf(detailedCode + "_") !== -1) {
        //         sku = body.toLowerCase().split(detailedCode + "_")[1].split('"')[0]
        //         //  console.log(sku)
        //     }
        // }
        // if (body.toLowerCase().indexOf("&promotionid=") !== -1) {
        //     couponid = body.toLowerCase().split('&promotionid=')[1].split('&')[0].toUpperCase()
        // }
        // if (body.toLowerCase().indexOf('"promotionid":"') !== -1) {
        //     couponid = body.toLowerCase().split('"promotionid":"')[1].split('"')[0].toUpperCase()
        // }
        if (body.indexOf('with promo code ') !== -1) {
            promoCode = body.split('with promo code ')[1].split(' ')[0]
        }
        if (body.indexOf(`<span class="a-offscreen">`) !== -1) {
            // convert dollar to number
            originalPrice = body.split(`<span class="a-offscreen">`)[1].split('</span>')[0].replace(/\$|\,/g, '')
        }
        if (body.indexOf(`<b>Save `) !== -1) {
            if (body.indexOf("%") !== -1) {
                dealDiscount = body.split(`<b>Save `)[1].split('</b>')[0].replace(/\%|\,/g, '')
                try {
                    dealDiscount = Number(dealDiscount)
                } catch (error) {
                    //  dealDiscount = 0
                }
            } else if (body.indexOf("$") !== -1) {
                dealDiscountAmount = body.split(`<b>Save `)[1].split('</b>')[0].replace(/\$|\,/g, '')
                try {
                    dealDiscountAmount = Number(dealDiscountAmount)
                } catch (error) {
                    //  dealDiscount = 0
                }
            }
            // convert dollar to number
            try {
                if (body.indexOf(`image align-non-text-center`) !== -1) {
                    let imgSplitArray = body.split(`image align-non-text-center`)[0].split('img')
                    image = imgSplitArray[imgSplitArray.length - 1].split('src="')[1].split('"')[0]
                }
            } catch (error) {
                console.log(error)
            }

        }
        if (body.indexOf('"items[0.base][asin]" value="') !== -1) {
            sku = body.split('"items[0.base][asin]" value="')[1].split('"')[0]
        }
        if (body.indexOf('items[0.base][offerListingId]" value="') !== -1) {
            offerid = body.split('items[0.base][offerListingId]" value="')[1].split('"')[0]
        }
        if (offerid.length < 5) {
            //  fs.writeFileSync(`failedpromo${sku}.html`, body)
        }
        if (body.indexOf('promotion/psp') !== -1) {
            isPsp == true
        }
        if (body.indexOf('name="anti-csrftoken-a2z" value="') !== -1) {
            csrfToken = body.split('name="anti-csrftoken-a2z" value="')[1].split('"')[0]
        }
        if (body.toLowerCase().indexOf('"promotionid":"') !== -1) {
            promoId = body.toLowerCase().split('"promotionid":"')[1].split('"')[0].toUpperCase()
        }
        if (sku !== 'na' && couponid == 'na' && csrfToken !== 'na' && cookies !== 'na' && promoId !== 'na' && isPsp == true) {
            //advancdedPromoTest = resolveProductFast(client, csrfToken, cookies, promoId)
            advancdedPromo = await resolveProductPage(client, `https://www.amazon.com/dp/${sku}`)
            if (advancdedPromo.couponid !== 'na') {
                couponid = advancdedPromo.couponid
            }
            if (advancdedPromo.productTitle !== 'na') {
                name = advancdedPromo.productTitle
            }
        } else if (sku !== 'na' && couponid == 'na') {
            advancdedPromo = await resolveProductPage(client, `https://www.amazon.com/dp/${sku}`)
            if (advancdedPromo.couponid !== 'na') {
                couponid = advancdedPromo.couponid
            }
            if (advancdedPromo.productTitle !== 'na') {
                name = advancdedPromo.productTitle
            }

            dealId = advancdedPromo.dealId
            isLightning = advancdedPromo.isLightning
            dealTime = advancdedPromo.dealTime

        }
    } catch (error) {
        console.log(error)
    }
    return {
        retry: false,
        sku: sku,
        detailedCode: detailedCode,
        offerid: offerid,
        alt_sku: alt_sku,
        productTitle: name,
        promoCode: promoCode,
        couponid: couponid,
        dealDiscount: dealDiscount,
        dealDiscountAmount: dealDiscountAmount,
        originalPrice: originalPrice,
        image: image,
        dealId: dealId,
        isLightning: isLightning,
        dealTime: dealTime
    }
}

async function resolveProductFast(client, csrfToken, cookies, promoId) {
    for (var i = 0; i < 2; i++) {
        try {
            // var client = returnRandomClient()
            // // client.changeProxy(convertProxy("localhost:8000"))
            // var proxy = newProxy()
            // client.changeProxy(proxy)
            cookies = workingAccounts[Math.floor(Math.random() * workingAccounts.length)]
            var response = await client.request({
                "url": "https://www.amazon.com/promotion/psp/productInfoList",
                "headers": getNewHeaders([
                    ["accept", "application/json, text/javascript, */*; q=0.01"],
                    ["content-type", "application/x-www-form-urlencoded"],
                    ["x-requested-with", "XMLHttpRequest"],
                    ["accept-language", "en-US,en;q=0.9"],
                    ["device-memory", "8"],
                    ["sec-ch-device-memory", "8"],
                    ["sec-ch-dpr", "1"],
                    ["sec-ch-ua", `" Not A;Brand";v="99", "Chromium";v="102", "Google Chrome";v="102"`],
                    ["sec-ch-ua-mobile", "?0"],
                    ["sec-fetch-dest", "document"],
                    ["sec-fetch-user", "?1"],
                    ["upgrade-insecure-requests", "1"],
                    ["user-agent", randUserAgent()],
                    ["viewport-width", "1920"],
                    ["Accept-Encoding", "gzip, deflate, br"],
                    ["cookie", cookies]

                ]),
                "referrer-policy": "strict-origin-when-cross-origin",
                "body": `promotionId=${promoId}&avgCustomerReview=0&bestSeller=0&sortId=%5B%5D&productCategory=&searchKeyword=&redirectAsin=null&redirectMerchantId=null&isSNSOnly=false&recordedGroupingIds=%5B%5D&anti-csrftoken-a2z=${csrfToken}`,
                "method": "POST",
                followRedirects: true,
                jar: client.jar
            });
            var body = response.body;
            //  console.log(client.jar)


            console.log(response.statusCode + ' resolveProductFast')
        } catch (error) {
            console.log(error)
        }

        try {
            if (response.statusCode == 200) {
                if (body.indexOf("dogsofamazon") == -1 && body.indexOf(`sign in</a> to redeem this promotion.</span>`) == -1) {
                    client.cookieString = client.jar.getCookieStringSync()
                    break;
                }
            } else {
                await client.changeProxy(newProxy())
            }
        } catch (error) {

        }
    }
}
async function solveCapthcha(client, body, testCookies) {
    console.log("Captcha found")
    var capEnd = body.split("https://images-na.ssl-images-amazon.com/captcha/")[1].split(`"`)[0]
    var fullCap = "https://images-na.ssl-images-amazon.com/captcha/" + capEnd

    var amzn = body.split(`name="amzn" value="`)[1].split(`"`)[0]
    var amznR = body.split(`name="amzn-r" value="`)[1].split(`"`)[0]

    // remove &amp; and replace with &
    amznR = amznR.replace(/&amp;/g, '&')
    // replace &#047 with /
    amznR = amznR.replace(/&#047;/g, '/')
    // replace &#061 with =
    amznR = amznR.replace(/&#061;/g, '=')
    // replace &#043 with +
    amznR = amznR.replace(/&#043;/g, '+')
    // replace &#045; with -
    amznR = amznR.replace(/&#045;/g, '-')

    var capthcaData = {
        captcha: fullCap
    }
    Capclient = returnRandomClient()
    // await Capclient.changeProxy(convertProxy("localhost:8000"))
    // var proxy = newProxy()
    // client.changeProxy()
    var response = await Capclient.request({
        "url": process.env.CAPTCHA_SOLVER_URL || `http://127.0.0.1:9000/solve`,
        "headers": [
            ['accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9'],
            ['accept-encoding', 'gzip, deflate, br'],
            ['accept-language', 'en-US,en;q=0.9'],
        ],
        "referrerPolicy": "strict-origin-when-cross-origin",
        "body": JSON.stringify(capthcaData),
        "method": "POST",
        followRedirects: true,
    });
    var body = response.body;
    var answer = (body.substring(1, body.length - 1))
    // console.log(client.jar)
    // convert to /

    //client.changeProxy(convertProxy("localhost:8000"))
    if (testCookies) {
        client.cookieString = testCookies
    }
    var response = await client.request({
        "url": `https://www.amazon.com/errors/validateCaptcha?amzn=${encodeURIComponent(amzn)}&amzn-r=${encodeURIComponent(amznR)}&field-keywords=${answer}`,
        "headers": getNewHeaders([
            ["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9"],
            ["accept-language", "en-US,en;q=0.9"],
            ["device-memory", "8"],
            ["sec-ch-device-memory", "8"],
            ["sec-ch-dpr", "1"],
            ["sec-ch-ua", `" Not A;Brand";v="99", "Chromium";v="102", "Google Chrome";v="102"`],
            ["sec-ch-ua-mobile", "?0"],
            ["sec-fetch-dest", "document"],
            ["sec-fetch-user", "?1"],
            ["upgrade-insecure-requests", "1"],
            ["user-agent", randUserAgent()],
            ["viewport-width", "1920"],
            ["Accept-Encoding", "gzip, deflate, br"],
            ['sec-fetch-mode', 'navigate'],
            ['sec-fetch-site', 'cross-site'],
            ["cookie", client.cookieString]

        ]),
        "Referer": "https://www.amazon.com/errors/validateCaptcha",
        "referrerPolicy": "strict-origin-when-cross-origin",
        "body": null,
        "method": "GET",
        followRedirects: true,
        jar: client.jar
    });
    var body = response.body;
    //console.log(client.jar)
    return body

}

async function getDealStatus (client, dealId) {

var dealTime = 0
    for (var i = 0; i < 4; i++) {
        try {
            // var client = returnRandomClient()
            // // client.changeProxy(convertProxy("localhost:8000"))
            // var proxy = newProxy()
            // client.changeProxy(proxy)
            cookies = workingAccounts[Math.floor(Math.random() * workingAccounts.length)]
            var response = await client.request({
                "url": "https://www.amazon.com/xa/dealcontent/v2/GetDealStatus?nocache=1657595944327",
                "headers": getNewHeaders([
                    ["accept", "application/json, text/javascript, */*; q=0.01"],
                    ["content-type", "application/x-www-form-urlencoded"],
                    ["x-requested-with", "XMLHttpRequest"],
                    ["accept-language", "en-US,en;q=0.9"],
                    ["device-memory", "8"],
                    ["sec-ch-device-memory", "8"],
                    ["sec-ch-dpr", "1"],
                    ["sec-ch-ua", `" Not A;Brand";v="99", "Chromium";v="102", "Google Chrome";v="102"`],
                    ["sec-ch-ua-mobile", "?0"],
                    ["sec-fetch-dest", "document"],
                    ["sec-fetch-user", "?1"],
                    ["upgrade-insecure-requests", "1"],
                    ["user-agent", randUserAgent()],
                    ["viewport-width", "1920"],
                    ["Accept-Encoding", "gzip, deflate, br"],
                    ["cookie", client.cookieString]

                ]),
                "referrer-policy": "strict-origin-when-cross-origin",
                "body": "{\"requestMetadata\":{\"marketplaceID\":\"ATVPDKIKX0DER\",\"clientID\":\"goldbox_udp\",\"sessionID\":\"139-9881345-8326402\",\"customerID\":\"A6U2RARUASMQT\"},\"dealTargets\":[{\"dealID\":\"cd31cae2\",\"itemIDs\":null}],\"responseSize\":\"STATUS_ONLY\",\"itemResponseSize\":\"NONE\"}",
                "method": "POST",
                followRedirects: true,
                jar: client.jar
            });
            var body = response.body;
            //  console.log(client.jar)


            console.log(response.statusCode + ' resolveProductFast')
        } catch (error) {
            console.log(error)
        }

        try {
            if (response.statusCode == 200) {
                try {
                    body = JSON.parse(body)
                if (body.dealStatus.dealStatus[dealId].msToStart) {
                    dealTime = body.dealStatus.dealStatus[dealId].msToStart
                    break;
                }
            } catch (error) {
                await client.changeProxy(newProxy())

            }
            } else {
                await client.changeProxy(newProxy())
            }
        } catch (error) {

        }
    }


return {dealTime: dealTime}



    fetch("https://www.amazon.com/xa/dealcontent/v2/GetDealStatus?nocache=1657595944327", {
  "headers": {
    "accept": "application/json, text/javascript, */*; q=0.01",
    "accept-language": "en-US,en;q=0.9",
    "content-type": "application/x-www-form-urlencoded",
    "device-memory": "8",
    "downlink": "8.15",
    "dpr": "1.5",
    "ect": "4g",
    "rtt": "100",
    "sec-ch-device-memory": "8",
    "sec-ch-dpr": "1.5",
    "sec-ch-ua": "\".Not/A)Brand\";v=\"99\", \"Google Chrome\";v=\"103\", \"Chromium\";v=\"103\"",
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": "\"Windows\"",
    "sec-ch-viewport-width": "1008",
    "sec-fetch-dest": "empty",
    "sec-fetch-mode": "cors",
    "sec-fetch-site": "same-origin",
    "viewport-width": "1008",
    "x-requested-with": "XMLHttpRequest",
    "cookie": "SESSION_COOKIE_REDACTED",
    "Referer": "https://www.amazon.com/gp/product/B09QGGZTDT/ref=ox_sc_act_title_2?smid=A2AFX78MQAM5KK&psc=1",
    "Referrer-Policy": "strict-origin-when-cross-origin"
  },
  "body": "{\"requestMetadata\":{\"marketplaceID\":\"ATVPDKIKX0DER\",\"clientID\":\"goldbox_udp\",\"sessionID\":\"139-9881345-8326402\",\"customerID\":\"A6U2RARUASMQT\"},\"dealTargets\":[{\"dealID\":\"cd31cae2\",\"itemIDs\":null}],\"responseSize\":\"STATUS_ONLY\",\"itemResponseSize\":\"NONE\"}",
  "method": "POST"
});

}


module.exports = {
    resolveAmzTo,
    resolveProductPage
}
