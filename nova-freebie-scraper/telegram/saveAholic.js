const playwright = require('playwright');
const timer = function (ms) {
    return new Promise(function (res) {
        setTimeout(res, ms);
    })
}

const {
    resolveAmzTo,
    resolveProductPage
} = require('../requests/resolvers')
const fs = require('fs');
var allDeals = [];
var socket;
async function checkSaveAholicTel(gotsocket) {
    socket = gotsocket
    // create browser with fullscreen mode
    const browser = await playwright['chromium'].launch({
        headless: false,
        args: ['--start-maximized'],
        proxy: {
            server: process.env.TELEGRAM_PROXY_SERVER || 'http://127.0.0.1:8080',
            username: process.env.TELEGRAM_PROXY_USER || 'username',
            password: process.env.TELEGRAM_PROXY_PASS || 'password'
        },

    });
    const context = await browser.newContext({
        viewport: {
            width: 300,
            height: 600,
        },

        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:99.0) Gecko/20100101 Firefox/99.0',
        storageState: './telegram/state.json'
    })
    const page = await context.newPage()
    // wait for page to finish loading
    // read cookies from file
    //    var cookies = JSON.parse(fs.readFileSync('telegramcookies.json', 'utf8'));
    //     //use cookies on page playwright
    //     console.log(cookies)
    //    await context.addCookies(cookies);
    await page.goto('https://web.telegram.org/k/', {
        waitUntil: 'networkidle'
    });

    await timer(5000)
    // Save storage state into the file.
    await page.waitForSelector('.scrollable > .chatlist-top > .chatlist > .chatlist-chat:nth-child(2) > .c-ripple')
    await page.click('.scrollable > .chatlist-top > .chatlist > .chatlist-chat:nth-child(2) > .c-ripple')
    await timer(30000)
    // evaulaute each div inside the chatlist
    
    // grab all nodes under query selector
    var foundDeals = []
    while (true) {
        
        var nodes = await page.evaluate(() => {
            const nodes = Array.from(document.querySelectorAll('div.message'));
            let deals = []
            for (let i = 0; i < nodes.length; i++) {
                deals.push(nodes[i].innerHTML)
            }
            return deals
        })

        // console.log(nodes)

        for (let i = 0; i < nodes.length; i++) {
            try {
                var code = 'na'
                var codeTime = 0
                var dealTime = 0
                var dealname = 'na'
                var link = 'na'
                var dup_found = false
                var messageText = nodes[i]
                 if (messageText.includes('amzn')) {
                    dealname = messageText.split(` <a class="anchor-url"`)[0].replace(/<(?:.|\n)*?>/gm, '')
                    // find link in string
                    // filter out html tags from string
                    link = messageText.split(`href="`)[1].split(`"`)[0]
                    try {
                        dealTime = messageText.split('title="')[1].split(',')[1].split('"')[0]
                        if (dealTime.indexOf('\\n') !== -1) {
                            dealTime = dealTime.split('\\n')[0]
                        }
                        // filter to ony numbers
                        dealTime = parseInt(dealTime.replace(/[^0-9]/g, '').substring(0, 6))
                        // convert string to number

                        foundDeals.forEach(function (item) {
                            if (item.link == link && item.dealname == dealname) {
                                dup_found = true
                            }
                        })
                    } catch (e) {
                        console.log(e)
                    }
                    if (dup_found == false) {
                        foundDeals.push({
                            dealname: dealname,
                            code: code,
                            link: link,
                            dealTime: dealTime,
                            handled: false,
                            checkedTimes: 0,
                            discount: 0,
                        })
                    }
                }

            } catch (error) {
                console.log(error)
            }
        }

        for (let i = 0; i < foundDeals.length; i++) {

            if (!foundDeals[i].handled) {
                foundDeals[i].checkedTimes++
                if (foundDeals[i].checkedTimes < 15) {
                    foundDeals[i].handled = true
                }
                try {
                    if (foundDeals[i].dealname.toLowerCase().indexOf("%") !== -1) {
                        foundDeals[i].discount = foundDeals[i].dealname.split('% off')[0].replace(/[^0-9]/g, '')
                        if (foundDeals[i].discount.length > 2 || foundDeals[i].discount.length !== '100') {
                            // get last 2 letters in string
                            foundDeals[i].discount = foundDeals[i].discount.substring(foundDeals[i].discount.length - 2, foundDeals[i].discount.length)
                        }
                    } else if (foundDeals[i].dealname.toLowerCase().indexOf("$") !== -1) {
                        // regex to float
                        foundDeals[i].discountAmount = foundDeals[i].dealname.split('$')[1].split(' ')[0].replace(/[^0-9.]/g, '')
                    }

                } catch (e) {

                }

                if (foundDeals[i].dealname.toLowerCase().indexOf("as low as") !== -1 || foundDeals[i].dealname.toLowerCase().indexOf("sub &amp; save") !== -1 || foundDeals[i].dealname.toLowerCase().indexOf("subscribe &amp; save" !== -1) !== -1 || foundDeals[i].dealname.toLowerCase().indexOf("dead deal" !== -1) !== -1 || foundDeals[i].dealname.toLowerCase().indexOf("price drop") !== -1) {
                    foundDeals[i].handled = true
                    // Handle as Low As
                    // handleLink (foundDeals[i], 'asLowAs')
                } else if (foundDeals[i].dealname.toLowerCase().indexOf("clip") !== -1) {
                    foundDeals[i].handled = true
                    // Handle clip coupon
                    if (foundDeals[i].dealname.toLowerCase().indexOf("free") !== -1) {
                        // handle free item
                        handleLink(foundDeals[i], 'free')

                    } else {
                        handleLink(foundDeals[i], 'clip')
                    }
                } else if (foundDeals[i].dealname.toLowerCase().indexOf("free") !== -1) {
                    // handle free item
                    handleLink(foundDeals[i], 'free')
                } else if (foundDeals[i].dealname.toLowerCase().indexOf("% off") !== -1) {
                    foundDeals[i].handled = true
                    // Handle % off
                    handleLink(foundDeals[i], 'percentOff')
                } else if (foundDeals[i].dealname.toLowerCase().indexOf("amzn.to") !== -1) {
                    // handling link only
                    handleLink(foundDeals[i], 'link-only')
                }
            }
        }

        // console.log(foundDeals)
        await timer(300)
    }


    // // save cookies to file

    // var cookies = await context.cookies()
    // // save to json file
    // var json = JSON.stringify(cookies);
    // fs.writeFileSync('telegramcookies.json', json);

}
async function handleLink(deal, type) {
    if (deal.link.indexOf("amzn") !== -1) {
        resolveAmzTo(deal.link).then(async function (res) {
            if (!res) {
                return
            }
            try {
                deal.discount = Number(deal.discount)
            } catch (e) {
                // console.log(e)
            }
            deal.couponids = []
            if (res.couponid && res.couponid !== 'na') {
                deal.couponids = [res.couponid]
            }
            deal.codes = []
            if (deal.code !== 'na') {
                deal.codes = [deal.code]
            }
            if (res.promoCode && res.promoCode !== 'na') {
                deal.codes.push(res.promoCode)
            }
            deal.encryptedcoupons = []
            if (res.detailedCode && res.detailedCode !== 'na') {
                deal.encryptedcoupons = [res.detailedCode]
            }

            try {
                res.originalPrice = Number(res.originalPrice)

                if (!deal.discountAmount) {
                    newprice = Number((res.originalPrice * (1 - deal.discount / 100)).toFixed(2))
                } else {
                    newprice = Number((res.originalPrice - deal.discountAmount).toFixed(2))
                    deal.discount = Number(((deal.discountAmount / res.originalPrice) * 100).toFixed(0))
                }
            } catch (e) {
                // console.log(e)
            }
            let isClip = false;
            if (deal.couponids.length > 0) {
                isClip = true;
            }
            if (type == 'free') {
                newprice = 0
                deal.discount = 100
            }
            var promoCode = []
            if (res.promoCode !== 'na') {
                promoCode = [res.promoCode]
            }
            try {
                if (deal.dealname.indexOf("code: ") !== -1) {
                    promoCode.push(deal.dealname.split('code: ')[1].split('\n')[0].match(/[A-Z0-9]+/)[0])
                }
            } catch (error) {

            }


            let image = `https://images-na.ssl-images-amazon.com/images/P/${res.sku}.__.jpg`
            if (res.image !== 'na' && res.image) {
                image = res.image
            }
            let finalDeal = {
                dealName: deal.dealname,
                sku: res.sku,
                name: res.productTitle,
                origPrice: res.originalPrice,
                newprice: newprice,
                img: image,
                discount: deal.discount,
                dealDiscount: res.dealDiscount,
                dealDiscountAmount: res.dealDiscountAmount,
                offerid: res.offerid,
                type: type,
                clipCodes: deal.couponids,
                codes: promoCode,
                link: deal.link,
                isClip: isClip,
                encryptedcodes: deal.encryptedcoupons,
                dealId: res.dealId,
                isLightning: res.isLightning
            }
            console.log(finalDeal)
            if (res.dealTime > 0 ) {
                await timer(res.dealTime)
                socket.emit('found-freebiexdsdadsad', finalDeal)
            } else {
                socket.emit('found-freebiexdsdadsad', finalDeal)
            }
            

        })
    } else if (deal.link.indexOf("facebook") !== -1) {

    } else {

    }
}
//checkSaveAholicTel()

module.exports = {
    checkSaveAholicTel
}
