const playwright = require('playwright');

const {
    resolveAmzTo,
    resolveProductPage
} = require('../requests/resolvers')
const fs = require('fs');
var allDeals = [];


async function checkSaveAholic() {
    // create browser with fullscreen mode
    const browser = await playwright['chromium'].launch({
        headless: true,
        args: ['--start-maximized']
    });
    const context = await browser.newContext({
        viewport: {
            width: 900,
            height: 8000,
        }
    })
    const page = await context.newPage()
    // wait for page to finish loading
    // read cookies from file
    var cookies = JSON.parse(fs.readFileSync('cookies.json', 'utf8'));
    // use cookies on page playwright
    await context.addCookies(cookies);
    await page.goto('https://www.facebook.com/groups/salesaholicgroup/', {
        waitUntil: 'networkidle'
    });

    // evaluate xpath playwrite
    // await page.evaluate(() => {
    //     document.evaluate('//*[@id="facebook"]/body/div[5]', document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue.remove()    
    // })
    // save playwrite cookies
    // await timer(300000)

    // // save cookies to file

    // var cookies = await context.cookies()
    // // save to json file
    // var json = JSON.stringify(cookies);
    // fs.writeFileSync('cookies.json', json);








    // let element = await page.evaluate()
    // console.log(element)




    // screenshot page
    await page.screenshot({
        path: 'facebook.png'
    });
    // get query selector by role
    const querySelector = await page.$('[role="feed"]');
    // get innerHTML
    const innerHTML = await querySelector.innerHTML();
    //console.log(innerHTML);
    // grab all hrefs
    // var hrefs = innerHTML.match(/amzn\.to\/[a-zA-Z0-9]+/)[0]

    // console.log(hrefs)
    var dealDivs = []
    // get string in between 2 strings
    const stringInBetween = innerHTML.split(`<div class="" dir="auto"`)
    stringInBetween.forEach(element => {
        //  console.log(element)

        if (element.indexOf('#ad') !== -1) {
            // find href

            dealDivs.push(element.split('#ad'))[0]
        }

    })
    var cleanedDeals = []
    dealDivs.forEach(element => {
        cleanedDeals.push((element.toString().replace(/<\/?[^>]+(>|$)/g, "").replace(/\s+/g, " ").trim()))
    })

    var Finaldeals = []
    cleanedDeals.forEach(async function (element) {
        // find percent in string
        // console.log(element)
        var percent = 0
        if (element.indexOf('off') !== -1 && element.indexOf('%') !== -1) {
            // regex find number in string
            percent = element.split('%')[0].match(/\d+/g)[0]
            // console.log(percent)
        }
        var clip_percent = 0
        var clip_amount = 0
        if (element.toLowerCase().indexOf('clip the extra ') !== -1) {
            //convert to number
            clip_found = element.toLowerCase().split('clip the extra ')[1].split('%')[0].substring(0, 2).match(/\d+/g)[0]
            if (clip_found.indexOf("$") == -1) {
                clip_percent = element.toLowerCase().split('clip the extra ')[1].split('%')[0].substring(0, 2).match(/\d+/g)[0]

            } else if (clip_found.indexOf("$") !== -1) {
                clip_amount = element.toLowerCase().split('clip the extra ')[1].split('$')[0].substring(0, 2).match(/\d+/g)[0]

            }
            // get second two letters of string
            // console.log(clip_percent)
        } else if (element.toLowerCase().indexOf('clip the %') !== -1) {
            clip_percent = element.toLowerCase().split('clip the %')[1].match(/\d+/g)[0]
            // get second two letters of string
            // console.log(clip_percent)
        } else if (element.toLowerCase().indexOf('clip the $') !== -1) {
            clip_amount = element.toLowerCase().split('clip the $')[1].match(/\d+/g)[0]
            // get second two letters of string
            //console.log(clip_amount)
        }
        var code = 'na'
        if (element.toLowerCase().indexOf('code:') !== -1) {
            code = element.toLowerCase().split('code:')[1].substring(1, 9)
            // get second two letters of string
            // console.log(code)
        }
        // regex link from string

        var link = element.match(/https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/gi)
        // console.log(link)
        if (!allDeals[link]) {
            if (link[0].indexOf("amzn.to") !== -1) {
                var skuInfo = await resolveAmzTo(link[0].substring(0, 23))
                allDeals[link] = {
                    link: link[0].substring(0, 23),
                    percent: percent,
                    clip_percent: clip_percent,
                    clip_amount: clip_amount,
                    originalPrice: skuInfo.originalPrice,
                    code: code,
                    sku: skuInfo.sku,
                    detailedCode: skuInfo.detailedCode,
                    alt_sku: skuInfo.alt_sku,
                    offerid: skuInfo.offerid,
                    productTitle: skuInfo.productTitle,
                    img: skuInfo.img,
                    dealId: skuInfo.dealId,
                    isLightning: skuInfo.isLightning
                }
                console.log(allDeals[link])
            }
        } else {

            console.log("Skipping Bad link")


        }
    })

    await browser.close();
    //console.log(allDeals)
};


module.exports = {
    checkSaveAholic
}