
const bytenode = require('bytenode');
const v8 = require('v8');
// const {console} = require('../functions/console')

const {
    updateTaskStatus
} = require('../main');


module.exports = {
    resolveProduct,
    checkPrice,
    convertProxy,
    getTaskCookies
}
const timer = function(ms){return new Promise(function(res){setTimeout(res, ms);})}

async function resolveProduct(page, task, apiKey) {
    try {
        task.current_page = await Promise.race([
            page.waitForSelector('#captchacharacters'),
            page.waitForSelector('#productTitle'),
            page.waitForSelector('#main-frame-error'),
            page.waitForSelector('#ERR_CACHE_ACCESS_DENIED'),
            page.waitForSelector('#g')
        ])

        if (task.current_page._remoteObject.description.indexOf("#captchacharacters") >= 1) {

            // Captcha Client
            task.client = new Client(apiKey, { // Users API Key
                timeout: 20000,
                polling: 5000,
                throwErrors: true
            });
            //logic for if captcha found
            //updateTaskStatus(task.id, "Solving Captcha");
            console.log('Task ID: ' + task.id + ' Solving Captcha')
            await page.waitForSelector('body > div > div.a-row.a-spacing-double-large > div.a-section > div > div > form > div.a-row.a-spacing-large > div > div > div.a-row.a-text-center > img')
            task.captcha = await page.evaluate(() => document.querySelector('body > div > div.a-row.a-spacing-double-large > div.a-section > div > div > form > div.a-row.a-spacing-large > div > div > div.a-row.a-text-center > img').src);
            //
            await task.client.decode({
                url: task.captcha
            }).then(function (response) {
                return task.captcha = response.text
            });

            //
            //updateTaskStatus(task.id, "Captcha Solved");
            await page.type('#captchacharacters', task.captcha);
            await timer(300)
            await page.keyboard.press('Enter')
            console.log('Task ID: ' + task.id + ' Solved Captcha!')
            return {
                status: 'success',
                captcha: 'solved'
            }
        } else if (task.current_page._remoteObject.description.indexOf("#productTitle") >= 1) {
            console.log('Task ID: ' + task.id + ' Product Found')
            return {
                status: 'success'
            }
        } else if (task.current_page._remoteObject.description.indexOf('g') >= 1) {
            console.log('Task ID: ' + task.id + ' Product Not Found')
            return {
                status: 'failed-product'
            }
        } else {
            console.log('Task ID: ' + task.id + ' Proxy Error')
            return {
                status: 'failed-proxy'
            }
        }
    } catch (error) {
        console.log(error)
        return {
            err: error,
            status: 'failed'
        }
    }
}

async function checkPrice(page, task) {
    if (task.sku === 'B08H75RTZ8') {
        console.log('Task ID: ' + task.id + ' Xbox X Found')
        await page.waitForFunction('{"updateCSMPageTypeId":true}', {visible: true})
        console.log('Task ID: ' + task.id + ' Waited for switcher')
        await Promise.all([
            page.click('#platform_for_display_1'),
            page.waitForNavigation({ waitUntil: 'networkidle2' }),
      ]);
      task.item_name = await page.$eval('#productTitle', el => el.textContent.trim()); // gets product name
      if (task.item_name != 'Xbox Series X') {
        await Promise.all([
            page.click('#platform_for_display_1'),
            page.waitForNavigation({ waitUntil: 'networkidle2' }),
      ]);
      }
      console.log('Task ID: ' + task.id + ' Clicked Switcher')
    }
    try {
        task.found_price = await Promise.race([
            page.$eval('#price_inside_buybox', el => parseInt(el.textContent.replace(/[^\d.-]/g, ''))),
            page.$eval('#olp_feature_div > div.a-section.a-spacing-small.a-spacing-top-small > span.a-declarative > a > span.a-size-base.a-color-price', el => parseInt(el.textContent.replace(/[^\d.-]/g, ''))),
        ])
        return task.found_price

    } catch (error) {
        try {
            task.found_price = await page.$eval('#olp_feature_div > div.a-section.a-spacing-small.a-spacing-top-small > span.a-declarative > a > span.a-size-base.a-color-price', el => parseInt(el.textContent.replace(/[^\d.-]/g, '')), {
                timeout: 1000
            })
            return task.found_price
        } catch (error) {
            try {
                task.found_price = await page.$eval('#priceblock_saleprice', el => parseInt(el.textContent.replace(/[^\d.-]/g, '')), {
                    timeout: 1000
                })
                return task.found_price
            } catch (error) {
                try {
                    task.found_price = await page.$eval('#priceblock_ourprice', el => parseInt(el.textContent.replace(/[^\d.-]/g, '')), {
                        timeout: 1000
                    })
                    return task.found_price
                } catch (error) {
                    try {
                        task.found_price = await page.$eval('#priceblock_dealprice', el => parseInt(el.textContent.replace(/[^\d.-]/g, '')), {
                            timeout: 1000
                        })
                        return task.found_price
                    } catch (error) {
                        task.found_price = 'Hidden'
                        return task.found_price
                    }
                }
                
            }

        }
    }

}


function convertProxy(proxy) {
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
        return ('http://' + proxy_user + ':' + proxy_pass + '@' + proxy_ip + ':' + proxy_port)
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